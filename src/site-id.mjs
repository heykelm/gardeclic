export const DEFAULT_SITE_ID = "default";
export const SITE_ID_PATTERN = /^[a-z0-9_-]{2,40}$/;

/**
 * Normalizes and validates a site identifier.
 * Empty/missing values resolve to "default"; invalid non-empty values return null.
 */
export function normalizeSiteId(value) {
  if (value === undefined || value === null) return DEFAULT_SITE_ID;
  const trimmed = String(value).trim();
  if (!trimmed) return DEFAULT_SITE_ID;
  return SITE_ID_PATTERN.test(trimmed) ? trimmed : null;
}

export function isValidSiteId(value) {
  return typeof value === "string" && SITE_ID_PATTERN.test(value);
}
