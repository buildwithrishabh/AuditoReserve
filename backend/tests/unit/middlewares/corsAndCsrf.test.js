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
    process.env = { ...originalEnv };
    delete process.env.ALLOW_VERCEL_PREVIEWS;
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  test("allows requests with no Origin header", () => {
    expect(isOriginAllowed(undefined)).toBe(true);
    expect(isOriginAllowed(null)).toBe(true);
  });

  test("allows exact default and configured FRONTEND_URL origins", () => {
    process.env.FRONTEND_URL = "https://campus.example.edu/";
    expect(isOriginAllowed("https://audito-reserve.vercel.app")).toBe(true);
    expect(isOriginAllowed("http://localhost:5173")).toBe(true);
    expect(isOriginAllowed("https://campus.example.edu")).toBe(true);
  });

  test("blocks arbitrary *.vercel.app origins", () => {
    expect(isOriginAllowed("https://evil-app.vercel.app")).toBe(false);
    expect(isOriginAllowed("https://audito-reserve.vercel.app.evil.com")).toBe(false);
  });

  test("only allows project-slug previews when ALLOW_VERCEL_PREVIEWS=true", () => {
    expect(isOriginAllowed("https://audito-reserve-pr-42.vercel.app")).toBe(false);
    process.env.ALLOW_VERCEL_PREVIEWS = "true";
    expect(isOriginAllowed("https://audito-reserve-pr-42.vercel.app")).toBe(true);
    expect(isOriginAllowed("https://evil-app.vercel.app")).toBe(false);
    expect(isOriginAllowed("http://audito-reserve-pr-42.vercel.app")).toBe(false);
  });
});

describe("Unit: CSRF Protection Middleware", () => {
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
        Origin: "https://evil-app.vercel.app",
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
      headers: { Origin: "https://audito-reserve.vercel.app" },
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
        Origin: "https://audito-reserve.vercel.app",
        "X-Requested-With": "XMLHttpRequest",
      },
    });
    const res = createMockRes();
    const next = jest.fn();
    csrfProtection(req, res, next);
    expect(next).toHaveBeenCalledTimes(1);
  });
});
