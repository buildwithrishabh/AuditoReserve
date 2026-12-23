/**
 * Shared strict CORS origin allow-list helper for Express and Socket.IO.
 *
 * Only permits exact origins from FRONTEND_URL (comma-separated) plus
 * local development defaults.
 */

const DEFAULT_ALLOWED_ORIGINS = [
  "http://localhost:5173",
  "http://localhost:3000",
];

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
  return allowedOrigins.includes(normalized);
}

module.exports = {
  getAllowedOrigins,
  isOriginAllowed,
  normalizeOrigin,
  DEFAULT_ALLOWED_ORIGINS,
};
