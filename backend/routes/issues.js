// routes/issues.js
const express = require('express');
const Issue = require('../models/Issue');
const { protect, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload');
const notify = require('../utils/notificationHelper');
const socketManager = require('../utils/socketManager');
const User = require('../models/User');
const { sendEmail, templates } = require('../utils/emailHelper');
const router = express.Router();

const UPVOTE_MILESTONES = [10, 25, 50, 100, 250, 500];

/* ─────────────────────────────────────────────────────────────
   HELPER — mask reporter name for public responses.
───────────────────────────────────────────────────────────── */
function maskIssue(issue, requestUser) {
  const obj = issue.toObject ? issue.toObject() : { ...issue };

  if (!obj.createdBy) return obj;

  const isOwner      = requestUser && String(requestUser._id) === String(obj.createdBy._id);
  const isPrivileged = requestUser && (requestUser.role === 'admin' || requestUser.role === 'authority');

  if (obj.createdBy.isAnonymous && !isOwner && !isPrivileged) {
    obj.createdBy = {
      _id:  obj.createdBy._id,
      name: 'Anonymous',
    };
  }

  return obj;
}

function maskIssues(issues, requestUser) {
  return issues.map(i => maskIssue(i, requestUser));
}

/* ─────────────────────────────────────────────────────────────
   Lightweight auth — reads token if present but never blocks.
───────────────────────────────────────────────────────────── */
const optionalAuth = async (req, res, next) => {
  try {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) return next();
    const token = header.split(' ')[1];
    if (!token || token === 'undefined' || token === 'null') return next();

    const jwt     = require('jsonwebtoken');
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user    = await User.findById(decoded.id).select('-password');
    if (user && !user.isDeleted) req.user = user;
  } catch (_) { /* invalid token — treat as logged-out */ }
  next();
};


