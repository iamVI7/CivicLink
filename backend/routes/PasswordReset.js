const express = require('express');
const crypto = require('crypto');
const User = require('../models/User');
const { sendEmail, templates } = require('../utils/emailHelper');
const router = express.Router();

// ─── POST /api/auth/forgot-password ───────────────────────────
// Accepts an email, generates a reset token, emails the link.
// Always returns the same message to prevent user enumeration.
router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ message: 'Email is required.' });

    const user = await User.findOne({ email: email.toLowerCase().trim() });

    // Respond identically whether or not the user exists
    if (!user) {
      return res.json({ message: 'If that email is registered, a reset link has been sent.' });
    }

    // Generate a secure random token
    const token = crypto.randomBytes(32).toString('hex');
    user.resetPasswordToken = token;
    user.resetPasswordExpires = Date.now() + 3600000; // 1 hour from now
    await user.save({ validateBeforeSave: false });

    const resetLink = `${process.env.FRONTEND_URL}/reset-password/${token}`;

    await sendEmail({
      to: user.email,
      subject: 'CivicLink — Reset your password',
      html: templates.forgotPassword(user.name, resetLink),
    });

    console.log(`[PasswordReset] Reset email sent to ${user.email}`);
    res.json({ message: 'If that email is registered, a reset link has been sent.' });

  } catch (err) {
    console.error('[PasswordReset] forgot-password error:', err);
    res.status(500).json({ message: 'Failed to process request. Please try again.' });
  }
});


// ─── POST /api/auth/reset-password/:token ─────────────────────
// Validates the token, hashes the new password, clears the token.
router.post('/reset-password/:token', async (req, res) => {
  try {
    const { password } = req.body;

    if (!password || password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters.' });
    }

    // Find user with a valid (non-expired) token
    const user = await User.findOne({
      resetPasswordToken: req.params.token,
      resetPasswordExpires: { $gt: Date.now() },
    });

    if (!user) {
      return res.status(400).json({ message: 'Reset link is invalid or has expired.' });
    }

    // Set new password — the pre-save hook in User.js will hash it automatically
    user.password = password;
    user.resetPasswordToken = null;
    user.resetPasswordExpires = null;
    user.failedLoginAttempts = 0; // clear any lockout while we're here
    user.lockUntil = null;
    await user.save();

    console.log(`[PasswordReset] Password successfully reset for ${user.email}`);
    res.json({ message: 'Password reset successful. You can now log in.' });

  } catch (err) {
    console.error('[PasswordReset] reset-password error:', err);
    res.status(500).json({ message: 'Failed to reset password. Please try again.' });
  }
});

module.exports = router;