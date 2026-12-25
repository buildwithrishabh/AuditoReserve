const express = require("express");
const mongoose = require("mongoose");
const redisClient = require("./config/redis");
const { requestIdMiddleware } = require("./middlewares/requestIdMiddleware");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const dotenv = require("dotenv");
const cookieParser = require("cookie-parser");
const { slidingWindowLimiter } = require("./middlewares/rateLimiter");
const { isOriginAllowed } = require("./config/cors");
const { csrfProtection } = require("./middlewares/csrfMiddleware");

// Load env vars
dotenv.config();

const logger = require("./config/logger");

const app = express();

// Trust proxy (required behind reverse proxies like nginx, Cloudflare, etc.)
app.set("trust proxy", 1);

// Attach correlation Id to every request
app.use(requestIdMiddleware);

// General rate limiter for auth router (Redis sliding window)
const authLimiter = slidingWindowLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 60,
  prefix: "rl:auth:general",
});

// Middlewares
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  }),
);

// Strict CORS allow-list shared with Socket.IO (no arbitrary *.vercel.app wildcard)
app.use(
  cors({
    origin: (origin, callback) => {
      if (isOriginAllowed(origin)) {
        return callback(null, true);
      }

      logger.warn(`CORS blocked request from origin: ${origin}`);
      return callback(
        new Error(`CORS policy does not allow access from ${origin}`),
      );
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: [
      "Content-Type",
      "Authorization",
      "X-Requested-With",
      "idempotency-key",
    ],
  }),
);

app.use(
  express.json({
    limit: "10mb",
    verify: (req, res, buf) => {
      req.rawBody = buf;
    },
  }),
);

app.use(cookieParser());

// Defense-in-depth CSRF protection for cookie-authenticated state-changing requests
app.use("/api", csrfProtection);

morgan.token("id", (req) => req.id || "-");

if (process.env.NODE_ENV === "production") {
  app.use(
    morgan(
      ":id :method :url :status :res[content-length] - :response-time ms",
      {
        stream: logger.stream,
      },
    ),
  );
} else {
  app.use(
    morgan(":id :method :url :status :response-time ms", {
      stream: logger.stream,
    }),
  );
}

// Health check endpoint
app.get("/api/health", (req, res) => {
  res.status(200).json({ success: true, message: "Server is running" });
});

app.get("/api/ready", async (req, res) => {
  const mongoReady = mongoose.connection.readyState === 1;
  let redisReady;

  try {
    const pong = await redisClient.ping();
    redisReady = pong === "PONG";
  } catch {
    redisReady = false;
  }

  const isReady = mongoReady && redisReady;

  return res.status(isReady ? 200 : 503).json({
    success: isReady,
    status: isReady ? "ready" : "degraded",
    services: {
      mongodb: mongoReady ? "up" : "down",
      redis: redisReady ? "up" : "down",
    },
    uptimeSeconds: Math.floor(process.uptime()),
  });
});

// routes
const authroutes = require("./routes/authRoutes");
const auditoriumRoutes = require("./routes/auditoriumRoutes");
const bookingRoutes = require("./routes/bookingRoutes");
const paymentRouter = require("./routes/paymentRoutes");
const notificationRouter = require("./routes/notificationRoutes");

// Error handling middlewares
const { notFound, errorHandler } = require("./middlewares/errorMiddleware");

app.use("/api/auth", authLimiter, authroutes);
app.use("/api/auditoriums", auditoriumRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/payments", paymentRouter);
app.use("/api/notifications", notificationRouter);

// 404 handler for undefined routes
app.use(notFound);

// Global error handler
app.use(errorHandler);

module.exports = app;
