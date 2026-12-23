const { isOriginAllowed } = require("../config/cors");
const logger = require("../config/logger");

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/**
 * Defense-in-depth CSRF protection for cookie-authenticated state-changing requests.
 *
 * Strategy (compatible with cross-origin SameSite=None httpOnly cookies):
 * 1. Safe methods (GET, HEAD, OPTIONS) are skipped.
 * 2. Requests that carry NO auth cookies (e.g. unauthenticated login/register,
 *    server-to-server Razorpay webhooks, pure Bearer-header API clients) are skipped.
 * 3. When an auth cookie (accessToken or refreshToken) is present on a mutating request:
 *    - If Origin is present, it must strictly match our CORS allow-list.
 *    - Else if Referer is present, its origin must strictly match our CORS allow-list.
 *    - Must include a custom request header (`X-Requested-With` or `Authorization`)
 *      which browsers refuse to attach cross-origin without an allowed CORS preflight.
 */
function csrfProtection(req, res, next) {
  if (SAFE_METHODS.has(req.method)) {
    return next();
  }

  const hasAuthCookie = Boolean(req.cookies?.accessToken || req.cookies?.refreshToken);
  if (!hasAuthCookie) {
    return next();
  }

  const origin = req.get("Origin");
  const referer = req.get("Referer");

  if (origin) {
    if (!isOriginAllowed(origin)) {
      logger.warn(`[CSRF] Blocked mutating request from untrusted Origin: ${origin} (${req.method} ${req.originalUrl})`);
      return res.status(403).json({
        success: false,
        message: "Request blocked by CSRF protection (untrusted origin).",
      });
    }
  } else if (referer) {
    let refererOrigin = null;
    try {
      refererOrigin = new URL(referer).origin;
    } catch {
      refererOrigin = null;
    }
    if (!refererOrigin || !isOriginAllowed(refererOrigin)) {
      logger.warn(`[CSRF] Blocked mutating request from untrusted Referer: ${referer} (${req.method} ${req.originalUrl})`);
      return res.status(403).json({
        success: false,
        message: "Request blocked by CSRF protection (untrusted referer).",
      });
    }
  }

  const hasCustomHeader = Boolean(
    req.get("X-Requested-With") || req.get("Authorization")
  );

  if (!hasCustomHeader) {
    logger.warn(`[CSRF] Blocked cookie-authenticated request missing X-Requested-With header (${req.method} ${req.originalUrl})`);
    return res.status(403).json({
      success: false,
      message: "Request blocked by CSRF protection (missing required header).",
    });
  }

  return next();
}

module.exports = {
  csrfProtection,
};