// ── GET /api/issues/bounds ────────────────────────────────────
router.get('/bounds', optionalAuth, async (req, res) => {
  try {
    const { neLng, neLat, swLng, swLat } = req.query;
    if (!neLng || !neLat || !swLng || !swLat)
      return res.status(400).json({ message: 'All bounds coordinates required' });

    const issues = await Issue.find({
      location: {
        $geoWithin: {
          $box: [
            [parseFloat(swLng), parseFloat(swLat)],
            [parseFloat(neLng), parseFloat(neLat)],
          ],
        },
      },
    }).populate('createdBy', 'name isAnonymous').limit(100);

    res.json(maskIssues(issues, req.user));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});


// ── GET /api/issues/nearby ────────────────────────────────────
router.get('/nearby', optionalAuth, async (req, res) => {
  try {
    const { lng, lat, maxDistance = 5000 } = req.query;
    if (!lng || !lat)
      return res.status(400).json({ message: 'Longitude and latitude required' });

    const issues = await Issue.find({
      location: {
        $near: {
          $geometry: { type: 'Point', coordinates: [parseFloat(lng), parseFloat(lat)] },
          $maxDistance: parseInt(maxDistance),
        },
      },
    }).populate('createdBy', 'name isAnonymous').limit(50);

    res.json(maskIssues(issues, req.user));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});


// ── GET /api/issues/check-duplicate ──────────────────────────
router.get('/check-duplicate', async (req, res) => {
  try {
    const { lng, lat, category } = req.query;
    if (!lng || !lat || !category)
      return res.status(400).json({ message: 'lng, lat, and category are required' });

    const nearbyIssues = await Issue.find({
      category,
      status: { $in: ['reported', 'in-progress'] },
      location: {
        $nearSphere: {
          $geometry: { type: 'Point', coordinates: [parseFloat(lng), parseFloat(lat)] },
          $maxDistance: 150,
        },
      },
    }).populate('createdBy', 'name isAnonymous').limit(3);

    if (nearbyIssues.length === 0) return res.json({ duplicates: [] });

    const toRad   = v => (v * Math.PI) / 180;
    const getDist = (la1, ln1, la2, ln2) => {
      const R = 6371000, dLa = toRad(la2 - la1), dLn = toRad(ln2 - ln1);
      const a =
        Math.sin(dLa / 2) ** 2 +
        Math.cos(toRad(la1)) * Math.cos(toRad(la2)) * Math.sin(dLn / 2) ** 2;
      return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    };

    const duplicates = nearbyIssues.map(issue => ({
      _id:         issue._id,
      title:       issue.title,
      category:    issue.category,
      status:      issue.status,
      address:     issue.address,
      createdAt:   issue.createdAt,
      upvoteCount: issue.upvoteCount || 0,
      distance:    Math.round(
        getDist(
          parseFloat(lat), parseFloat(lng),
          issue.location.coordinates[1],
          issue.location.coordinates[0],
        )
      ),
    }));

    res.json({ duplicates });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});


// ── GET /api/issues/my-reports ────────────────────────────────
router.get('/my-reports', protect, async (req, res) => {
  try {
    const issues = await Issue.find({ createdBy: req.user.id }).sort({ createdAt: -1 });
    res.json(issues);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch reports' });
  }
});


// ── POST /api/issues — Create new issue ───────────────────────
router.post('/', protect, upload.array('photos', 5), async (req, res) => {
  try {
    const { title, description, category, coordinates, address } = req.body;
    const coords = JSON.parse(coordinates);
    const photos = req.files
      ? req.files.map(f => ({ url: f.path, publicId: f.filename }))
      : [];

    const issue = await Issue.create({
      title, description, category, address,
      location: { type: 'Point', coordinates: coords },
      photos,
      createdBy: req.user._id,
    });
    await issue.populate('createdBy', 'name isAnonymous');

    await notify.citizen.issueSubmitted(req.user._id, issue);
    await notify.authority.newIssueReported(issue);
    await notify.admin.newIssueReported(issue, req.user.name);

    try {
      const io = req.app.get('io');

      const socketPayload = {
        _id:         issue._id,
        title:       issue.title,
        category:    issue.category,
        status:      issue.status,
        address:     issue.address,
        location:    issue.location,
        createdBy:   issue.createdBy,
        upvoteCount: 0,
        createdAt:   issue.createdAt,
      };

      const admins = await User.find({ role: 'admin' }).select('_id');
      socketManager.emitToUsers(io, admins.map(a => String(a._id)), 'new_issue_reported', socketPayload);

      const authorities = await User.find({ role: 'authority', status: 'active' }).select('_id');
      socketManager.emitToUsers(io, authorities.map(a => String(a._id)), 'new_issue_reported', socketPayload);
    } catch (socketErr) {
      console.error('[Socket] Emit error on new issue:', socketErr);
    }

    res.status(201).json(issue);
  } catch (error) {
    console.error('Create issue error:', error);
    res.status(500).json({ message: error.message });
  }
});


// ── PUT /api/issues/:id/status ────────────────────────────────
router.put('/:id/status', protect, authorize('authority', 'admin'), async (req, res) => {
  try {
    const { status, comment } = req.body;

    const validStatuses = ['reported', 'in-progress', 'resolved', 'closed'];
    if (!validStatuses.includes(status))
      return res.status(400).json({ message: 'Invalid status value' });

    const issue = await Issue.findById(req.params.id);
    if (!issue) return res.status(404).json({ message: 'Issue not found' });

    const oldStatus  = issue.status;
    issue.status     = status;

    // ★ NEW: record when the issue was resolved
    if (status === 'resolved' && !issue.resolvedAt) {
      issue.resolvedAt = new Date();
    }
    // ★ NEW: clear resolvedAt if re-opened
    if (status !== 'resolved') {
      issue.resolvedAt = null;
    }

    await issue.save();

    try {
      const reporter = await User.findById(issue.createdBy).select('name email isDeleted');
      if (reporter?.email && !reporter.isDeleted) {
        await sendEmail({
          to:      reporter.email,
          subject: `CivicLink — Your issue status changed to "${status}"`,
          html:    templates.statusUpdate(reporter.name, issue.title, status, comment),
        });
      }
    } catch (emailErr) {
      console.error('[Email] Status update email error:', emailErr);
    }

    try {
      const StatusHistory = require('../models/StatusHistory');
      await StatusHistory.create({
        issue: issue._id, oldStatus, newStatus: status,
        changedBy: req.user._id, comment: comment || '',
      });
    } catch (e) { console.error('Status history error:', e); }

    if (issue.createdBy) {
      await notify.citizen.issueStatusChanged(issue.createdBy, issue, status, comment);
    }
    await notify.authority.statusUpdateConfirmed(req.user._id, issue, status);

    try {
      const io = req.app.get('io');

      if (issue.createdBy) {
        socketManager.emitToUser(io, String(issue.createdBy), 'issue_status_updated', {
          issueId:    issue._id,
          title:      issue.title,
          status,
          resolvedAt: issue.resolvedAt,   // ★ NEW: include in socket payload
          comment:    comment || '',
          updatedBy:  req.user.name,
        });
      }

      const admins = await User.find({ role: 'admin' }).select('_id');
      socketManager.emitToUsers(
        io, admins.map(a => String(a._id)),
        'issue_updated',
        { issueId: issue._id, status, updatedBy: req.user.name }
      );

      const authorities = await User.find({ role: 'authority', status: 'active' }).select('_id');
      socketManager.emitToUsers(
        io, authorities.map(a => String(a._id)),
        'issue_updated',
        { issueId: issue._id, status, updatedBy: req.user.name }
      );
    } catch (socketErr) {
      console.error('[Socket] Emit error on status update:', socketErr);
    }

    res.json({
      success: true,
      message: 'Status updated successfully',
      issue: { _id: issue._id, status: issue.status, resolvedAt: issue.resolvedAt, updatedAt: issue.updatedAt },
    });
  } catch (error) {
    console.error('Status update error:', error);
    res.status(500).json({ message: error.message });
  }
});


// ── GET /api/issues/stats/summary ────────────────────────────
router.get('/stats/summary', async (req, res) => {
  try {
    const total      = await Issue.countDocuments();
    const byStatus   = await Issue.aggregate([{ $group: { _id: '$status',   count: { $sum: 1 } } }]);
    const byCategory = await Issue.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }]);
    res.json({ total, byStatus, byCategory });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});


// ── GET /api/issues/:id ───────────────────────────────────────
router.get('/:id', optionalAuth, async (req, res) => {
  try {
    const issue = await Issue.findById(req.params.id)
      .populate('createdBy', 'name email isAnonymous')
      .populate('upvotes', 'name');

    if (!issue) return res.status(404).json({ message: 'Issue not found' });

    res.json({ issue: maskIssue(issue, req.user) });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});


// ── POST /api/issues/:id/upvote ───────────────────────────────
router.post('/:id/upvote', protect, async (req, res) => {
  try {
    const issue = await Issue.findById(req.params.id);
    if (!issue) return res.status(404).json({ message: 'Issue not found' });

    const hasUpvoted = issue.upvotes.some(id => id.toString() === req.user._id.toString());

    if (hasUpvoted) {
      issue.upvotes = issue.upvotes.filter(id => id.toString() !== req.user._id.toString());
    } else {
      issue.upvotes.push(req.user._id);
      const newCount = issue.upvotes.length;

      if (issue.createdBy && issue.createdBy.toString() !== req.user._id.toString()) {
        if (UPVOTE_MILESTONES.includes(newCount)) {
          await notify.citizen.upvoteMilestone(issue.createdBy, issue, newCount);
          await notify.authority.highUrgencyIssue(issue, newCount);
          await notify.admin.highUrgencyAlert(issue, newCount);

          try {
            const io = req.app.get('io');
            socketManager.emitToUser(io, String(issue.createdBy), 'upvote_milestone', {
              issueId: issue._id,
              title:   issue.title,
              count:   newCount,
            });
          } catch (socketErr) {
            console.error('[Socket] Upvote milestone emit error:', socketErr);
          }
        } else {
          await notify.citizen.issueUpvoted(issue.createdBy, issue, newCount);
        }
      }
    }

    issue.upvoteCount = issue.upvotes.length;
    await issue.save();

    res.json({ upvoteCount: issue.upvoteCount, hasUpvoted: !hasUpvoted });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});


// ── DELETE /api/issues/:id ────────────────────────────────────
// Citizen deletes their own issue — notifies admins + emits socket
router.delete('/:id', protect, async (req, res) => {
  try {
    const issue = await Issue.findById(req.params.id);
    if (!issue) return res.status(404).json({ message: 'Issue not found' });

    // Only the original reporter can delete their own issue
    if (String(issue.createdBy) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Not authorized to delete this issue' });
    }

    await Issue.findByIdAndDelete(req.params.id);

    // Notify admins and authorities in parallel — fire-and-forget
    await Promise.allSettled([
      notify.admin.issueDeletedByCitizen(issue, req.user.name),
      notify.authority.issueDeletedByCitizen(issue, req.user.name),
    ]);

    // Emit socket so admin dashboard removes the row live
    try {
      const io = req.app.get('io');

      const admins = await User.find({ role: 'admin' }).select('_id');
      socketManager.emitToUsers(
        io,
        admins.map(a => String(a._id)),
        'issue_updated',
        {
          type:      'deleted',
          issueId:   issue._id,
          title:     issue.title,
          message:   `Issue "${issue.title}" was deleted by ${req.user.name}`,
        }
      );

      const authorities = await User.find({ role: 'authority', status: 'active' }).select('_id');
      socketManager.emitToUsers(
        io,
        authorities.map(a => String(a._id)),
        'issue_updated',
        {
          type:    'deleted',
          issueId: issue._id,
          title:   issue.title,
          message: `Issue "${issue.title}" was removed by the reporter`,
        }
      );
    } catch (socketErr) {
      console.error('[Socket] Emit error on citizen issue delete:', socketErr);
    }

    res.json({ success: true, message: 'Issue deleted successfully' });
  } catch (error) {
    console.error('Delete issue error:', error);
    res.status(500).json({ message: error.message });
  }
});


module.exports = router;