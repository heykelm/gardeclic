/**
 * Low-egress Supabase REST backend for GardeClic (zero dependencies).
 * Supports both new sb_secret_ keys and legacy service_role JWTs.
 *
 * Egress controls:
 * - Writes use Prefer: return=minimal (0-byte response body).
 * - Evaluation queries filter by site_id + (ip | gclid) + window, capped at 50 rows.
 * - Sites are cached in memory for 5 minutes per warm instance.
 * - Pruning runs at most once per hour per warm instance instead of on every hit.
 */
import { clampDays, sinceUtcDay } from "./page-views.mjs";
import { normalizeSiteId } from "./site-id.mjs";

const HITS_TABLE = "gardeclic_hits";
const BLOCKS_TABLE = "gardeclic_blocks";
const SITES_TABLE = "gardeclic_sites";
const PAGE_VIEWS_TABLE = "gardeclic_page_views";
const SITES_CACHE_TTL_MS = 5 * 60 * 1000;
const PRUNE_INTERVAL_MS = 60 * 60 * 1000;
const DASHBOARD_HITS_LIMIT = 200;
const EVAL_HITS_LIMIT = 50;

let sitesCache = { value: null, expiresAt: 0 };
let lastPruneAt = new Map();

export function supabaseConfigured() {
  return Boolean(
    String(process.env.SUPABASE_URL || "").trim() &&
      String(process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim(),
  );
}

function config() {
  const url = String(process.env.SUPABASE_URL || "").trim().replace(/\/+$/, "");
  const key = String(process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
  if (!url || !key) throw new Error("supabase_not_configured");
  return { url, key };
}

function headers(extra = {}) {
  const { key } = config();
  const h = { apikey: key, ...extra };
  // New sb_secret_ keys must NOT be sent as Bearer JWTs.
  if (!key.startsWith("sb_secret_") && !key.startsWith("sb_publishable_")) {
    h.Authorization = `Bearer ${key}`;
  }
  return h;
}

function requireSiteId(siteId) {
  const normalized = normalizeSiteId(siteId);
  if (!normalized) throw new Error("invalid_site");
  return normalized;
}

async function request(pathAndQuery, { method = "GET", body, prefer } = {}) {
  const { url } = config();
  const reqHeaders = headers({
    ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
    ...(prefer ? { Prefer: prefer } : {}),
  });
  const res = await fetch(`${url}/rest/v1/${pathAndQuery}`, {
    method,
    headers: reqHeaders,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(`supabase_http_${res.status}${detail ? `:${detail.slice(0, 120)}` : ""}`);
  }
  if (res.status === 204 || prefer?.includes("return=minimal")) return null;
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

function rowToHit(row) {
  return {
    id: row.id,
    at: Number(row.at),
    ip: row.ip,
    site: row.site_id,
    host: row.host || "",
    gclid: row.gclid || "",
    href: row.href || "",
    referrer: row.referrer || "",
    ua: row.ua || "",
  };
}

function rowToBlock(row) {
  return {
    ip: row.ip,
    customerId: row.customer_id || "",
    campaignIds: Array.isArray(row.campaign_ids) ? row.campaign_ids : [],
    reasons: Array.isArray(row.reasons) ? row.reasons : [],
    sites: Array.isArray(row.sites) ? row.sites : [],
    updatedAt: row.updated_at,
    synced: Boolean(row.synced),
  };
}

function rowToSite(row) {
  return {
    id: row.id,
    host: row.host || "",
    customerId: row.customer_id || "",
    campaignIds: Array.isArray(row.campaign_ids) ? row.campaign_ids : [],
  };
}

export function resetSupabaseCaches() {
  sitesCache = { value: null, expiresAt: 0 };
  lastPruneAt = new Map();
}

export async function ensureData() {
  // Tables are created once via supabase/schema.sql; nothing to do per request.
}

export async function loadSites() {
  if (sitesCache.value && Date.now() < sitesCache.expiresAt) {
    return sitesCache.value;
  }
  const rows = await request(
    `${SITES_TABLE}?select=id,host,customer_id,campaign_ids&limit=200`,
  );
  const sites = Array.isArray(rows) ? rows.map(rowToSite) : [];
  sitesCache = { value: sites, expiresAt: Date.now() + SITES_CACHE_TTL_MS };
  return sites;
}

export async function saveSites(sites) {
  const rows = (Array.isArray(sites) ? sites : []).map((s) => ({
    id: String(s.id ?? "").trim(),
    host: String(s.host ?? "").trim(),
    customer_id: String(s.customerId ?? "").replace(/-/g, ""),
    campaign_ids: Array.isArray(s.campaignIds) ? s.campaignIds.map(String).filter(Boolean) : [],
  }));
  if (rows.length) {
    await request(`${SITES_TABLE}?on_conflict=id`, {
      method: "POST",
      body: rows,
      prefer: "resolution=merge-duplicates,return=minimal",
    });
  }
  sitesCache = { value: null, expiresAt: 0 };
}

export async function upsertSite(entry) {
  const id = String(entry.id ?? "").trim();
  if (!id) throw new Error("site id required");
  const existing = (await loadSites()).find((row) => row.id === id);
  const campaignIds = Array.isArray(entry.campaignIds)
    ? entry.campaignIds.map(String).filter(Boolean)
    : [];
  const next = {
    id,
    host: String(entry.host ?? "").trim() || existing?.host || "",
    customerId: String(entry.customerId ?? "").replace(/-/g, "") || existing?.customerId || "",
    campaignIds: campaignIds.length ? campaignIds : existing?.campaignIds || [],
  };
  await request(`${SITES_TABLE}?on_conflict=id`, {
    method: "POST",
    body: [
      {
        id: next.id,
        host: next.host,
        customer_id: next.customerId,
        campaign_ids: next.campaignIds,
      },
    ],
    prefer: "resolution=merge-duplicates,return=minimal",
  });
  sitesCache = { value: null, expiresAt: 0 };
  return next;
}

export async function appendHit(hit, siteId = hit?.site) {
  const id = requireSiteId(siteId);
  await request(HITS_TABLE, {
    method: "POST",
    body: [
      {
        id: hit.id,
        site_id: id,
        at: Math.trunc(Number(hit.at) || Date.now()),
        ip: String(hit.ip ?? ""),
        host: String(hit.host ?? ""),
        gclid: String(hit.gclid ?? ""),
        href: String(hit.href ?? ""),
        referrer: String(hit.referrer ?? ""),
        ua: String(hit.ua ?? ""),
      },
    ],
    prefer: "return=minimal",
  });
}

export async function loadHits(siteId = "default", limit = DASHBOARD_HITS_LIMIT) {
  const id = requireSiteId(siteId);
  const safeLimit = Math.max(1, Math.min(Number(limit) || DASHBOARD_HITS_LIMIT, 500));
  const rows = await request(
    `${HITS_TABLE}?site_id=eq.${encodeURIComponent(id)}&select=id,site_id,at,ip,host,gclid,href,referrer,ua&order=at.desc&limit=${safeLimit}`,
  );
  return Array.isArray(rows) ? rows.reverse().map(rowToHit) : [];
}

/**
 * Low-egress targeted lookup for rule evaluation on a single incoming hit.
 * Fetches only rows matching site_id AND (same IP in window OR same gclid).
 */
export async function loadHitsForEvaluation(hit, siteId = hit?.site, windowMs = 24 * 60 * 60 * 1000) {
  const id = requireSiteId(siteId);
  const since = Math.trunc((Number(hit.at) || Date.now()) - windowMs);
  const ip = encodeURIComponent(String(hit.ip ?? ""));
  const gclid = String(hit.gclid ?? "").trim();
  const filter = gclid
    ? `or=(and(ip.eq.${ip},at.gte.${since}),gclid.eq.${encodeURIComponent(gclid)})`
    : `ip=eq.${ip}&at=gte.${since}`;
  const rows = await request(
    `${HITS_TABLE}?site_id=eq.${encodeURIComponent(id)}&${filter}&select=id,site_id,at,ip,gclid,ua&order=at.desc&limit=${EVAL_HITS_LIMIT}`,
  );
  return Array.isArray(rows) ? rows.map(rowToHit) : [];
}

export async function loadBlocks(siteId = "default") {
  const id = requireSiteId(siteId);
  const rows = await request(
    `${BLOCKS_TABLE}?site_id=eq.${encodeURIComponent(id)}&select=ip,customer_id,campaign_ids,reasons,sites,updated_at,synced&order=updated_at.desc&limit=500`,
  );
  return Array.isArray(rows) ? rows.map(rowToBlock) : [];
}

export async function saveBlocks(blocks, siteId = "default") {
  const id = requireSiteId(siteId);
  const rows = (Array.isArray(blocks) ? blocks : []).map((b) => ({
    site_id: id,
    ip: String(b.ip ?? ""),
    customer_id: String(b.customerId ?? ""),
    campaign_ids: Array.isArray(b.campaignIds) ? b.campaignIds : [],
    reasons: Array.isArray(b.reasons) ? b.reasons : [],
    sites: Array.isArray(b.sites) ? b.sites : [id],
    updated_at: b.updatedAt || new Date().toISOString(),
    synced: Boolean(b.synced),
  }));
  if (rows.length) {
    await request(`${BLOCKS_TABLE}?on_conflict=site_id,ip,customer_id`, {
      method: "POST",
      body: rows,
      prefer: "resolution=merge-duplicates,return=minimal",
    });
  }
}

export async function upsertBlock(entry, siteId = entry?.sites?.[0]) {
  const id = requireSiteId(siteId);
  const ip = String(entry.ip ?? "");
  const customerId = String(entry.customerId ?? "");
  const existingRows = await request(
    `${BLOCKS_TABLE}?site_id=eq.${encodeURIComponent(id)}&ip=eq.${encodeURIComponent(ip)}&customer_id=eq.${encodeURIComponent(customerId)}&select=ip,customer_id,campaign_ids,reasons,sites,updated_at,synced&limit=1`,
  );
  const existing = Array.isArray(existingRows) && existingRows[0] ? rowToBlock(existingRows[0]) : null;
  if (existing) {
    const before = new Set(existing.reasons ?? []);
    const merged = {
      ...existing,
      reasons: [...new Set([...(existing.reasons ?? []), ...(entry.reasons ?? [])])],
      sites: [...new Set([...(existing.sites ?? []), ...(entry.sites ?? [])])],
      updatedAt: entry.updatedAt || new Date().toISOString(),
      synced: Boolean(entry.synced) || Boolean(existing.synced),
    };
    await saveBlocks([merged], id);
    return {
      block: merged,
      isNew: false,
      addedReasons: merged.reasons.filter((reason) => !before.has(reason)),
    };
  }
  await saveBlocks([entry], id);
  return {
    block: entry,
    isNew: true,
    addedReasons: entry.reasons ?? [],
  };
}

export async function loadExtraCidrs() {
  return [];
}

export async function pruneHits(maxAgeMs, siteId = "default") {
  const id = requireSiteId(siteId);
  const now = Date.now();
  const prev = lastPruneAt.get(id) ?? 0;
  if (now - prev < PRUNE_INTERVAL_MS) return 0;
  lastPruneAt.set(id, now);
  const cutoff = Math.trunc(now - maxAgeMs);
  await request(`${HITS_TABLE}?site_id=eq.${encodeURIComponent(id)}&at=lt.${cutoff}`, {
    method: "DELETE",
    prefer: "return=minimal",
  });
  return 0;
}

export async function appendPageView(pageView) {
  await request(PAGE_VIEWS_TABLE, {
    method: "POST",
    body: [
      {
        id: pageView.id,
        day: String(pageView.day ?? ""),
        at: Math.trunc(Number(pageView.at) || Date.now()),
        path: String(pageView.path ?? "/"),
        lang: String(pageView.lang ?? ""),
        referrer_host: String(pageView.referrerHost ?? ""),
        visitor_hash: String(pageView.visitorHash ?? ""),
      },
    ],
    prefer: "return=minimal",
  });
}

export async function loadPageViews(days = 30) {
  const since = sinceUtcDay(clampDays(days, 30));
  const rows = await request(
    `${PAGE_VIEWS_TABLE}?day=gte.${encodeURIComponent(since)}&select=day,path,lang,referrer_host,visitor_hash&order=at.desc&limit=5000`,
  );
  return Array.isArray(rows)
    ? rows.map((row) => ({
        day: row.day,
        path: row.path || "/",
        lang: row.lang || "",
        referrerHost: row.referrer_host || "",
        visitorHash: row.visitor_hash || "",
      }))
    : [];
}
