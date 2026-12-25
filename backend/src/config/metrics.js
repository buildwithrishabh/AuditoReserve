const client = require("prom-client");

const register = new client.Registry();
client.collectDefaultMetrics({ register, prefix: "auditoreserve_" });

// 1. HTTP latency histogram (route template label - never raw url with IDs)
const httpRequestDuration = new client.Histogram({
  name: "http_request_duration_seconds",
  help: "Duration of HTTP requests in seconds",
  labelNames: ["method", "route", "status_code"],
  buckets: [0.05, 0.1, 0.25, 0.5, 1, 2.5, 5],
  registers: [register],
});

// 2. Domain counters
const bookingsTotal = new client.Counter({
  name: "bookings_total",
  help: "Total booking lifecycle events",
  labelNames: ["action"], // created | approved | confirmed | cancelled | expired
  registers: [register],
});

const paymentsTotal = new client.Counter({
  name: "payments_total",
  help: "Total payment events",
  labelNames: ["status"], // order_created | verified | failed | expired
  registers: [register],
});

// 3. Redis cache & lock counters
const cacheRequestsTotal = new client.Counter({
  name: "cache_requests_total",
  help: "Redis cache hit/miss counter",
  labelNames: ["key_prefix", "result"], // hit | miss
  registers: [register],
});

const redisLockFailuresTotal = new client.Counter({
  name: "redis_lock_failures_total",
  help: "Failed Redis distributed lock acquisitions",
  labelNames: ["lock_prefix"],
  registers: [register],
});

// 4. Live Socket.IO clients
const socketConnectedClients = new client.Gauge({
  name: "socketio_connected_clients",
  help: "Number of active Socket.IO connections",
  registers: [register],
});

module.exports = {
  register,
  httpRequestDuration,
  bookingsTotal,
  paymentsTotal,
  cacheRequestsTotal,
  redisLockFailuresTotal,
  socketConnectedClients,
};
