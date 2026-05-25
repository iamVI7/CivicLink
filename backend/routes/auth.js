const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const notify = require('../utils/notificationHelper');
const { protect } = require('../middleware/auth');
const { loginLimiter } = require('../middleware/rateLimiter');
const { sendEmail, templates } = require('../utils/emailHelper');

const router = express.Router();

const generateToken = (id) => {
  return jwt.sign({ id: id.toString() }, process.env.JWT_SECRET, { expiresIn: '30d' });
};

// ─────────────────────────────────────────
// REGISTER
// ─────────────────────────────────────────
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, phone, role } = req.body;
    console.log('📝 Registration attempt:', { name, email, role });

    const userExists = await User.findOne({ email });
    if (userExists) return res.status(400).json({ message: 'User already exists' });

    const user = await User.create({
      name, email, password, phone,
      role: role || 'citizen',
      status: role === 'authority' ? 'pending' : 'active',
    });

    const token = generateToken(user._id);

    if (role === 'authority') {
      await notify.authority.pendingApproval(user._id);
      await notify.admin.newPendingAuthority(name, email);
    } else {
      await notify.citizen.welcome(user._id, name);
    }

    try {
      await sendEmail({
        to: user.email,
        subject: role === 'authority'
          ? 'CivicLink — Your authority account is pending approval'
          : 'Welcome to CivicLink! 🎉',
        html: templates.welcome(user.name, role || 'citizen'),
      });
    } catch (emailErr) {
      console.error('[Email] Welcome email error:', emailErr);
    }

    res.status(201).json({
      _id: user._id, name: user.name, email: user.email,
      role: user.role, status: user.status, phone: user.phone,
      isAnonymous: user.isAnonymous,
      token,
    });

  } catch (error) {
    console.error('❌ Registration error:', error);
    res.status(500).json({ message: error.message });
  }
});


// ─────────────────────────────────────────
// LOGIN
// — also handles reactivation: if the user
//   enters correct credentials while deactivated,
//   their account is automatically reactivated.
// ─────────────────────────────────────────
router.post('/login', loginLimiter, async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select('+password');

    if (!user) {
      return res.status(401).json({ message: 'No account found with this email address.' });
    }

    // ── Hard-deleted account ──
    if (user.isDeleted) {
      return res.status(403).json({
        message: 'This account has been deleted. Please contact support if this was a mistake.'
      });
    }

    // ── Account lock ──
    if (user.lockUntil && user.lockUntil > Date.now()) {
      return res.status(403).json({
        message: 'Account locked due to multiple failed login attempts. Try later.'
      });
    }

    const isMatch = await user.comparePassword(password);

    if (!isMatch) {
      user.failedLoginAttempts += 1;
      if (user.failedLoginAttempts >= 5) user.lockUntil = Date.now() + 30 * 60 * 1000;
      await user.save();
      return res.status(401).json({ message: 'Incorrect password. Please try again.' });
    }

    // ── Deactivated account — reject with specific code so frontend
    //    can show the reactivation prompt. Password was correct so
    //    we reset counters but do NOT issue a token.
    if (user.isDeactivated) {
      user.failedLoginAttempts = 0;
      user.lockUntil = null;
      await user.save();
      return res.status(403).json({
        message: 'Your account is deactivated.',
        code: 'ACCOUNT_DEACTIVATED',
      });
    }

    // Reset login counters
    user.failedLoginAttempts = 0;
    user.lockUntil = null;
    await user.save();

    const token = generateToken(user._id);

    res.json({
      _id: user._id, name: user.name, email: user.email,
      role: user.role, status: user.status, phone: user.phone,
      isAnonymous:    user.isAnonymous,
      isDeactivated:  false,
      token,
    });

  } catch (error) {
    console.error('❌ Login error:', error);
    res.status(500).json({ message: error.message });
  }
});


