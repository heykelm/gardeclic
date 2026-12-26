import { createHash, randomUUID } from "node:crypto";

const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_DAYS = 90;

export function utcDay(timestamp = Date.now()) {
  return new Date(timestamp).toISOString().slice(0, 10);
}

export function clampDays(rawDays, fallback = 30) {
  const num = Number(rawDays);
  if (!Number.isFinite(num) || num <= 0) return fallback;
  return Math.min(Math.max(Math.trunc(num), 1), MAX_DAYS);
}

export function sinceUtcDay(days = 30, now = Date.now()) {
  const clamped = clampDays(days, 30);
  return utcDay(now - (clamped - 1) * DAY_MS);
}

/**
 * Daily rotating, salted one-way hash for GDPR-safe unique visitor counts.
 * Never persists raw IPs or full User-Agents.
 */
export function visitorHash({ day, ip, ua, salt }) {
  return createHash("sha256")
    .update(`${day}|${ip || "0.0.0.0"}|${ua || ""}|${salt || "gardeclic-pv"}`)
    .digest("hex")
    .slice(0, 16);
}

export function sanitizePagePath(rawPath) {
  const raw = String(rawPath ?? "").trim();
  if (!raw) return "/";
  const withoutQuery = raw.split("?")[0].split("#")[0];
  const normalized = withoutQuery.startsWith("/") ? withoutQuery : `/${withoutQuery}`;
  return normalized.slice(0, 80) || "/";
}

export function sanitizeLang(rawLang) {
  const lang = String(rawLang ?? "").trim().toLowerCase();
  return lang === "fr" || lang === "en" ? lang : "";
}

export function sanitizeReferrerHost(rawHost) {
  const cleaned = String(rawHost ?? "")
    .trim()
    .toLowerCase()
    .replace(/^www\./, "");
  if (!cleaned || cleaned.length > 100) return "";
  return /^[a-z0-9.-]+$/.test(cleaned) ? cleaned : "";
}

export function sanitizePageViewInput(payload, { ip, ua, salt, now = Date.now() }) {
  const day = utcDay(now);
  return {
    id: randomUUID(),
    day,
    at: Math.trunc(now),
    path: sanitizePagePath(payload?.path),
    lang: sanitizeLang(payload?.lang),
    referrerHost: sanitizeReferrerHost(payload?.referrerHost),
    visitorHash: visitorHash({ day, ip, ua, salt }),
  };
}

export function summarizePageViews(rows, days = 30) {
  const clampedDays = clampDays(days, 30);
  const allVisitors = new Set();
  const byDayMap = new Map();
  const byPath = {};
  const byLang = {};
  const byReferrer = {};

  for (const row of Array.isArray(rows) ? rows : []) {
    const day = String(row.day ?? "");
    const hash = String(row.visitorHash ?? row.visitor_hash ?? "");
    const pagePath = String(row.path ?? "/");
    const lang = String(row.lang ?? "") || "unknown";
    const ref = String(row.referrerHost ?? row.referrer_host ?? "") || "direct";

    if (hash) allVisitors.add(hash);
    if (day) {
      let bucket = byDayMap.get(day);
      if (!bucket) {
        bucket = { views: 0, visitors: new Set() };
        byDayMap.set(day, bucket);
      }
      bucket.views += 1;
      if (hash) bucket.visitors.add(hash);
    }
    byPath[pagePath] = (byPath[pagePath] ?? 0) + 1;
    byLang[lang] = (byLang[lang] ?? 0) + 1;
    byReferrer[ref] = (byReferrer[ref] ?? 0) + 1;
  }

  const byDay = {};
  for (const day of [...byDayMap.keys()].sort()) {
    const bucket = byDayMap.get(day);
    byDay[day] = { views: bucket.views, uniqueVisitors: bucket.visitors.size };
  }

  return {
    days: clampedDays,
    totalViews: Array.isArray(rows) ? rows.length : 0,
    uniqueVisitors: allVisitors.size,
    byDay,
    byPath,
    byLang,
    byReferrer,
  };
}
