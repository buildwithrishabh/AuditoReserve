const Sentry = require("@sentry/node");

function initSentry(serviceName = "api") {
  const dsn = process.env.SENTRY_DSN;
  if (!dsn || process.env.NODE_ENV === "test") {
    return false;
  }

  Sentry.init({
    dsn,
    environment: process.env.NODE_ENV || "development",
    // 
    tracesSampleRate: process.env.NODE_ENV === "production" ? 0.1 : 1.0, 
    initialScope: {
      tags: { service: serviceName },
    },
    // Sentry ko error bhejne se phele sensitive headers remove karta hai 
    beforeSend(event) {
      if (event.request?.headers) {
        delete event.request.headers.authorization;
        delete event.request.headers.cookie;
      }

      return event;
    },
  });

  return true;
}

module.exports = { Sentry, initSentry };