// ─────────────────────────────────────────
// PROFILE
// ─────────────────────────────────────────
router.get('/profile', protect, async (req, res) => {
  const u = req.user;
  res.json({
    _id:           u._id,
    name:          u.name,
    email:         u.email,
    role:          u.role,
    status:        u.status,
    phone:         u.phone,
    avatar:        u.avatar,
    isAnonymous:   u.isAnonymous   ?? false,
    isDeleted:     u.isDeleted     ?? false,
    isDeactivated: u.isDeactivated ?? false,
    createdAt:     u.createdAt,
    updatedAt:     u.updatedAt,
  });
});


// ─────────────────────────────────────────
// PRIVACY — Toggle Anonymous Mode
// ─────────────────────────────────────────
router.put('/privacy/anonymous', protect, async (req, res) => {
  try {
    if (req.user.role !== 'citizen') {
      return res.status(403).json({ message: 'Only citizens can change this setting.' });
    }

    const user = await User.findById(req.user._id);
    user.isAnonymous = !user.isAnonymous;
    await user.save();

    res.json({
      isAnonymous: user.isAnonymous,
      message: user.isAnonymous
        ? 'You are now anonymous. Your name will appear as "Anonymous" on public listings.'
        : 'Anonymous mode disabled. Your name is now visible on public listings.',
    });

  } catch (error) {
    console.error('❌ Anonymous toggle error:', error);
    res.status(500).json({ message: error.message });
  }
});


// ─────────────────────────────────────────
// REACTIVATE — explicit opt-in after deactivation
// No auth required — user has no token yet.
// Verifies password before reactivating.
// ─────────────────────────────────────────
router.post('/reactivate', loginLimiter, async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select('+password');

    if (!user || user.isDeleted) {
      return res.status(401).json({ message: 'No account found with this email address.' });
    }

    if (!user.isDeactivated) {
      return res.status(400).json({ message: 'Account is not deactivated.' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Incorrect password. Please try again.' });
    }

    user.isDeactivated = false;
    user.deactivatedAt = null;
    user.failedLoginAttempts = 0;
    user.lockUntil = null;
    await user.save();

    const token = generateToken(user._id);

    res.json({
      _id: user._id, name: user.name, email: user.email,
      role: user.role, status: user.status, phone: user.phone,
      isAnonymous:   user.isAnonymous,
      isDeactivated: false,
      token,
    });

  } catch (error) {
    console.error('❌ Reactivation error:', error);
    res.status(500).json({ message: error.message });
  }
});


// ─────────────────────────────────────────
// PRIVACY — Deactivate Account (reversible)
// ─────────────────────────────────────────
router.put('/privacy/deactivate', protect, async (req, res) => {
  try {
    if (req.user.role !== 'citizen') {
      return res.status(403).json({ message: 'Only citizens can deactivate their account.' });
    }

    const user = await User.findById(req.user._id);
    user.isDeactivated = true;
    user.deactivatedAt = new Date();
    await user.save();

    res.json({ message: 'Your account has been deactivated. Log in anytime to reactivate it.' });

  } catch (error) {
    console.error('❌ Deactivation error:', error);
    res.status(500).json({ message: error.message });
  }
});


// ─────────────────────────────────────────
// PRIVACY — Delete Account (Soft Delete, permanent)
// ─────────────────────────────────────────
router.delete('/privacy/account', protect, async (req, res) => {
  try {
    if (req.user.role !== 'citizen') {
      return res.status(403).json({ message: 'Only citizens can delete their account this way.' });
    }

    const user = await User.findById(req.user._id);

    user.isDeleted     = true;
    user.deletedAt     = new Date();
    user.name          = 'Deleted User';
    user.email         = `deleted_${user._id}@civiclink.invalid`;
    user.phone         = null;
    user.avatar        = null;
    user.isAnonymous   = true;
    user.isDeactivated = false; // clear deactivation flag — deleted takes priority

    await user.save();

    const { admin } = require('../utils/notificationHelper');
    await admin.userDeleted({ name: req.user.name, email: req.user.email }, 'Self');

    res.json({ message: "Your account has been deleted. We're sorry to see you go." });

  } catch (error) {
    console.error('❌ Account deletion error:', error);
    res.status(500).json({ message: error.message });
  }
});


module.exports = router;