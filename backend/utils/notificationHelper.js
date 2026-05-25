/**
 * notificationHelper.js
 * Central hub for role-based notifications.
 * Skips notifications for soft-deleted users.
 *
 * SOCKET ADDITIONS: Every notification that has a matching frontend
 * listener in SocketToastBridge now also emits a real-time socket event
 * alongside the DB write. The DB write always happens first — the socket
 * emit is fire-and-forget so a socket failure never blocks a notification.
 */

const Notification = require('../models/Notification');
const User = require('../models/User');
const socketManager = require('./socketManager');

// ─── Socket helpers (fire-and-forget, never throw) ────────────
function emitToUser(userId, event, data) {
  try { socketManager.emitToUser(userId, event, data); } catch (_) {}
}

function emitToUsers(userIds, event, data) {
  try { socketManager.emitToUsers(userIds, event, data); } catch (_) {}
}

// ─── DB helpers (unchanged) ───────────────────────────────────
async function create(payload) {
  try {
    const user = await User.findById(payload.user).select('isDeleted');
    if (!user || user.isDeleted) return;
    await Notification.create(payload);
  }
  catch (err) { console.error('[notify] Failed:', err.message); }
}

async function getAdminIds() {
  try { const a = await User.find({ role: 'admin' }).select('_id'); return a.map(x => x._id); }
  catch { return []; }
}

async function getAuthorityIds() {
  try { const a = await User.find({ role: 'authority', status: 'active' }).select('_id'); return a.map(x => x._id); }
  catch { return []; }
}

async function createForMany(userIds, payload) {
  try {
    if (!userIds || userIds.length === 0) return;

    const activeUsers = await User.find({
      _id: { $in: userIds },
      isDeleted: { $ne: true },
    }).select('_id');

    const activeIds = activeUsers.map(u => u._id);
    if (activeIds.length === 0) return;

    await Notification.insertMany(
      activeIds.map(userId => ({ ...payload, user: userId })),
      { ordered: false }
    );
  } catch (err) { console.error('[notify] Bulk failed:', err.message); }
}

