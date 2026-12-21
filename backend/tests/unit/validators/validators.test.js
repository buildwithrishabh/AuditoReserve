const {
  objectIdSchema,
  time24HourSchema,
  paginationQuerySchema,
} = require("../../../src/validators/commonValidators");
const {
  registerSchema,
  loginSchema,
  verifyEmailSchema,
  forgetPassSchema,
  resetPasswordSchema,
  resendVerificationSchema,
} = require("../../../src/validators/authValidators");
const {
  createBookingSchema,
  updateBookingStatusSchema,
  cancelBookingSchema,
  calendarBookingSchema,
  listBookingsQuerySchema,
} = require("../../../src/validators/bookingValidators");
const {
  createAuditoriumSchema,
  updateAuditoriumSchema,
} = require("../../../src/validators/auditoriumValidators");
const {
  verifyPaymentSchema,
  receiptParamSchema,
} = require("../../../src/validators/paymentValidators");
const {
  notificationIdParamSchema,
  getNotificationsQuerySchema,
} = require("../../../src/validators/notificationValidators");

const VALID_ID = "507f1f77bcf86cd799439011";

describe("Unit: Zod Validators", () => {
  describe("commonValidators", () => {
    it.each([
      ["valid lowercase hex", VALID_ID, VALID_ID],
      ["valid uppercase hex", "507F1F77BCF86CD799439011", "507F1F77BCF86CD799439011"],
      ["trims surrounding whitespace", `  ${VALID_ID}  `, VALID_ID],
    ])("objectIdSchema accepts %s", (_label, input, expected) => {
      const result = objectIdSchema.safeParse(input);
      expect(result.success).toBe(true);
      expect(result.data).toBe(expected);
    });

    it.each([
      ["23 chars (too short)", "507f1f77bcf86cd79943901"],
      ["25 chars (too long)", "507f1f77bcf86cd799439011a"],
      ["non-hex char", "507f1f77bcf86cd79943901g"],
      ["empty string", ""],
      ["object injection payload", { $ne: null }],
    ])("objectIdSchema rejects %s", (_label, input) => {
      const result = objectIdSchema.safeParse(input);
      expect(result.success).toBe(false);
    });

    it.each(["0:00", "9:05", "09:30", "14:00", "23:59"])(
      "time24HourSchema accepts %s",
      (time) => {
        expect(time24HourSchema.safeParse(time).success).toBe(true);
      }
    );

    it.each(["24:00", "12:60", "99:00", "9:5", "", "09:30:00", 930])(
      "time24HourSchema rejects %j",
      (time) => {
        expect(time24HourSchema.safeParse(time).success).toBe(false);
      }
    );

    it("paginationQuerySchema applies defaults and coerces numeric strings", () => {
      expect(paginationQuerySchema.parse({})).toEqual({ page: 1, limit: 20 });
      expect(paginationQuerySchema.parse({ page: "3", limit: "100" })).toEqual({
        page: 3,
        limit: 100,
      });
    });

    it.each([
      ["page 0", { page: 0 }],
      ["negative page", { page: -1 }],
      ["float page", { page: 1.5 }],
      ["limit 0", { limit: 0 }],
      ["limit 101", { limit: 101 }],
    ])("paginationQuerySchema rejects %s", (_label, query) => {
      expect(paginationQuerySchema.safeParse(query).success).toBe(false);
    });
  });

  describe("authValidators", () => {
    it("registerSchema accepts valid registration data and trims name/email", () => {
      const result = registerSchema.body.safeParse({
        name: "  Alice  ",
        email: "  alice@tmu.ac.in  ",
        password: "Password123",
      });
      expect(result.success).toBe(true);
      expect(result.data.name).toBe("Alice");
      expect(result.data.email).toBe("alice@tmu.ac.in");
    });

    it.each([
      ["NoSQL injection object email", { email: { $ne: null }, password: "secret" }],
      ["NoSQL injection object password", { email: "a@tmu.ac.in", password: { $ne: null } }],
      ["invalid email format", { email: "not-an-email", password: "secret" }],
      ["whitespace-only email", { email: "   ", password: "secret" }],
      ["empty password", { email: "a@tmu.ac.in", password: "" }],
    ])("loginSchema rejects %s", (_label, body) => {
      expect(loginSchema.body.safeParse(body).success).toBe(false);
    });

    it("verifyEmailSchema rejects missing or whitespace-only token", () => {
      expect(verifyEmailSchema.query.safeParse({}).success).toBe(false);
      expect(verifyEmailSchema.query.safeParse({ token: "   " }).success).toBe(false);
      expect(verifyEmailSchema.query.safeParse({ token: "abc123" }).success).toBe(true);
    });

    it("forgetPassSchema and resendVerificationSchema reject invalid emails", () => {
      expect(forgetPassSchema.body.safeParse({ email: "bad" }).success).toBe(false);
      expect(resendVerificationSchema.body.safeParse({ email: "" }).success).toBe(false);
      expect(forgetPassSchema.body.safeParse({ email: "u@tmu.ac.in" }).success).toBe(true);
      expect(resendVerificationSchema.body.safeParse({ email: "u@tmu.ac.in" }).success).toBe(true);
    });

    it("resetPasswordSchema requires both non-empty token param and password body", () => {
      expect(resetPasswordSchema.params.safeParse({ token: "  " }).success).toBe(false);
      expect(resetPasswordSchema.body.safeParse({ password: "" }).success).toBe(false);
      expect(resetPasswordSchema.params.safeParse({ token: "tok" }).success).toBe(true);
      expect(resetPasswordSchema.body.safeParse({ password: "new" }).success).toBe(true);
    });
  });

  describe("bookingValidators", () => {
    const fixedToday = new Date("2026-06-15T10:00:00.000Z");

    beforeEach(() => {
      jest.useFakeTimers();
      jest.setSystemTime(fixedToday);
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it("createBookingSchema normalizes H:MM when comparing startTime < endTime", () => {
      const result = createBookingSchema.body.safeParse({
        auditoriumId: VALID_ID,
        bookingDate: "2026-06-15",
        startTime: "9:00",
        endTime: "10:00",
        purpose: "Morning Seminar",
      });
      expect(result.success).toBe(true);
    });

    it("createBookingSchema rejects equal or reversed startTime/endTime", () => {
      const equal = createBookingSchema.body.safeParse({
        auditoriumId: VALID_ID,
        bookingDate: "2026-06-16",
        startTime: "10:00",
        endTime: "10:00",
        purpose: "Zero-length event",
      });
      expect(equal.success).toBe(false);
      expect(equal.error.issues[0].message).toBe("Start time must be before end time");

      const reversed = createBookingSchema.body.safeParse({
        auditoriumId: VALID_ID,
        bookingDate: "2026-06-16",
        startTime: "14:00",
        endTime: "13:59",
        purpose: "Reversed event",
      });
      expect(reversed.success).toBe(false);
      expect(reversed.error.issues[0].message).toBe("Start time must be before end time");
    });

    it("createBookingSchema rejects past dates and invalid date strings", () => {
      const past = createBookingSchema.body.safeParse({
        auditoriumId: VALID_ID,
        bookingDate: "2026-06-14",
        startTime: "10:00",
        endTime: "12:00",
        purpose: "Yesterday",
      });
      expect(past.success).toBe(false);
      expect(past.error.issues[0].message).toBe("Booking date must be today or future");

      const invalid = createBookingSchema.body.safeParse({
        auditoriumId: VALID_ID,
        bookingDate: "not-a-date",
        startTime: "10:00",
        endTime: "12:00",
        purpose: "Bad date",
      });
      expect(invalid.success).toBe(false);
      expect(invalid.error.issues[0].message).toBe("Invalid booking date");
    });

    it("updateBookingStatusSchema only allows 'approved' or 'cancelled'", () => {
      expect(
        updateBookingStatusSchema.body.safeParse({ status: "approved" }).success
      ).toBe(true);
      expect(
        updateBookingStatusSchema.body.safeParse({ status: "cancelled" }).success
      ).toBe(true);
      expect(
        updateBookingStatusSchema.body.safeParse({ status: "confirmed" }).success
      ).toBe(false);
      expect(
        updateBookingStatusSchema.params.safeParse({ id: "bad-id" }).success
      ).toBe(false);
    });

    it("cancelBookingSchema validates ObjectId param", () => {
      expect(cancelBookingSchema.params.safeParse({ id: VALID_ID }).success).toBe(true);
      expect(cancelBookingSchema.params.safeParse({ id: "123" }).success).toBe(false);
    });

    it.each([
      ["2026-01", true],
      ["2026-12", true],
      ["2026-00", false],
      ["2026-13", false],
      ["2026-1", false],
      ["26-01", false],
    ])("calendarBookingSchema month %s -> valid=%s", (month, expected) => {
      const result = calendarBookingSchema.query.safeParse({
        auditoriumId: VALID_ID,
        month,
      });
      expect(result.success).toBe(expected);
    });

    it("listBookingsQuerySchema validates status enum and limit bounds", () => {
      expect(
        listBookingsQuerySchema.query.safeParse({
          status: "expired",
          page: "2",
          limit: "50",
        }).success
      ).toBe(true);
      expect(
        listBookingsQuerySchema.query.safeParse({ status: "unknown" }).success
      ).toBe(false);
      expect(
        listBookingsQuerySchema.query.safeParse({ limit: "101" }).success
      ).toBe(false);
    });
  });

  describe("auditoriumValidators", () => {
    it("createAuditoriumSchema accepts string or array amenities and enforces 500-char description limit", () => {
      const base = {
        name: "Grand Hall",
        capacity: "500",
        basePrice: "1500",
        description: "a".repeat(500),
      };
      expect(
        createAuditoriumSchema.body.safeParse({ ...base, amenities: "AC, Mic" }).success
      ).toBe(true);
      expect(
        createAuditoriumSchema.body.safeParse({ ...base, amenities: ["AC", "Mic"] }).success
      ).toBe(true);

      const tooLong = createAuditoriumSchema.body.safeParse({
        ...base,
        description: "a".repeat(501),
      });
      expect(tooLong.success).toBe(false);
      expect(tooLong.error.issues[0].message).toBe(
        "Description cannot exceed 500 characters"
      );
    });

    it.each([
      ["float capacity", { capacity: 100.5 }],
      ["zero capacity", { capacity: 0 }],
      ["negative price", { basePrice: -10 }],
      ["zero price", { basePrice: 0 }],
    ])("createAuditoriumSchema rejects %s", (_label, override) => {
      const result = createAuditoriumSchema.body.safeParse({
        name: "Hall",
        capacity: 100,
        basePrice: 500,
        description: "Valid",
        ...override,
      });
      expect(result.success).toBe(false);
    });

    it("updateAuditoriumSchema allows partial updates with valid ObjectId", () => {
      expect(updateAuditoriumSchema.params.safeParse({ id: VALID_ID }).success).toBe(true);
      expect(updateAuditoriumSchema.body.safeParse({ basePrice: "2000" }).success).toBe(true);
      expect(updateAuditoriumSchema.body.safeParse({ name: "   " }).success).toBe(false);
    });
  });

  describe("paymentValidators & notificationValidators", () => {
    it("verifyPaymentSchema rejects whitespace-only Razorpay fields and invalid bookingId", () => {
      const valid = {
        bookingId: VALID_ID,
        razorpay_order_id: "order_123",
        razorpay_payment_id: "pay_123",
        razorpay_signature: "sig_123",
      };
      expect(verifyPaymentSchema.body.safeParse(valid).success).toBe(true);
      expect(
        verifyPaymentSchema.body.safeParse({ ...valid, bookingId: "bad" }).success
      ).toBe(false);
      expect(
        verifyPaymentSchema.body.safeParse({ ...valid, razorpay_signature: "   " }).success
      ).toBe(false);
    });

    it("receiptParamSchema accepts pdf/json format and rejects others", () => {
      expect(receiptParamSchema.query.safeParse({ format: "pdf" }).success).toBe(true);
      expect(receiptParamSchema.query.safeParse({ format: "json" }).success).toBe(true);
      expect(receiptParamSchema.query.safeParse({}).success).toBe(true);
      expect(receiptParamSchema.query.safeParse({ format: "xml" }).success).toBe(false);
    });

    it("notificationValidators validate ObjectId and pagination bounds", () => {
      expect(notificationIdParamSchema.params.safeParse({ id: VALID_ID }).success).toBe(true);
      expect(notificationIdParamSchema.params.safeParse({ id: "nope" }).success).toBe(false);
      expect(getNotificationsQuerySchema.query.safeParse({ limit: "100" }).success).toBe(true);
      expect(getNotificationsQuerySchema.query.safeParse({ limit: "101" }).success).toBe(false);
    });
  });
});
