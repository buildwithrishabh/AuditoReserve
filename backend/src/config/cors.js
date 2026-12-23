/**
 * Shared strict CORS origin allow-list helper for Express and Socket.IO.
 *
 * Security notes:
 * - Never allows blanket `*.vercel.app` origins with credentials.
 * - Only permits exact origins from FRONTEND_URL (comma-separated) plus
 *   explicitly configured local/production defaults.
 * - Preview deployments on Vercel are disabled by default and only permitted
 *   when ALLOW_VERCEL_PREVIEWS="true" AND the hostname matches the project slug.
 */

const DEFAULT_ALLOWED_ORIGINS = [
  "http://localhost:5173",
  "http://localhost:3000",
  "https://audito-reserve.vercel.app",
];

// Matches only this project's Vercel preview deployments when explicitly opted in.
const VERCEL_PREVIEW_SLUG_REGEX = /^audito-reserve-[a-z0-9-]+(?:-[a-z0-9-]+)*\.vercel\.app$/i;

function normalizeOrigin(raw) {
  if (!raw || typeof raw !== "string") return null;
  const trimmed = raw.trim().replace(/\/+$/, "");
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
    return parsed.origin;
  } catch {
    return null;
  }
}

function getAllowedOrigins() {
  const configured = (process.env.FRONTEND_URL || "")
    .split(",")
    .map(normalizeOrigin)
    .filter(Boolean);

  return Array.from(new Set([...DEFAULT_ALLOWED_ORIGINS, ...configured]));
}

function isOriginAllowed(origin) {
  // Requests without an Origin header (curl, server-to-server, webhooks, mobile apps)
  if (!origin) return true;

  const normalized = normalizeOrigin(origin);
  if (!normalized) return false;

  const allowedOrigins = getAllowedOrigins();
  if (allowedOrigins.includes(normalized)) {
    return true;
  }

  // Opt-in strict preview deployment support scoped strictly to project slug
  if (process.env.ALLOW_VERCEL_PREVIEWS === "true") {
    try {
      const { protocol, hostname } = new URL(normalized);
      if (protocol === "https:" && VERCEL_PREVIEW_SLUG_REGEX.test(hostname)) {
        return true;
      }
    } catch {
      return false;
    }
  }

  return false;
}

module.exports = {
  getAllowedOrigins,
  isOriginAllowed,
  normalizeOrigin,
  DEFAULT_ALLOWED_ORIGINS,
  VERCEL_PREVIEW_SLUG_REGEX,
};
