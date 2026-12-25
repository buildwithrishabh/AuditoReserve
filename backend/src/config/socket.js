const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");
const { parseCookie } = require("cookie");
const logger = require("./logger");
const redisClient = require("./redis");
const { createAdapter } = require("@socket.io/redis-adapter");
const { isOriginAllowed } = require("./cors");
const { socketConnectedClients } = require("./metrics");

let io;
let pubClient;
let subClient;

const initSocket = (server) => {
  io = new Server(server, {
    cors: {
      origin: (origin, callback) => {
        if (isOriginAllowed(origin)) {
          return callback(null, true);
        }
        logger.warn(`[Socket] CORS blocked request from origin: ${origin}`);
        return callback(new Error(`CORS policy does not allow socket access from ${origin}`));
      },
      credentials: true,
    },
    pingInterval: 10000,
    pingTimeout: 5000,
  });

  // Pub/Sub for scaling server
  pubClient = redisClient.duplicate();
  subClient = redisClient.duplicate();

  pubClient.on("error", (err) => {
    logger.error("[Socket] Redis PubClient error:", err);
  });
  subClient.on("error", (err) => {
    logger.error("[Socket] Redis SubClient error:", err);
  });

  io.adapter(createAdapter(pubClient, subClient));

  io.use((socket, next) => {
    try {
      const cookieHeader = socket.handshake.headers?.cookie || "";
      const cookies = parseCookie(cookieHeader);
      let token =
        cookies.accessToken ||
        socket.handshake.auth?.token ||
        socket.handshake.headers?.authorization;

      if (!token) {
        return next(new Error("Authentication error: No token provided"));
      }

      if (typeof token === "string" && token.startsWith("Bearer ")) {
        token = token.slice(7).trim();
      }

      const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
      socket.userId = decoded.id; // Attaching user Id to socket
      next();
    } catch (error) {
      logger.error("Socket authentication failed:", error.message || error);
      next(new Error("Authentication error: Invalid credentials"));
    }
  });

  io.on("connection", (socket) => {
    const userId = socket.userId;

    socketConnectedClients.inc();
    socket.join(`user:${userId}`);
    logger.info(
      `[Socket] User connected: ${userId} joined room user:${userId}`,
    );

    socket.on("disconnect", () => {
      socketConnectedClients.dec();
      logger.info(
        `[Socket] User disconnected: ${userId} (Socket ID: ${socket.id})`,
      );
    });
  });
  return io;
};

const sendRealTimeNotification = (userId, notification) => {
  if (io) {
    io.to(`user:${userId.toString()}`).emit("notification", notification);
    logger.info(
      `[Socket] Real-time notification routed to room user:${userId}`,
    );
  }
};

const closeSocket = async () => {
  try {
    if (io) {
      await new Promise((resolve) => io.close(resolve));
      logger.info("[Socket] Socket.io server closed.");
    }
    if (pubClient) {
      await pubClient.quit();
      logger.info("[Socket] Redis PubClient closed.");
    }
    if (subClient) {
      await subClient.quit();
      logger.info("[Socket] Redis SubClient closed.");
    }
  } catch (err) {
    logger.error("[Socket] Error closing socket/redis adapter:", err);
  }
};

module.exports = {
  initSocket,
  closeSocket,
  sendRealTimeNotification,
  getIo: () => io,
};
