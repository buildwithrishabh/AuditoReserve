const {
  generateVerificationEmail,
  generateResetPasswordEmail,
  bookingUpdatedEmail,
  paymentRequestEmail,
} = require("../../../src/utils/EmailOptions");

describe("Unit: EmailOptions Templates", () => {
  const user = { name: "Rishabh", email: "rishabh@tmu.ac.in" };

  it("generateVerificationEmail builds verification link, subject, and recipient", async () => {
    const mail = await generateVerificationEmail(user, "tok_abc");

    expect(mail.to).toBe(user.email);
    expect(mail.subject).toContain("Verify your email address");
    expect(mail.text).toContain(`${process.env.FRONTEND_URL}/verify-email?token=tok_abc`);
    expect(mail.html).toContain("Verify Email Address");
    expect(mail.html).toContain(user.name);
  });

  it("generateResetPasswordEmail includes reset link and 10-minute expiry notice", async () => {
    const mail = await generateResetPasswordEmail(user, "reset_xyz");

    expect(mail.to).toBe(user.email);
    expect(mail.subject).toContain("Reset your password");
    expect(mail.text).toContain(`${process.env.FRONTEND_URL}/reset-password?token=reset_xyz`);
    expect(mail.html).toContain("10 minutes");
  });

  it.each([
    ["confirmed", "Reservation Confirmed", "View & Download Receipt", "?receipt=b1"],
    ["approved", "Reservation Approved", "Complete Payment Now", "/student/payment/b1"],
    ["cancelled", "Reservation Cancelled", "View My Reservations", "/student/my-bookings"],
    ["pending", "Reservation Pending Review", "View My Reservations", "/student/my-bookings"],
  ])(
    "bookingUpdatedEmail formats %s status with matching CTA and link",
    async (status, expectedSubjectPart, expectedCta, expectedLinkPart) => {
      const mail = await bookingUpdatedEmail(user, "b1", status);

      expect(mail.to).toBe(user.email);
      expect(mail.subject).toContain(expectedSubjectPart);
      expect(mail.html).toContain(expectedCta);
      expect(mail.html).toContain(expectedLinkPart);
    }
  );

  it("paymentRequestEmail formats INR amount, IST deadline, and fallback venue name", async () => {
    const booking = {
      _id: "b99",
      bookingDate: "2026-07-01T00:00:00.000Z",
      startTime: "10:00",
      endTime: "12:00",
      totalPrice: 2500,
    };

    const mail = await paymentRequestEmail(user, booking, null, null);

    expect(mail.to).toBe(user.email);
    expect(mail.subject).toContain("Campus Auditorium");
    expect(mail.text).toContain("IST");
    expect(mail.html).toContain("/student/payment/b99");
    expect(mail.html).toContain("2,500");
  });
});
