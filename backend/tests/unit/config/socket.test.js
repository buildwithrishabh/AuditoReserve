const jwt = require("jsonwebtoken");

// Mock Socket.io Server and Redis adapter so tests remain hermetic and fast
const mockEmit = jest.fn();
const mockTo = jest.fn(() => ({ emit: mockEmit }));
const mockClose = jest.fn((cb) => cb && cb());
const mockAdapter = jest.fn();
const mockUse = jest.fn();
const mockOn = jest.fn();

let capturedServerOptions = null;

jest.mock("socket.io", () => ({
  Server: jest.fn().mockImplementation((_server, options) => {
    capturedServerOptions = options;
    return {
      adapter: mockAdapter,
      use: mockUse,
      on: mockOn,
      to: mockTo,
      close: mockClose,
    };
  }),
}));

jest.mock("@socket.io/redis-adapter", () => ({
  createAdapter: jest.fn(() => "mock-adapter"),
}));

const {
  initSocket,
  closeSocket,
  sendRealTimeNotification,
  getIo,
} = require("../../../src/config/socket");

describe("Unit: Socket.io Configuration & Security", () => {
  let authMiddleware;
  let connectionHandler;

  beforeEach(() => {
    jest.clearAllMocks();
    capturedServerOptions = null;
    initSocket({});
    authMiddleware = mockUse.mock.calls[0][0];
    connectionHandler = mockOn.mock.calls.find(([event]) => event === "connection")[1];
  });

  afterEach(async () => {
    await closeSocket();
  });

  describe("CORS origin allowlist", () => {
    it.each([
      ["empty origin (same-origin/server)", undefined],
      ["configured FRONTEND_URL", process.env.FRONTEND_URL],
      ["localhost:5173", "http://localhost:5173"],
      ["localhost:3000", "http://localhost:3000"],
    ])("allows %s", (_label, origin) => {
      const cb = jest.fn();
      capturedServerOptions.cors.origin(origin, cb);
      expect(cb).toHaveBeenCalledWith(null, true);
    });

    it.each([
      ["untrusted external domain", "https://evil.example.com"],
      ["unconfigured Vercel preview deployment", "https://auditoreserve-pr-42.vercel.app"],
      ["lookalike suffix domain", "https://notvercel.app"],
      ["malformed origin URL", "not-a-valid-url"],
    ])("blocks %s", (_label, origin) => {
      const cb = jest.fn();
      capturedServerOptions.cors.origin(origin, cb);
      const err = cb.mock.calls[0][0];
      expect(err).toBeInstanceOf(Error);
      expect(err.message).toContain("CORS policy does not allow socket access");
    });
  });

  describe("JWT handshake authentication middleware", () => {
    const createValidToken = (id = "user-123") =>
      jwt.sign({ id }, process.env.JWT_ACCESS_SECRET, { expiresIn: "15m" });

    it("authenticates using accessToken cookie", () => {
      const token = createValidToken("cookie-user");
      const socket = { handshake: { headers: { cookie: `accessToken=${token}` } } };
      const next = jest.fn();

      authMiddleware(socket, next);

      expect(next).toHaveBeenCalledWith();
      expect(socket.userId).toBe("cookie-user");
    });

    it("authenticates using handshake.auth.token", () => {
      const token = createValidToken("auth-user");
      const socket = { handshake: { headers: {}, auth: { token } } };
      const next = jest.fn();

      authMiddleware(socket, next);

      expect(next).toHaveBeenCalledWith();
      expect(socket.userId).toBe("auth-user");
    });

    it("authenticates using Bearer Authorization header", () => {
      const token = createValidToken("header-user");
      const socket = {
        handshake: { headers: { authorization: `Bearer ${token}` } },
      };
      const next = jest.fn();

      authMiddleware(socket, next);

      expect(next).toHaveBeenCalledWith();
      expect(socket.userId).toBe("header-user");
    });

    it("rejects connection when no token is provided", () => {
      const socket = { handshake: { headers: {}, auth: {} } };
      const next = jest.fn();

      authMiddleware(socket, next);

      const err = next.mock.calls[0][0];
      expect(err).toBeInstanceOf(Error);
      expect(err.message).toBe("Authentication error: No token provided");
    });

    it("rejects connection when token is signed with wrong secret", () => {
      const forged = jwt.sign({ id: "admin" }, "wrong-secret");
      const socket = { handshake: { headers: {}, auth: { token: forged } } };
      const next = jest.fn();

      authMiddleware(socket, next);

      const err = next.mock.calls[0][0];
      expect(err).toBeInstanceOf(Error);
      expect(err.message).toBe("Authentication error: Invalid credentials");
    });

    it("rejects connection when token is expired", () => {
      const expired = jwt.sign({ id: "u1" }, process.env.JWT_ACCESS_SECRET, {
        expiresIn: "-5s",
      });
      const socket = { handshake: { headers: {}, auth: { token: expired } } };
      const next = jest.fn();

      authMiddleware(socket, next);

      const err = next.mock.calls[0][0];
      expect(err).toBeInstanceOf(Error);
      expect(err.message).toBe("Authentication error: Invalid credentials");
    });
  });

  describe("Rooms, notifications, and lifecycle", () => {
    it("joins user-scoped room on connection and registers disconnect handler", () => {
      const socket = { id: "sock-1", userId: "u-99", join: jest.fn(), on: jest.fn() };

      connectionHandler(socket);

      expect(socket.join).toHaveBeenCalledWith("user:u-99");
      expect(socket.on).toHaveBeenCalledWith("disconnect", expect.any(Function));
      // Exercise disconnect callback without throwing
      const disconnectFn = socket.on.mock.calls.find(([e]) => e === "disconnect")[1];
      expect(() => disconnectFn()).not.toThrow();
    });

    it("routes real-time notifications to user:<userId> room", () => {
      const payload = { title: "Booking Approved" };
      sendRealTimeNotification("u-42", payload);

      expect(mockTo).toHaveBeenCalledWith("user:u-42");
      expect(mockEmit).toHaveBeenCalledWith("notification", payload);
      expect(getIo()).toBeDefined();
    });

    it("closes Socket.io server during closeSocket()", async () => {
      await closeSocket();
      expect(mockClose).toHaveBeenCalled();
    });
  });
});
