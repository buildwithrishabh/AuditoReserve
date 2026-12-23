// ============================================================================
// AuditoReserve — Transactional HTML Email Templates
// Modern SaaS Aesthetic: #F8F9FC outer canvas, 560px white card, Indigo #4F46E5
// Inline CSS for reliable Gmail & Outlook rendering
// ============================================================================

function emailLayout({
  badge,
  badgeType = "indigo", // emerald | amber | indigo | rose
  heading,
  body,
  link,
  linkText,
  subtext,
}) {
  const badgeStyles = {
    emerald: {
      bg: "#ECFDF5",
      border: "#A7F3D0",
      color: "#047857",
    },
    amber: {
      bg: "#FFFBEB",
      border: "#FDE68A",
      color: "#B45309",
    },
    indigo: {
      bg: "#EEF2FF",
      border: "#C7D2FE",
      color: "#4F46E5",
    },
    rose: {
      bg: "#FFF1F2",
      border: "#FECDD3",
      color: "#BE123C",
    },
  };

  const badgeStyle = badgeStyles[badgeType] || badgeStyles.indigo;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${heading}</title>
  <style>
    body, table, td, a { -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
    table, td { mso-table-lspace: 0pt; mso-table-rspace: 0pt; }
    img { -ms-interpolation-mode: bicubic; border: 0; outline: none; text-decoration: none; }
    @media only screen and (max-width: 600px) {
      .email-container { width: 100% !important; }
      .email-body { padding: 24px 20px !important; }
      .email-header { padding: 20px !important; }
      .email-footer { padding: 18px 20px !important; }
    }
  </style>
</head>
<body style="margin: 0; padding: 0; background-color: #F8F9FC; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #0F172A; -webkit-font-smoothing: antialiased;">
  <table width="100%" border="0" cellpadding="0" cellspacing="0" style="background-color: #F8F9FC; margin: 0; padding: 32px 16px;">
    <tr>
      <td align="center" valign="top">

        <!-- Centered 560px White Card -->
        <table class="email-container" width="560" border="0" cellpadding="0" cellspacing="0" style="max-width: 560px; width: 100%; background-color: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 12px; overflow: hidden;">

          <!-- Indigo Top Accent Bar -->
          <tr>
            <td style="background-color: #4F46E5; height: 4px; font-size: 1px; line-height: 1px;">&nbsp;</td>
          </tr>

          <!-- AuditoReserve Header -->
          <tr>
            <td class="email-header" style="padding: 20px 28px; border-bottom: 1px solid #E2E8F0; background-color: #FFFFFF;">
              <table border="0" cellpadding="0" cellspacing="0" width="100%">
                <tr>
                  <td style="vertical-align: middle;">
                    <table border="0" cellpadding="0" cellspacing="0">
                      <tr>
                        <td style="width: 30px; height: 30px; background-color: #4F46E5; border-radius: 999px; text-align: center; vertical-align: middle; color: #FFFFFF; font-weight: 800; font-size: 12px; letter-spacing: -0.02em;">
                          AR
                        </td>
                        <td style="padding-left: 10px; vertical-align: middle;">
                          <span style="font-size: 16px; font-weight: 700; color: #0F172A; letter-spacing: -0.02em;">Audito<span style="color: #4F46E5;">Reserve</span></span>
                        </td>
                      </tr>
                    </table>
                  </td>
                  ${
                    badge
                      ? `<td align="right" style="vertical-align: middle;">
                    <span style="display: inline-block; background-color: ${badgeStyle.bg}; border: 1px solid ${badgeStyle.border}; color: ${badgeStyle.color}; font-size: 10.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; padding: 4px 10px; border-radius: 999px;">
                      ${badge}
                    </span>
                  </td>`
                      : ""
                  }
                </tr>
              </table>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td class="email-body" style="padding: 28px 28px 26px;">
              <h1 style="margin: 0 0 14px 0; font-size: 20px; line-height: 1.3; font-weight: 700; color: #0F172A; letter-spacing: -0.02em;">
                ${heading}
              </h1>

              <div style="font-size: 14px; line-height: 1.65; color: #334155;">
                ${body}
              </div>

              ${
                link && linkText
                  ? `
              <table width="100%" border="0" cellpadding="0" cellspacing="0" style="margin-top: 24px;">
                <tr>
                  <td align="center">
                    <a href="${link}" target="_blank" style="display: inline-block; width: 100%; max-width: 100%; box-sizing: border-box; text-align: center; background-color: #4F46E5; border-radius: 8px; padding: 12px 24px; font-size: 14px; font-weight: 600; color: #FFFFFF; text-decoration: none;">
                      ${linkText}
                    </a>
                  </td>
                </tr>
              </table>
              <p style="margin: 16px 0 0 0; font-size: 11.5px; line-height: 1.5; color: #64748B; word-break: break-all;">
                Or copy this link into your browser:<br />
                <a href="${link}" style="color: #4F46E5; text-decoration: underline;">${link}</a>
              </p>`
                  : ""
              }

              ${
                subtext
                  ? `
              <div style="margin-top: 22px; padding-top: 16px; border-top: 1px solid #F1F5F9; font-size: 12px; line-height: 1.6; color: #64748B;">
                ${subtext}
              </div>`
                  : ""
              }
            </td>
          </tr>

          <!-- Minimal Muted Footer -->
          <tr>
            <td class="email-footer" style="padding: 18px 28px; background-color: #F8F9FC; border-top: 1px solid #E2E8F0; text-align: center; font-size: 11.5px; line-height: 1.6; color: #64748B;">
              © 2026 AuditoReserve · Campus Facilities Management
            </td>
          </tr>

        </table>

      </td>
    </tr>
  </table>
</body>
</html>`;
}

function summaryRow(label, value, { valueColor = "#0F172A", mono = false, last = false } = {}) {
  const border = last ? "" : "border-bottom: 1px solid #E2E8F0;";
  const font = mono ? "font-family: ui-monospace, Menlo, Consolas, monospace;" : "";
  return `<tr>
    <td style="padding: 10px 14px; ${border} font-size: 12.5px; color: #64748B;">${label}</td>
    <td align="right" style="padding: 10px 14px; ${border} font-size: 13px; font-weight: 600; color: ${valueColor}; ${font}">${value}</td>
  </tr>`;
}

// ============================================================================
// Email Generator Functions
// ============================================================================

exports.generateVerificationEmail = async (user, verificationToken) => {
  const verificationLink = `${process.env.FRONTEND_URL}/verify-email?token=${verificationToken}`;

  return {
    from: {
      name: process.env.FROM_NAME || "AuditoReserve",
      address: process.env.FROM_EMAIL,
    },
    to: user.email,
    subject: "Verify your email address — AuditoReserve",
    text: `Hi ${user.name},\n\nThank you for creating an account with AuditoReserve. Please verify your university email address by visiting:\n${verificationLink}\n\n© 2026 AuditoReserve · Campus Facilities Management`,
    html: emailLayout({
      badge: "Verification",
      badgeType: "indigo",
      heading: "Confirm your university email",
      body: `
        <p style="margin: 0 0 12px 0;">Hi <strong style="color: #0F172A;">${user.name}</strong>,</p>
        <p style="margin: 0 0 16px 0;">Welcome to <strong>AuditoReserve</strong>. Verify your institutional email address to start requesting campus auditoriums and tracking bookings.</p>
        <table width="100%" border="0" cellpadding="0" cellspacing="0" style="background-color: #F8F9FC; border: 1px solid #E2E8F0; border-radius: 8px; overflow: hidden;">
          ${summaryRow("Account Email", user.email, { last: true })}
        </table>
      `,
      link: verificationLink,
      linkText: "Verify Email Address",
      subtext: "If you did not create an account on AuditoReserve, you can safely ignore this email.",
    }),
  };
};

exports.generateResetPasswordEmail = async (user, resetToken) => {
  const resetLink = `${process.env.FRONTEND_URL}/reset-password?token=${resetToken}`;

  return {
    from: {
      name: process.env.FROM_NAME || "AuditoReserve",
      address: process.env.FROM_EMAIL,
    },
    to: user.email,
    subject: "Reset your password — AuditoReserve",
    text: `Hi ${user.name},\n\nWe received a request to reset your AuditoReserve password. This link expires in 10 minutes:\n${resetLink}\n\nIf you did not request this, please ignore this email.`,
    html: emailLayout({
      badge: "Password Reset",
      badgeType: "indigo",
      heading: "Reset your password",
      body: `
        <p style="margin: 0 0 12px 0;">Hi <strong style="color: #0F172A;">${user.name}</strong>,</p>
        <p style="margin: 0 0 16px 0;">We received a request to reset the password for <strong style="color: #0F172A;">${user.email}</strong>.</p>
        <div style="background-color: #FFFBEB; border: 1px solid #FDE68A; border-radius: 8px; padding: 12px 14px; font-size: 12.5px; color: #92400E;">
          This reset link is valid for <strong>10 minutes</strong> only.
        </div>
      `,
      link: resetLink,
      linkText: "Reset Password",
      subtext: "If you did not request a password reset, you can safely ignore this email.",
    }),
  };
};

exports.bookingUpdatedEmail = async (user, bookingId, status) => {
  const bookingStatus = {
    pending: "Pending Review",
    approved: "12-Hour Payment Hold",
    confirmed: "Confirmed",
    cancelled: "Cancelled",
  };

  const statusLabel = bookingStatus[status] || status;
  const isConfirmed = status === "confirmed";
  const isCancelled = status === "cancelled";
  const isApproved = status === "approved";

  let badgeType = "indigo";
  let statusColor = "#4F46E5";
  if (isConfirmed) {
    badgeType = "emerald";
    statusColor = "#047857";
  } else if (isApproved) {
    badgeType = "amber";
    statusColor = "#B45309";
  } else if (isCancelled) {
    badgeType = "rose";
    statusColor = "#BE123C";
  }

  const actionLink = isConfirmed
    ? `${process.env.FRONTEND_URL}/student/my-bookings?receipt=${bookingId}`
    : isApproved
    ? `${process.env.FRONTEND_URL}/student/payment/${bookingId}`
    : `${process.env.FRONTEND_URL}/student/my-bookings`;

  const actionText = isConfirmed
    ? "View Booking & Receipt"
    : isApproved
    ? "Complete Payment"
    : "View Booking";

  let statusMessage = `Your reservation request is currently <strong>${statusLabel}</strong>.`;
  if (isConfirmed) {
    statusMessage = "Your payment has been verified and your booking is now <strong>confirmed</strong>. You can view and download your PDF receipt below.";
  } else if (isApproved) {
    statusMessage = "Your booking request has been <strong>approved</strong>. Please complete payment within 12 hours to confirm your slot.";
  } else if (isCancelled) {
    statusMessage = "This booking request has been <strong>cancelled or expired</strong>. Any held slot has been released back to the campus calendar.";
  }

  const shortRef = `#${String(bookingId).slice(-6).toUpperCase()}`;

  return {
    from: {
      name: process.env.FROM_NAME || "AuditoReserve",
      address: process.env.FROM_EMAIL,
    },
    to: user.email,
    subject: `Reservation ${statusLabel} — AuditoReserve`,
    text: `Hi ${user.name},\n\nYour booking ${shortRef} (${bookingId}) has been updated to: ${statusLabel}.\n\nView details: ${actionLink}`,
    html: emailLayout({
      badge: statusLabel,
      badgeType,
      heading: isConfirmed
        ? "Payment confirmed & booked"
        : isApproved
        ? "Complete payment within 12 hours"
        : isCancelled
        ? "Booking cancelled or expired"
        : "Booking request received",
      body: `
        <p style="margin: 0 0 12px 0;">Hi <strong style="color: #0F172A;">${user.name}</strong>,</p>
        <p style="margin: 0 0 18px 0;">${statusMessage}</p>
        <table width="100%" border="0" cellpadding="0" cellspacing="0" style="background-color: #F8F9FC; border: 1px solid #E2E8F0; border-radius: 8px; overflow: hidden;">
          ${summaryRow("Ref #", shortRef, { mono: true })}
          ${summaryRow("Booking ID", String(bookingId), { mono: true })}
          ${summaryRow("Status", statusLabel, { valueColor: statusColor, last: true })}
        </table>
      `,
      link: actionLink,
      linkText: actionText,
      subtext: "All times are displayed in IST (Asia/Kolkata). For assistance, contact facilities@tmu.ac.in.",
    }),
  };
};

exports.paymentRequestEmail = async (user, booking, auditorium, payment) => {
  const paymentLink = `${process.env.FRONTEND_URL}/student/payment/${booking._id}`;

  const rawDeadline = payment?.expiresAt || booking?.paymentDeadline;
  const deadlineDate = rawDeadline
    ? new Date(rawDeadline)
    : new Date(Date.now() + 12 * 60 * 60 * 1000);

  const deadlineText =
    deadlineDate.toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    }) + " IST";

  const formattedBookingDate = booking?.bookingDate
    ? new Date(booking.bookingDate).toLocaleDateString("en-IN", {
        timeZone: "Asia/Kolkata",
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "N/A";

  const venueName = auditorium?.name || "Campus Auditorium";
  const formattedAmount = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(booking.totalPrice || 0);
  const shortRef = `#${String(booking._id).slice(-6).toUpperCase()}`;

  return {
    from: {
      name: process.env.FROM_NAME || "AuditoReserve",
      address: process.env.FROM_EMAIL,
    },
    to: user.email,
    subject: `Payment required: ${venueName} approved — AuditoReserve`,
    text: `Hi ${user.name},\n\nYour reservation for ${venueName} has been approved.\nDate: ${formattedBookingDate} (${booking.startTime} – ${booking.endTime})\nAmount: ${formattedAmount}\nDeadline: ${deadlineText}\n\nComplete payment: ${paymentLink}`,
    html: emailLayout({
      badge: "12-Hour Payment Hold",
      badgeType: "amber",
      heading: "Complete payment to lock your slot",
      body: `
        <p style="margin: 0 0 12px 0;">Hi <strong style="color: #0F172A;">${user.name}</strong>,</p>
        <p style="margin: 0 0 18px 0;">Your request for <strong style="color: #4F46E5;">${venueName}</strong> has been approved. Complete payment before the deadline below to confirm your reservation.</p>
        <table width="100%" border="0" cellpadding="0" cellspacing="0" style="background-color: #F8F9FC; border: 1px solid #E2E8F0; border-radius: 8px; overflow: hidden;">
          ${summaryRow("Venue", venueName)}
          ${summaryRow("Date", formattedBookingDate)}
          ${summaryRow("Time", `${booking.startTime} – ${booking.endTime} IST`)}
          ${summaryRow("Ref #", shortRef, { mono: true })}
          ${summaryRow("Deadline", deadlineText, { valueColor: "#B45309" })}
          ${summaryRow("Amount", formattedAmount, { valueColor: "#4F46E5", last: true })}
        </table>
      `,
      link: paymentLink,
      linkText: "Complete Payment",
      subtext: "Unpaid holds expire automatically after 12 hours and release the slot back to the campus schedule.",
    }),
  };
};
