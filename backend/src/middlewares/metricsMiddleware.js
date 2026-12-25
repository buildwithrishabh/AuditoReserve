const { httpRequestDuration } = require("../config/metrics");

function metricsMiddleware(req, res, next) {
  if (req.path === "/metrics") return next();

  const end = httpRequestDuration.startTimer();

  res.on("finish", () => {
    const route = req.route?.path
      ? `${req.baseUrl || ""}${req.route.path}`
      : req.path;

    end({
      method: req.method,
      route,
      status_code: String(res.statusCode),
    });
  });

  next();
}

module.exports = { metricsMiddleware };
