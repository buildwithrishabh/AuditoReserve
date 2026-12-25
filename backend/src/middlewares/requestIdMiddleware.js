const crypto = require("crypto");

function requestIdMiddleware(req, res, next) {
  const incomingId = req.get("x-request-id");
  const requestId =
    incomingId && incomingId.length <= 128 ? incomingId : crypto.randomUUID();

  req.id = requestId;
  res.setHeader("X-Request-Id", requestId);
  next();
}

module.exports = { requestIdMiddleware };
