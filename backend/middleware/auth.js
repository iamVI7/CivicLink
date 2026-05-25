const jwt = require('jsonwebtoken');
const User = require('../models/User');

const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Not authorized, no token' });
    }

    const token = authHeader.split(' ')[1];

    if (!token || token === 'undefined' || token === 'null') {
      return res.status(401).json({ message: 'Invalid token' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user    = await User.findById(decoded.id).select('-password');

    if (!user) {
      return res.status(401).json({ message: 'User not found' });
    }

    // ── Block soft-deleted accounts ──
    if (user.isDeleted) {
      return res.status(403).json({ message: 'This account has been deleted.' });
    }

    // ── Block deactivated accounts ──
    // Deactivated users must reactivate via login — they cannot use the API
    if (user.isDeactivated) {
      return res.status(403).json({
        message: 'Your account is deactivated. Please log in to reactivate it.',
        code: 'ACCOUNT_DEACTIVATED',
      });
    }

    // ── Block suspended accounts ──
    if (user.status === 'suspended') {
      return res.status(403).json({ message: 'Your account has been suspended.' });
    }

    // ── Block pending authorities ──
    if (user.role === 'authority' && user.status === 'pending') {
      return res.status(403).json({ message: 'Your authority account is pending admin approval.' });
    }

    req.user = user;
    next();

  } catch (error) {
    console.error('Token verification error:', error.message);
    return res.status(401).json({ message: 'Not authorized, token invalid' });
  }
};

const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ message: 'Not authorized' });
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        message: `User role ${req.user.role} is not authorized to access this route`
      });
    }
    next();
  };
};

module.exports = { protect, authorize };