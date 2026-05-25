const nodemailer = require('nodemailer');

// ─── Transporter ──────────────────────────────────────────────
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

// ─── Core send function ───────────────────────────────────────
const sendEmail = async ({ to, subject, html }) => {
  await transporter.sendMail({
    from: `"CivicLink" <${process.env.EMAIL_USER}>`,
    to,
    subject,
    html,
  });
};

// ─── Email Templates ──────────────────────────────────────────
const templates = {

  // Sent when a new citizen or authority registers
  welcome: (username, role) => `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:32px 24px;color:#111827">
      <div style="margin-bottom:28px">
        <h2 style="margin:0 0 4px;font-size:22px;font-weight:700;color:#111827">Welcome to CivicLink 👋</h2>
        <p style="margin:0;font-size:12px;color:#9ca3af;text-transform:uppercase;letter-spacing:0.08em">Account Created</p>
      </div>

      <p style="font-size:14px;line-height:1.6;margin:0 0 12px">
        Hi <strong>${username}</strong>, great to have you on board!
      </p>

      ${role === 'authority' ? `
        <p style="font-size:14px;line-height:1.6;margin:0 0 20px;color:#374151">
          Your authority account is currently <strong>pending approval</strong> by an admin.
          You'll receive another email once your account is activated.
        </p>
        <div style="background:#fef9c3;border:1px solid #fde68a;border-radius:8px;padding:12px 16px;margin-bottom:24px">
          <p style="margin:0;font-size:13px;color:#92400e">
            ⏳ Approval usually takes 1–2 business days.
          </p>
        </div>
      ` : `
        <p style="font-size:14px;line-height:1.6;margin:0 0 20px;color:#374151">
          Your account is ready. You can now report civic issues in your area,
          track their progress, and upvote issues that matter to you.
        </p>
        <a href="${process.env.FRONTEND_URL}/map"
          style="display:inline-block;background:#111827;color:#ffffff;padding:10px 22px;border-radius:8px;text-decoration:none;font-size:14px;font-weight:600;margin-bottom:28px">
          Explore the Map →
        </a>
      `}

      <hr style="border:none;border-top:1px solid #f3f4f6;margin-bottom:16px"/>
      <p style="margin:0;font-size:11px;color:#9ca3af">
        You're receiving this because you created a CivicLink account.
      </p>
    </div>
  `,

  // Sent when an issue's status is changed by authority/admin
  statusUpdate: (username, issueTitle, newStatus, comment) => `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:32px 24px;color:#111827">
      <div style="margin-bottom:24px">
        <h2 style="margin:0 0 4px;font-size:20px;font-weight:700;color:#111827">Issue Status Updated</h2>
        <p style="margin:0;font-size:12px;color:#9ca3af;text-transform:uppercase;letter-spacing:0.08em">CivicLink Notification</p>
      </div>

      <p style="font-size:14px;line-height:1.6;margin:0 0 12px">Hi <strong>${username}</strong>,</p>
      <p style="font-size:14px;line-height:1.6;margin:0 0 16px">
        Your reported issue <strong>"${issueTitle}"</strong> has been updated to a new status:
      </p>

      <p style="margin:0 0 20px">
        <span style="background:#dbeafe;padding:6px 16px;border-radius:20px;color:#1d4ed8;font-weight:600;font-size:13px;display:inline-block">
          ${newStatus.charAt(0).toUpperCase() + newStatus.slice(1).replace('-', ' ')}
        </span>
      </p>

      ${comment
        ? `<div style="background:#f9fafb;border-left:3px solid #d1d5db;padding:12px 16px;border-radius:0 8px 8px 0;margin-bottom:20px">
             <p style="margin:0;font-size:13px;color:#374151;font-style:italic">"${comment}"</p>
           </div>`
        : ''
      }

      <a href="${process.env.FRONTEND_URL}/map"
        style="display:inline-block;background:#111827;color:#ffffff;padding:10px 22px;border-radius:8px;text-decoration:none;font-size:14px;font-weight:600;margin-bottom:28px">
        View on CivicLink →
      </a>

      <hr style="border:none;border-top:1px solid #f3f4f6;margin-bottom:16px"/>
      <p style="margin:0;font-size:11px;color:#9ca3af">
        You received this email because you reported an issue on CivicLink.
      </p>
    </div>
  `,

  // Sent when admin approves an authority account
  accountApproved: (username) => `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:32px 24px;color:#111827">
      <div style="margin-bottom:24px">
        <h2 style="margin:0 0 4px;font-size:20px;font-weight:700;color:#111827">Account Approved ✅</h2>
        <p style="margin:0;font-size:12px;color:#9ca3af;text-transform:uppercase;letter-spacing:0.08em">CivicLink Authority Access</p>
      </div>

      <p style="font-size:14px;line-height:1.6;margin:0 0 12px">Hi <strong>${username}</strong>,</p>
      <p style="font-size:14px;line-height:1.6;margin:0 0 20px;color:#374151">
        Great news! Your authority account on CivicLink has been <strong>approved</strong>.
        You can now log in and start managing civic issues in your area.
      </p>

      <div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:8px;padding:14px 16px;margin-bottom:24px">
        <p style="margin:0;font-size:13px;color:#166534;font-weight:600">What you can do now:</p>
        <ul style="margin:8px 0 0;padding-left:18px;font-size:13px;color:#166534;line-height:1.8">
          <li>View and manage reported civic issues</li>
          <li>Update issue statuses</li>
          <li>Add comments and resolutions</li>
        </ul>
      </div>

      <a href="${process.env.FRONTEND_URL}/login"
        style="display:inline-block;background:#111827;color:#ffffff;padding:10px 22px;border-radius:8px;text-decoration:none;font-size:14px;font-weight:600;margin-bottom:28px">
        Log In Now →
      </a>

      <hr style="border:none;border-top:1px solid #f3f4f6;margin-bottom:16px"/>
      <p style="margin:0;font-size:11px;color:#9ca3af">
        You're receiving this because your CivicLink authority account was reviewed.
      </p>
    </div>
  `,

  // Sent when admin rejects an authority account
  accountRejected: (username) => `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:32px 24px;color:#111827">
      <div style="margin-bottom:24px">
        <h2 style="margin:0 0 4px;font-size:20px;font-weight:700;color:#111827">Authority Request Not Approved</h2>
        <p style="margin:0;font-size:12px;color:#9ca3af;text-transform:uppercase;letter-spacing:0.08em">CivicLink Account Update</p>
      </div>

      <p style="font-size:14px;line-height:1.6;margin:0 0 12px">Hi <strong>${username}</strong>,</p>
      <p style="font-size:14px;line-height:1.6;margin:0 0 20px;color:#374151">
        After review, your request for authority access on CivicLink was not approved at this time.
        Your account has been set to <strong>citizen access</strong> — you can still use the platform normally.
      </p>

      <div style="background:#fef2f2;border:1px solid #fecaca;border-radius:8px;padding:12px 16px;margin-bottom:24px">
        <p style="margin:0;font-size:13px;color:#991b1b">
          If you believe this is a mistake, please contact the CivicLink administrator.
        </p>
      </div>

      <a href="${process.env.FRONTEND_URL}/login"
        style="display:inline-block;background:#111827;color:#ffffff;padding:10px 22px;border-radius:8px;text-decoration:none;font-size:14px;font-weight:600;margin-bottom:28px">
        Go to CivicLink →
      </a>

      <hr style="border:none;border-top:1px solid #f3f4f6;margin-bottom:16px"/>
      <p style="margin:0;font-size:11px;color:#9ca3af">
        You're receiving this because your CivicLink authority account was reviewed.
      </p>
    </div>
  `,

  // Sent when admin suspends a user account
  accountSuspended: (username, reason) => `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:32px 24px;color:#111827">
      <div style="margin-bottom:24px">
        <h2 style="margin:0 0 4px;font-size:20px;font-weight:700;color:#111827">Account Suspended</h2>
        <p style="margin:0;font-size:12px;color:#9ca3af;text-transform:uppercase;letter-spacing:0.08em">CivicLink Account Update</p>
      </div>

      <p style="font-size:14px;line-height:1.6;margin:0 0 12px">Hi <strong>${username}</strong>,</p>
      <p style="font-size:14px;line-height:1.6;margin:0 0 20px;color:#374151">
        Your CivicLink account has been <strong>suspended</strong> by an administrator.
        You will not be able to log in or use the platform while your account is suspended.
      </p>

      ${reason
        ? `<div style="background:#f9fafb;border-left:3px solid #d1d5db;padding:12px 16px;border-radius:0 8px 8px 0;margin-bottom:20px">
             <p style="margin:0 0 4px;font-size:12px;font-weight:600;color:#6b7280;text-transform:uppercase;letter-spacing:0.06em">Reason</p>
             <p style="margin:0;font-size:13px;color:#374151">${reason}</p>
           </div>`
        : ''
      }

      <div style="background:#fef2f2;border:1px solid #fecaca;border-radius:8px;padding:12px 16px;margin-bottom:24px">
        <p style="margin:0;font-size:13px;color:#991b1b">
          If you believe this suspension is a mistake, please contact the CivicLink administrator to appeal.
        </p>
      </div>

      <hr style="border:none;border-top:1px solid #f3f4f6;margin-bottom:16px"/>
      <p style="margin:0;font-size:11px;color:#9ca3af">
        You're receiving this because an action was taken on your CivicLink account.
      </p>
    </div>
  `,

  // Sent when admin reactivates a suspended account
  accountActivated: (username) => `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:32px 24px;color:#111827">
      <div style="margin-bottom:24px">
        <h2 style="margin:0 0 4px;font-size:20px;font-weight:700;color:#111827">Account Reactivated ✅</h2>
        <p style="margin:0;font-size:12px;color:#9ca3af;text-transform:uppercase;letter-spacing:0.08em">CivicLink Account Update</p>
      </div>

      <p style="font-size:14px;line-height:1.6;margin:0 0 12px">Hi <strong>${username}</strong>,</p>
      <p style="font-size:14px;line-height:1.6;margin:0 0 20px;color:#374151">
        Your CivicLink account has been <strong>reactivated</strong>. You can now log in and use the platform normally again.
      </p>

      <a href="${process.env.FRONTEND_URL}/login"
        style="display:inline-block;background:#111827;color:#ffffff;padding:10px 22px;border-radius:8px;text-decoration:none;font-size:14px;font-weight:600;margin-bottom:28px">
        Log In Now →
      </a>

      <hr style="border:none;border-top:1px solid #f3f4f6;margin-bottom:16px"/>
      <p style="margin:0;font-size:11px;color:#9ca3af">
        You're receiving this because an action was taken on your CivicLink account.
      </p>
    </div>
  `,

  // Sent when a user requests a password reset
  forgotPassword: (username, resetLink) => `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:32px 24px;color:#111827">
      <div style="margin-bottom:24px">
        <h2 style="margin:0 0 4px;font-size:20px;font-weight:700;color:#111827">Reset Your Password</h2>
        <p style="margin:0;font-size:12px;color:#9ca3af;text-transform:uppercase;letter-spacing:0.08em">CivicLink Security</p>
      </div>

      <p style="font-size:14px;line-height:1.6;margin:0 0 12px">Hi <strong>${username}</strong>,</p>
      <p style="font-size:14px;line-height:1.6;margin:0 0 20px">
        We received a request to reset your CivicLink password.
        Click the button below — this link expires in <strong>1 hour</strong>.
      </p>

      <a href="${resetLink}"
        style="display:inline-block;background:#111827;color:#ffffff;padding:10px 22px;border-radius:8px;text-decoration:none;font-size:14px;font-weight:600;margin-bottom:20px">
        Reset Password →
      </a>

      <p style="font-size:13px;line-height:1.6;color:#6b7280;margin:0 0 8px">
        Or copy and paste this link into your browser:
      </p>
      <p style="font-size:12px;color:#6b7280;word-break:break-all;background:#f9fafb;padding:10px 12px;border-radius:6px;margin:0 0 24px">
        ${resetLink}
      </p>

      <div style="background:#fef9c3;border:1px solid #fde68a;border-radius:8px;padding:12px 16px;margin-bottom:24px">
        <p style="margin:0;font-size:13px;color:#92400e">
          ⚠️ If you did not request this, please ignore this email. Your password will not change.
        </p>
      </div>

      <hr style="border:none;border-top:1px solid #f3f4f6;margin-bottom:16px"/>
      <p style="margin:0;font-size:11px;color:#9ca3af">
        This link expires at ${new Date(Date.now() + 3600000).toUTCString()}.
      </p>
    </div>
  `,

};

module.exports = { sendEmail, templates };