/* ════════════════════════════════════════════
   CITIZEN
════════════════════════════════════════════ */
const citizen = {

  welcome: (userId, name) => create({
    user: userId, type: 'success', role: 'citizen',
    title: `Welcome to CivicLink, ${name.split(' ')[0]}!`,
    message: 'Your account is ready. Start reporting civic issues in your community.',
    link: '/report',
  }),

  issueSubmitted: (userId, issue) => create({
    user: userId, type: 'success', role: 'citizen',
    title: 'Issue Reported Successfully',
    message: `Your issue "${issue.title}" has been submitted and is under review.`,
    issueId: issue._id,
    link: `/issue/${issue._id}`,
  }),

  // SOCKET: emits 'issue_status_updated' to the reporter in real time.
  // The SocketToastBridge in the frontend listens for this event.
  issueStatusChanged: (userId, issue, newStatus, comment) => {
    const map = {
      'in-progress': { type: 'event',   title: 'Issue In Progress',  msg: `Your issue "${issue.title}" is now being worked on.` },
      'resolved':    { type: 'success', title: 'Issue Resolved! 🎉', msg: `Great news! Your issue "${issue.title}" has been resolved.` },
      'closed':      { type: 'info',    title: 'Issue Closed',       msg: `Your issue "${issue.title}" has been closed.` },
      'reported':    { type: 'info',    title: 'Issue Re-opened',    msg: `Your issue "${issue.title}" has been re-opened for review.` },
    };
    const n = map[newStatus];
    if (!n) return Promise.resolve();

    emitToUser(userId, 'issue_status_updated', {
      title: issue.title,
      status: newStatus,
      comment: comment || null,
    });

    return create({
      user: userId, type: n.type, role: 'citizen',
      title: n.title,
      message: comment ? `${n.msg} Note: "${comment}"` : n.msg,
      issueId: issue._id,
      link: `/issue/${issue._id}`,
    });
  },

  issueUpvoted: (userId, issue, upvoteCount) => create({
    user: userId, type: 'info', role: 'citizen',
    title: 'Your Issue Gained Support',
    message: `Someone upvoted "${issue.title}". It now has ${upvoteCount} upvotes.`,
    issueId: issue._id,
    link: `/issue/${issue._id}`,
  }),

  // SOCKET: emits 'upvote_milestone' to the reporter in real time.
  upvoteMilestone: (userId, issue, count) => {
    emitToUser(userId, 'upvote_milestone', {
      title: issue.title,
      count,
    });

    return create({
      user: userId, type: 'event', role: 'citizen',
      title: `🏆 ${count} Upvotes Milestone!`,
      message: `Your issue "${issue.title}" has reached ${count} upvotes and is gaining traction!`,
      issueId: issue._id,
      link: `/issue/${issue._id}`,
    });
  },

  newComment: (userId, issue, commenterName) => create({
    user: userId, type: 'info', role: 'citizen',
    title: 'New Comment on Your Issue',
    message: `${commenterName} commented on your issue "${issue.title}".`,
    issueId: issue._id,
    link: `/issue/${issue._id}`,
  }),

  // SOCKET: emits 'issue_deleted' to the reporter so their UI is
  // immediately notified even if the notifications page isn't open.
  issueRemoved: (userId, issueTitle) => {
    emitToUser(userId, 'issue_deleted', {
      title: issueTitle,
      message: `Your issue "${issueTitle}" has been removed by an administrator.`,
    });

    return create({
      user: userId, type: 'warning', role: 'citizen',
      title: 'Issue Removed',
      message: `Your issue "${issueTitle}" has been removed by an administrator.`,
      link: '/my-reports',
    });
  },

  commentReplied: (userId, issue, replierName) => create({
    user: userId, type: 'info', role: 'citizen',
    title: 'Reply to Your Comment',
    message: `${replierName} replied to your comment on "${issue.title}".`,
    issueId: issue._id,
    link: `/issue/${issue._id}`,
  }),

  userMentioned: (userId, issue, mentionerName) => create({
    user: userId, type: 'info', role: 'citizen',
    title: 'You Were Mentioned',
    message: `${mentionerName} mentioned you in a comment on "${issue.title}".`,
    issueId: issue._id,
    link: `/issue/${issue._id}`,
  }),

  commentLiked: (userId, issue, likerName) => create({
    user: userId, type: 'info', role: 'citizen',
    title: 'Your Comment Got a Like',
    message: `${likerName} liked your comment on "${issue.title}".`,
    issueId: issue._id,
    link: `/issue/${issue._id}`,
  }),

};

/* ════════════════════════════════════════════
   AUTHORITY
════════════════════════════════════════════ */
const authority = {

  pendingApproval: (userId) => create({
    user: userId, type: 'warning', role: 'authority',
    title: 'Account Pending Approval',
    message: 'Your authority account is under review. You will be notified once an admin approves it.',
    link: null,
  }),

  // SOCKET: emits 'account_approved' so the authority sees an immediate
  // toast even if they are on the pending/login screen.
  accountApproved: (userId) => {
    emitToUser(userId, 'account_approved', {
      message: 'Your authority account has been approved. You can now log in and manage civic issues.',
    });

    return create({
      user: userId, type: 'success', role: 'authority',
      title: 'Account Approved ✓',
      message: 'Your authority account has been approved. You can now log in and manage civic issues.',
      link: '/dashboard',
    });
  },

  // SOCKET: emits 'account_rejected' so the user sees the decision in real time.
  accountRejected: (userId) => {
    emitToUser(userId, 'account_rejected', {
      message: 'Your authority request was not approved. Your account has been set to citizen access.',
    });

    return create({
      user: userId, type: 'warning', role: 'authority',
      title: 'Authority Request Rejected',
      message: 'Your authority request was not approved. Your account has been set to citizen access.',
      link: null,
    });
  },

  // SOCKET: emits 'account_suspended' — SocketToastBridge shows a
  // persistent error toast to the affected user.
  accountSuspended: (userId) => {
    emitToUser(userId, 'account_suspended', {
      message: 'Your account has been suspended. Please contact the administrator.',
    });

    return create({
      user: userId, type: 'error', role: 'authority',
      title: 'Account Suspended',
      message: 'Your account has been suspended. Please contact the administrator.',
      link: null,
    });
  },

  // SOCKET: emits 'new_issue_reported' to all active authorities so their
  // dashboard can refresh without a page reload.
  newIssueReported: async (issue) => {
    const ids = await getAuthorityIds();
    const targets = ids.filter(id => id.toString() !== issue.createdBy?.toString());

    emitToUsers(targets, 'new_issue_reported', {
      title: issue.title,
      category: issue.category,
    });

    return createForMany(targets, {
      type: 'info', role: 'authority',
      title: 'New Issue Reported',
      message: `A "${issue.category}" issue was reported: "${issue.title}"${issue.address ? ` at ${issue.address}` : ''}.`,
      issueId: issue._id,
      link: `/issue/${issue._id}`,
    });
  },

  statusUpdateConfirmed: (userId, issue, newStatus) => create({
    user: userId, type: 'system', role: 'authority',
    title: 'Status Updated',
    message: `You updated "${issue.title}" to "${newStatus}".`,
    issueId: issue._id,
    link: `/issue/${issue._id}`,
  }),

  highUrgencyIssue: async (issue, count) => {
    const ids = await getAuthorityIds();
    return createForMany(ids, {
      type: 'event', role: 'authority',
      title: '🔥 High Community Interest',
      message: `Issue "${issue.title}" now has ${count} upvotes and needs urgent attention.`,
      issueId: issue._id,
      link: `/issue/${issue._id}`,
    });
  },

  issueDeletedByCitizen: async (issue, citizenName) => {
    const ids = await getAuthorityIds();

    emitToUsers(ids, 'issue_updated', {
      type: 'deleted',
      message: `${citizenName} deleted their issue "${issue.title}".`,
    });

    return createForMany(ids, {
      type: 'warning', role: 'authority',
      title: 'Issue Withdrawn by Reporter',
      message: `${citizenName} deleted their issue "${issue.title}". It has been removed from the system.`,
      link: '/dashboard',
    });
  },

};

