const { isOriginAllowed } = require("../../../src/config/cors");
const { csrfProtection } = require("../../../src/middlewares/csrfMiddleware");

function createMockRes() {
  const res = {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
  return res;
}

function createMockReq({ method = "POST", cookies = {}, headers = {} } = {}) {
  const normalized = {};
  Object.entries(headers).forEach(([k, v]) => {
    normalized[k.toLowerCase()] = v;
  });
  return {
    method,
    originalUrl: "/api/bookings/createBooking",
    cookies,
    get: (name) => normalized[name.toLowerCase()],
  };
}

describe("Unit: Strict CORS allow-list", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv, FRONTEND_URL: "https://auditoreserve.pages.dev/" };
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  test("allows requests with no Origin header", () => {
    expect(isOriginAllowed(undefined)).toBe(true);
    expect(isOriginAllowed(null)).toBe(true);
  });

  test("allows exact local defaults and configured FRONTEND_URL origins", () => {
    expect(isOriginAllowed("http://localhost:5173")).toBe(true);
    expect(isOriginAllowed("http://localhost:3000")).toBe(true);
    expect(isOriginAllowed("https://auditoreserve.pages.dev")).toBe(true);
  });

  test("blocks unconfigured origins including vercel.app and spoofed domains", () => {
    expect(isOriginAllowed("https://audito-reserve.vercel.app")).toBe(false);
    expect(isOriginAllowed("https://evil-app.pages.dev")).toBe(false);
    expect(isOriginAllowed("https://auditoreserve.pages.dev.evil.com")).toBe(false);
  });
});

describe("Unit: CSRF Protection Middleware", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv, FRONTEND_URL: "https://auditoreserve.pages.dev" };
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  test("skips safe methods", () => {
    const req = createMockReq({ method: "GET", cookies: { accessToken: "abc" } });
    const res = createMockRes();
    const next = jest.fn();
    csrfProtection(req, res, next);
    expect(next).toHaveBeenCalledTimes(1);
  });

  test("skips requests with no auth cookies (e.g. login, webhooks, Bearer clients)", () => {
    const req = createMockReq({ method: "POST", cookies: {} });
    const res = createMockRes();
    const next = jest.fn();
    csrfProtection(req, res, next);
    expect(next).toHaveBeenCalledTimes(1);
  });

  test("blocks cookie-authenticated mutating request from untrusted Origin", () => {
    const req = createMockReq({
      method: "POST",
      cookies: { accessToken: "abc" },
      headers: {
        Origin: "https://evil-app.pages.dev",
        "X-Requested-With": "XMLHttpRequest",
      },
    });
    const res = createMockRes();
    const next = jest.fn();
    csrfProtection(req, res, next);
    expect(next).not.toHaveBeenCalled();
    expect(res.statusCode).toBe(403);
  });

  test("blocks cookie-authenticated mutating request from untrusted Referer", () => {
    const req = createMockReq({
      method: "DELETE",
      cookies: { accessToken: "abc" },
      headers: {
        Referer: "https://evil.example.com/attack",
        "X-Requested-With": "XMLHttpRequest",
      },
    });
    const res = createMockRes();
    const next = jest.fn();
    csrfProtection(req, res, next);
    expect(next).not.toHaveBeenCalled();
    expect(res.statusCode).toBe(403);
  });

  test("blocks cookie-authenticated mutating request missing custom header", () => {
    const req = createMockReq({
      method: "POST",
      cookies: { refreshToken: "ref" },
      headers: { Origin: "https://auditoreserve.pages.dev" },
    });
    const res = createMockRes();
    const next = jest.fn();
    csrfProtection(req, res, next);
    expect(next).not.toHaveBeenCalled();
    expect(res.statusCode).toBe(403);
  });

  test("allows valid cookie-authenticated mutating request with trusted Origin and X-Requested-With", () => {
    const req = createMockReq({
      method: "POST",
      cookies: { accessToken: "abc" },
      headers: {
        Origin: "https://auditoreserve.pages.dev",
        "X-Requested-With": "XMLHttpRequest",
      },
    });
    const res = createMockRes();
    const next = jest.fn();
    csrfProtection(req, res, next);
    expect(next).toHaveBeenCalledTimes(1);
  });
});
