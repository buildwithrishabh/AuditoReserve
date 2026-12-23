const PDFDocument = require("pdfkit");

/**
 * Formats a currency amount into standard Indian Rupee format.
 * @param {number} amount
 * @returns {string}
 */
function formatCurrency(amount) {
  const num = typeof amount === "number" ? amount : Number(amount) || 0;
  return "INR " + num.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

/**
 * Parses HH:MM into decimal hours and returns slot duration in hours.
 * @param {string} startTime
 * @param {string} endTime
 * @returns {number}
 */
function calculateHours(startTime, endTime) {
  if (!startTime || !endTime) return 0;
  const [sh, sm] = String(startTime).split(":").map(Number);
  const [eh, em] = String(endTime).split(":").map(Number);
  if ([sh, sm, eh, em].some((n) => Number.isNaN(n))) return 0;
  const diff = (eh * 60 + em) - (sh * 60 + sm);
  return diff > 0 ? Math.round((diff / 60) * 100) / 100 : 0;
}

/**
 * Generates a refined single-page PDF receipt matching the AuditoReserve Indigo (#4F46E5) design system.
 * @param {Object} data - Contains booking, payment, user, auditorium details
 * @param {stream.Writable} stream - Destination stream (e.g. Express res)
 */
function buildReceiptPdf(data, stream) {
  const { booking = {}, payment = {}, user = {}, auditorium = {} } = data;

  const doc = new PDFDocument({
    size: "A4",
    margin: 40,
    info: {
      Title: `Payment Receipt - ${payment.receipt || booking._id}`,
      Author: "AuditoReserve",
      Subject: "Auditorium Reservation Official Receipt Voucher",
      Keywords: "AuditoReserve, Receipt, Payment, Auditorium, TMU",
      Creator: "AuditoReserve Campus Management System",
    },
  });

  doc.pipe(stream);

  // AuditoReserve Indigo Brand Theme Palette
  const brandIndigo     = "#4F46E5";
  const brandIndigoSoft = "#EEF2FF";
  const slate900        = "#0F172A";
  const slate700        = "#334155";
  const slate500        = "#64748B";
  const slate400        = "#94A3B8";
  const slate200        = "#E2E8F0";
  const canvasBg        = "#F8F9FC";
  const emerald700      = "#047857";
  const emerald50       = "#ECFDF5";
  const emeraldBorder   = "#A7F3D0";

  const pageWidth = 595.28;
  const contentWidth = 515.28;
  const startX = 40;

  // 1. Top Indigo Accent Bar
  doc.rect(0, 0, pageWidth, 6).fill(brandIndigo);

  // 2. Header: AuditoReserve Arch Logo + Wordmark (Left) & Confirmed Badge + Ref (Right)
  const logoSize = 34;
  doc
    .circle(startX + logoSize / 2, 46, logoSize / 2)
    .fill(brandIndigo);

  // Minimalist auditorium arch mark inside circle
  doc
    .save()
    .strokeColor("#FFFFFF")
    .lineWidth(2)
    .moveTo(startX + 10, 52)
    .lineTo(startX + 10, 44)
    .bezierCurveTo(startX + 10, 38, startX + 24, 38, startX + 24, 44)
    .lineTo(startX + 24, 52)
    .stroke()
    .moveTo(startX + 8.5, 52)
    .lineTo(startX + 25.5, 52)
    .stroke()
    .restore();

  const brandTextX = startX + logoSize + 12;
  doc
    .fillColor(slate900)
    .font("Helvetica-Bold")
    .fontSize(18)
    .text("Audito", brandTextX, 34, { continued: true })
    .fillColor(brandIndigo)
    .text("Reserve");

  doc
    .fillColor(slate500)
    .font("Helvetica")
    .fontSize(8)
    .text("Campus Facilities Management · Official Receipt Voucher", brandTextX, 56);

  // Right: Confirmed Pill & Monospace Booking/Receipt Ref
  const receiptNumber =
    payment.receipt ||
    `AR-${new Date(payment.paidAt || Date.now()).getFullYear()}-${String(booking._id || "").slice(-6).toUpperCase()}`;

  const pillW = 86;
  const pillH = 18;
  const pillX = startX + contentWidth - pillW;
  const pillY = 32;

  doc
    .roundedRect(pillX, pillY, pillW, pillH, 9)
    .fillAndStroke(emerald50, emeraldBorder);

  doc
    .fillColor(emerald700)
    .font("Helvetica-Bold")
    .fontSize(7.5)
    .text("CONFIRMED", pillX, pillY + 5, { width: pillW, align: "center", characterSpacing: 0.5 });

  doc
    .fillColor(slate900)
    .font("Courier-Bold")
    .fontSize(9)
    .text(receiptNumber, 330, 56, { align: "right", width: 225 });

  const shortRef = booking._id ? `#${String(booking._id).slice(-6).toUpperCase()}` : "N/A";
  doc
    .fillColor(slate500)
    .font("Courier")
    .fontSize(7.8)
    .text(`Booking Ref: ${shortRef}`, 330, 69, { align: "right", width: 225 });

  // Divider
  doc
    .moveTo(startX, 90)
    .lineTo(startX + contentWidth, 90)
    .strokeColor(slate200)
    .lineWidth(1)
    .stroke();

  // 3. Structured 2-Column Event Details Grid
  const gridY = 108;
  const gridH = 128;
  const col1X = startX + 18;
  const col2X = startX + contentWidth / 2 + 10;
  const colW = contentWidth / 2 - 28;

  doc
    .roundedRect(startX, gridY, contentWidth, gridH, 8)
    .fillAndStroke(canvasBg, slate200);

  const formattedDate = booking.bookingDate
    ? new Date(booking.bookingDate).toLocaleDateString("en-IN", {
        weekday: "short",
        day: "2-digit",
        month: "short",
        year: "numeric",
        timeZone: "Asia/Kolkata",
      })
    : "N/A";

  const slotText = `${booking.startTime || "N/A"} – ${booking.endTime || "N/A"} IST`;
  const paidAtString = payment.paidAt
    ? new Date(payment.paidAt).toLocaleString("en-IN", {
        timeZone: "Asia/Kolkata",
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      }) + " IST"
    : new Date().toLocaleDateString("en-IN");

  const drawField = (label, value, x, y, width, mono = false) => {
    doc
      .fillColor(slate500)
      .font("Helvetica-Bold")
      .fontSize(7)
      .text(label.toUpperCase(), x, y, { width, characterSpacing: 0.4 });
    doc
      .fillColor(slate900)
      .font(mono ? "Courier-Bold" : "Helvetica-Bold")
      .fontSize(9.5)
      .text(value || "—", x, y + 11, { width, ellipsis: true });
  };

  drawField("Venue", auditorium.name || "Campus Auditorium", col1X, gridY + 14, colW);
  drawField("Event Date", formattedDate, col2X, gridY + 14, colW);

  drawField("Time Window", slotText, col1X, gridY + 52, colW);
  drawField("Payment Date", paidAtString, col2X, gridY + 52, colW);

  drawField("Booked By", user.name || "Student / Organizer", col1X, gridY + 90, colW);
  drawField("Email", user.email || "No email on record", col2X, gridY + 90, colW);

  // 4. Event Purpose
  const purposeSectionY = gridY + gridH + 18;
  const purposeText = booking.purpose || "Auditorium Reservation & Campus Event";

  doc
    .fillColor(slate500)
    .font("Helvetica-Bold")
    .fontSize(7.5)
    .text("EVENT PURPOSE", startX, purposeSectionY, { characterSpacing: 0.4 });

  doc.font("Helvetica").fontSize(9);
  const purposeHeight = Math.max(30, doc.heightOfString(purposeText, { width: contentWidth - 28 }) + 16);

  doc
    .roundedRect(startX, purposeSectionY + 12, contentWidth, purposeHeight, 6)
    .fillAndStroke("#FFFFFF", slate200);

  doc
    .fillColor(slate700)
    .font("Helvetica")
    .fontSize(9)
    .text(purposeText, startX + 14, purposeSectionY + 20, { width: contentWidth - 28, lineGap: 2 });

  // 5. Itemized Amount Summary
  const summaryY = purposeSectionY + 12 + purposeHeight + 22;

  doc
    .fillColor(slate900)
    .font("Helvetica-Bold")
    .fontSize(10)
    .text("Amount Summary", startX, summaryY);

  const tableY = summaryY + 16;
  doc
    .roundedRect(startX, tableY, contentWidth, 24, 4)
    .fill(slate900);

  doc
    .fillColor("#FFFFFF")
    .font("Helvetica-Bold")
    .fontSize(7.5)
    .text("DESCRIPTION", startX + 14, tableY + 8)
    .text("CALCULATION", 280, tableY + 8)
    .text("AMOUNT", 425, tableY + 8, { align: "right", width: 116 });

  const totalAmount = Number(payment.amount || booking.totalPrice || 0);
  const hours = calculateHours(booking.startTime, booking.endTime);
  const rate = Number(auditorium.basePrice) || (hours > 0 ? Math.round((totalAmount / hours) * 100) / 100 : 0);
  const calcText =
    hours > 0 && rate > 0
      ? `${formatCurrency(rate)}/hr × ${hours} hr${hours === 1 ? "" : "s"}`
      : slotText;

  const rowY = tableY + 24;
  doc
    .rect(startX, rowY, contentWidth, 38)
    .fillAndStroke("#FFFFFF", slate200);

  doc
    .fillColor(slate900)
    .font("Helvetica-Bold")
    .fontSize(9)
    .text(auditorium.name || "Campus Auditorium Reservation", startX + 14, rowY + 9);

  doc
    .fillColor(slate500)
    .font("Helvetica")
    .fontSize(7.5)
    .text("Confirmed venue booking & authorized facility access", startX + 14, rowY + 22);

  doc
    .fillColor(slate700)
    .font("Helvetica")
    .fontSize(8)
    .text(calcText, 280, rowY + 14);

  doc
    .fillColor(slate900)
    .font("Helvetica-Bold")
    .fontSize(9)
    .text(formatCurrency(totalAmount), 425, rowY + 14, { align: "right", width: 116 });

  // Total Paid Highlight Row
  const totalY = rowY + 38;
  doc
    .rect(startX, totalY, contentWidth, 38)
    .fillAndStroke(brandIndigoSoft, slate200);

  doc
    .fillColor(slate900)
    .font("Helvetica-Bold")
    .fontSize(9.5)
    .text("TOTAL PAID", startX + 14, totalY + 14);

  doc
    .fillColor(brandIndigo)
    .font("Helvetica-Bold")
    .fontSize(14)
    .text(formatCurrency(totalAmount), 380, totalY + 11, { align: "right", width: 161 });

  // 6. Transaction Credentials
  const certY = totalY + 54;
  doc
    .roundedRect(startX, certY, contentWidth, 56, 6)
    .fillAndStroke(emerald50, emeraldBorder);

  doc
    .fillColor(emerald700)
    .font("Helvetica-Bold")
    .fontSize(8)
    .text("VERIFIED PAYMENT CREDENTIALS", startX + 14, certY + 10, { characterSpacing: 0.3 });

  doc
    .fillColor(slate700)
    .font("Helvetica")
    .fontSize(8)
    .text(`Gateway: ${payment.gateway || "Razorpay"}`, startX + 14, certY + 26)
    .text(`Transaction ID: ${payment.gatewayPaymentId || "Verified"}`, startX + 14, certY + 38);

  doc
    .fillColor(slate700)
    .font("Helvetica")
    .fontSize(8)
    .text(`Order ID: ${payment.gatewayOrderId || "—"}`, 300, certY + 26)
    .text(`Status: Captured & Settled`, 300, certY + 38);

  // 7. Minimal Policy Footer (Single Page Guaranteed)
  const footerY = 752;
  doc
    .moveTo(startX, footerY)
    .lineTo(startX + contentWidth, footerY)
    .strokeColor(slate200)
    .lineWidth(0.75)
    .stroke();

  const supportEmail = process.env.SUPPORT_EMAIL || "facilities@tmu.ac.in";
  doc
    .fillColor(slate500)
    .font("Helvetica")
    .fontSize(7.5)
    .text(
      `All schedules displayed in IST (Asia/Kolkata). For assistance or AV setup, contact ${supportEmail}.`,
      startX,
      footerY + 10,
      { align: "center", width: contentWidth }
    )
    .fillColor(slate400)
    .text(
      "© 2026 AuditoReserve · Campus Facilities Management · Computer-generated receipt — no physical signature required.",
      startX,
      footerY + 22,
      { align: "center", width: contentWidth }
    );

  doc.end();
}

module.exports = {
  buildReceiptPdf,
};