/* ════════════════════════════════════════════
   ADMIN
════════════════════════════════════════════ */
const admin = {

  newPendingAuthority: async (applicantName, applicantEmail) => {
    const ids = await getAdminIds();
    return createForMany(ids, {
      type: 'warning', role: 'admin',
      title: 'New Authority Registration',
      message: `${applicantName} (${applicantEmail}) has registered as an authority and needs your approval.`,
      link: '/admin/users',
    });
  },

  // SOCKET: emits 'new_issue_reported' to all admins alongside authorities.
  newIssueReported: async (issue, reporterName) => {
    const ids = await getAdminIds();

    emitToUsers(ids, 'new_issue_reported', {
      title: issue.title,
      category: issue.category,
    });

    return createForMany(ids, {
      type: 'info', role: 'admin',
      title: 'New Issue Filed',
      message: `${reporterName} filed a "${issue.category}" issue: "${issue.title}".`,
      issueId: issue._id,
      link: `/issue/${issue._id}`,
    });
  },

  highUrgencyAlert: async (issue, count) => {
    const ids = await getAdminIds();
    return createForMany(ids, {
      type: 'event', role: 'admin',
      title: '⚠️ Urgent Issue Alert',
      message: `"${issue.title}" has reached ${count} upvotes and requires attention.`,
      issueId: issue._id,
      link: `/issue/${issue._id}`,
    });
  },

  userSuspended: async (targetUser, adminName) => {
    const ids = await getAdminIds();
    return createForMany(ids, {
      type: 'system', role: 'admin',
      title: 'User Suspended',
      message: `${adminName} suspended ${targetUser.name} (${targetUser.role}).`,
      link: '/admin/users',
    });
  },

  userDeleted: async (targetUser, adminName) => {
    const ids = await getAdminIds();
    return createForMany(ids, {
      type: 'system', role: 'admin',
      title: 'User Deleted',
      message: `${adminName} deleted the account of ${targetUser.name} (${targetUser.email}).`,
      link: '/admin/users',
    });
  },

  issueDeletedByCitizen: async (issue, citizenName) => {
    const ids = await getAdminIds();

    emitToUsers(ids, 'issue_updated', {
      type: 'deleted',
      message: `${citizenName} deleted their issue "${issue.title}".`,
    });

    return createForMany(ids, {
      type: 'warning', role: 'admin',
      title: 'Issue Deleted by Reporter',
      message: `${citizenName} deleted their own issue "${issue.title}" (${issue.category}).`,
      link: '/admin/issues',
    });
  },

};

module.exports = { citizen, authority, admin };