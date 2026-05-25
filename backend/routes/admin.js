// backend/routes/admin.js
const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const User = require('../models/User');
const Issue = require('../models/Issue');
const notify = require('../utils/notificationHelper');
const socketManager = require('../utils/socketManager');
const { sendEmail, templates } = require('../utils/emailHelper');

// Protect all admin routes
router.use(protect, authorize('admin'));

// GET /api/admin/users - Get all users
router.get('/users', async (req, res) => {
  try {
    const users = await User.find({ isDeleted: { $ne: true } }).select('-password').sort({ createdAt: -1 });
    res.json(users);
  } catch (err) {
    console.error('Error fetching users:', err);
    res.status(500).json({ message: 'Failed to fetch users' });
  }
});

// PUT /api/admin/users/:userId/approve - Approve authority account
router.put('/users/:userId/approve', async (req, res) => {
  try {
    const user = await User.findById(req.params.userId);
    if (!user) return res.status(404).json({ message: 'User not found' });

    if (user.role !== 'authority') {
      return res.status(400).json({ message: 'User is not an authority' });
    }

    user.status = 'active';
    await user.save();

    await notify.authority.accountApproved(user._id);

    try {
      const io = req.app.get('io');
      socketManager.emitToUser(io, String(user._id), 'account_approved', {
        message: 'Your authority account has been approved. You can now log in and manage civic issues.'
      });
    } catch (socketErr) {
      console.error('[Socket] Account approval emit error:', socketErr);
    }

    try {
      await sendEmail({
        to: user.email,
        subject: 'CivicLink — Your authority account has been approved',
        html: templates.accountApproved(user.name),
      });
    } catch (emailErr) {
      console.error('[Email] Approval email error:', emailErr);
    }

    res.json({
      success: true,
      message: 'Authority account approved',
      user: { _id: user._id, name: user.name, email: user.email, role: user.role, status: user.status }
    });
  } catch (err) {
    console.error('Error approving authority:', err);
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/admin/users/:userId/reject - Reject authority account
router.put('/users/:userId/reject', async (req, res) => {
  try {
    const user = await User.findById(req.params.userId);
    if (!user) return res.status(404).json({ message: 'User not found' });

    user.role = 'citizen';
    user.status = 'active';
    await user.save();

    await notify.authority.accountRejected(user._id);

    try {
      const io = req.app.get('io');
      socketManager.emitToUser(io, String(user._id), 'account_rejected', {
        message: 'Your authority request was not approved. Your account has been set to citizen access.'
      });
    } catch (socketErr) {
      console.error('[Socket] Account rejection emit error:', socketErr);
    }

    try {
      await sendEmail({
        to: user.email,
        subject: 'CivicLink — Update on your authority account request',
        html: templates.accountRejected(user.name),
      });
    } catch (emailErr) {
      console.error('[Email] Rejection email error:', emailErr);
    }

    res.json({
      success: true,
      message: 'Authority request rejected, user downgraded to citizen',
      user: { _id: user._id, name: user.name, email: user.email, role: user.role }
    });
  } catch (err) {
    console.error('Error rejecting authority:', err);
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/admin/users/:userId/suspend - Suspend user
router.put('/users/:userId/suspend', async (req, res) => {
  try {
    const { reason } = req.body;
    const user = await User.findById(req.params.userId);
    if (!user) return res.status(404).json({ message: 'User not found' });

    user.status = 'suspended';
    await user.save();

    await notify.admin.userSuspended(user, req.user.name);
    if (user.role === 'authority') {
      await notify.authority.accountSuspended(user._id);
    }

    try {
      const io = req.app.get('io');
      socketManager.emitToUser(io, String(user._id), 'account_suspended', {
        message: 'Your account has been suspended. Please contact the administrator.'
      });
    } catch (socketErr) {
      console.error('[Socket] Account suspension emit error:', socketErr);
    }

    try {
      await sendEmail({
        to: user.email,
        subject: 'CivicLink — Your account has been suspended',
        html: templates.accountSuspended(user.name, reason || ''),
      });
    } catch (emailErr) {
      console.error('[Email] Suspension email error:', emailErr);
    }

    res.json({
      success: true,
      message: 'User suspended',
      user: { _id: user._id, name: user.name, status: user.status }
    });
  } catch (err) {
    console.error('Error suspending user:', err);
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/admin/users/:userId/activate - Activate suspended user
router.put('/users/:userId/activate', async (req, res) => {
  try {
    const user = await User.findById(req.params.userId);
    if (!user) return res.status(404).json({ message: 'User not found' });

    user.status = 'active';
    await user.save();

    try {
      const io = req.app.get('io');
      socketManager.emitToUser(io, String(user._id), 'account_activated', {
        message: 'Your account has been reactivated. You can now use the platform normally.'
      });
    } catch (socketErr) {
      console.error('[Socket] Account activation emit error:', socketErr);
    }

    try {
      await sendEmail({
        to: user.email,
        subject: 'CivicLink — Your account has been reactivated',
        html: templates.accountActivated(user.name),
      });
    } catch (emailErr) {
      console.error('[Email] Activation email error:', emailErr);
    }

    res.json({
      success: true,
      message: 'User activated',
      user: { _id: user._id, name: user.name, status: user.status }
    });
  } catch (err) {
    console.error('Error activating user:', err);
    res.status(500).json({ message: err.message });
  }
});

router.delete('/users/:userId', async (req, res) => {
  try {
    const user = await User.findById(req.params.userId);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const originalName  = user.name;
    const originalEmail = user.email;

    // ✅ 1. DELETE FIRST
    user.isDeleted   = true;
    user.deletedAt   = new Date();
    user.name        = 'Deleted User';
    user.email       = `deleted_${user._id}@civiclink.invalid`;
    user.phone       = null;
    user.avatar      = null;
    user.isAnonymous = true;

    await user.save();

    // ✅ 2. THEN EMIT (CORRECT PLACE)
    try {
      const io = req.app.get('io');
      socketManager.emitToUser(io, String(user._id), 'account_deleted', {
        message: 'Your account has been deleted by an administrator.'
      });
    } catch (socketErr) {
      console.error('[Socket] Account deletion emit error:', socketErr);
    }

    // ✅ 3. NOTIFICATION
    await notify.admin.userDeleted(
      { name: originalName, email: originalEmail },
      req.user.name
    );

    res.json({ success: true, message: 'User deleted successfully' });

  } catch (err) {
    console.error('Error deleting user:', err);
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/admin/issues/:issueId - Delete issue
router.delete('/issues/:issueId', async (req, res) => {
  try {
    const issue = await Issue.findById(req.params.issueId).populate('createdBy', 'name email');
    if (!issue) return res.status(404).json({ message: 'Issue not found' });

    if (issue.createdBy) {
      try {
        const io = req.app.get('io');
        socketManager.emitToUser(io, String(issue.createdBy._id), 'issue_deleted', {
          message: `Your issue "${issue.title}" has been removed by an administrator.`,
          issueId: issue._id,
          title: issue.title
        });
      } catch (socketErr) {
        console.error('[Socket] Issue deletion emit error:', socketErr);
      }

      await notify.citizen.issueRemoved(issue.createdBy._id, issue.title);
    }

    const admins = await User.find({ role: 'admin' }).select('_id');
    try {
      const io = req.app.get('io');
      socketManager.emitToUsers(
        io,
        admins.map(a => String(a._id)),
        'issue_updated',
        { type: 'deleted', issueId: issue._id, title: issue.title, message: `Issue "${issue.title}" was deleted by ${req.user.name}` }
      );
    } catch (socketErr) {
      console.error('[Socket] Issue deletion broadcast error:', socketErr);
    }

    await Issue.findByIdAndDelete(req.params.issueId);

    res.json({ success: true, message: 'Issue deleted successfully' });
  } catch (err) {
    console.error('Error deleting issue:', err);
    res.status(500).json({ message: err.message });
  }
});

// GET /api/admin/stats
router.get('/stats', async (req, res) => {
  try {
    const totalUsers          = await User.countDocuments();
    const totalIssues         = await Issue.countDocuments();
    const pendingAuthorities  = await User.countDocuments({ role: 'authority', status: 'pending' });
    const activeIssues        = await Issue.countDocuments({ status: { $in: ['reported', 'in-progress'] } });
    const resolvedIssues      = await Issue.countDocuments({ status: 'resolved' });
    const suspendedUsers      = await User.countDocuments({ status: 'suspended' });

    const recentIssues = await Issue.find().sort({ createdAt: -1 }).limit(5).populate('createdBy', 'name');
    const recentUsers  = await User.find().select('-password').sort({ createdAt: -1 }).limit(5);

    res.json({ totalUsers, totalIssues, pendingAuthorities, activeIssues, resolvedIssues, suspendedUsers, recentIssues, recentUsers });
  } catch (err) {
    console.error('Error fetching stats:', err);
    res.status(500).json({ message: err.message });
  }
});

// GET /api/admin/issues
router.get('/issues', async (req, res) => {
  try {
    const { status, category, page = 1, limit = 20 } = req.query;
    let query = {};
    if (status) query.status = status;
    if (category) query.category = category;

    const issues = await Issue.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit))
      .populate('createdBy', 'name email');

    const total = await Issue.countDocuments(query);

    res.json({
      issues,
      pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / limit) }
    });
  } catch (err) {
    console.error('Error fetching issues:', err);
    res.status(500).json({ message: err.message });
  }
});

/* ═══════════════════════════════════════════════════════════════
   ★ ANALYTICS ROUTES — new additions below
═══════════════════════════════════════════════════════════════ */

// GET /api/admin/analytics/issues-over-time
// Query param: ?days=30  (default 30, supports 7/14/30/90)
router.get('/analytics/issues-over-time', async (req, res) => {
  try {
    const days = parseInt(req.query.days) || 30;
    const since = new Date();
    since.setDate(since.getDate() - days);

    const data = await Issue.aggregate([
      { $match: { createdAt: { $gte: since } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
      { $project: { date: '$_id', count: 1, _id: 0 } },
    ]);

    // Fill missing days with 0 so chart has no gaps
    const filled = [];
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().slice(0, 10);
      const found = data.find((x) => x.date === dateStr);
      filled.push({ date: dateStr, count: found ? found.count : 0 });
    }

    res.json({ success: true, data: filled });
  } catch (err) {
    console.error('Analytics issues-over-time error:', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// GET /api/admin/analytics/issues-by-category
router.get('/analytics/issues-by-category', async (req, res) => {
  try {
    const data = await Issue.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $project: { category: { $ifNull: ['$_id', 'Uncategorized'] }, count: 1, _id: 0 } },
    ]);
    res.json({ success: true, data });
  } catch (err) {
    console.error('Analytics issues-by-category error:', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// GET /api/admin/analytics/issues-by-status
router.get('/analytics/issues-by-status', async (req, res) => {
  try {
    const data = await Issue.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $project: { status: { $ifNull: ['$_id', 'Unknown'] }, count: 1, _id: 0 } },
    ]);
    res.json({ success: true, data });
  } catch (err) {
    console.error('Analytics issues-by-status error:', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

module.exports = router;