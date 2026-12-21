let queueconnection;

if (process.env.REDIS_URL) {
  const parsedUrl = new URL(process.env.REDIS_URL);
  queueconnection = {
    host: parsedUrl.hostname,
    port: parseInt(parsedUrl.port || "6379", 10),
    username: parsedUrl.username ? decodeURIComponent(parsedUrl.username) : undefined,
    password: parsedUrl.password ? decodeURIComponent(parsedUrl.password) : undefined,
    ...(parsedUrl.protocol === "rediss:" ? { tls: {} } : {}),
    maxRetriesPerRequest: null, // Critical for BullMQ compatibility
  };
} else {
  queueconnection = {
    host: process.env.REDIS_HOST || "127.0.0.1",
    port: parseInt(process.env.REDIS_PORT || "6379", 10),
    password: process.env.REDIS_PASSWORD || undefined,
    maxRetriesPerRequest: null, // Critical for BullMQ compatibility
  };
}

module.exports = queueconnection;
