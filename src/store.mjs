import * as file from "./store-file.mjs";
import * as kv from "./store-kv.mjs";
import * as supabase from "./store-supabase.mjs";

export function kvConfigured() {
  return Boolean(
    (process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL) &&
      (process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN),
  );
}

export function supabaseConfigured() {
  return supabase.supabaseConfigured();
}

export function storeName() {
  if (kvConfigured()) return "kv";
  if (supabaseConfigured()) return "supabase";
  if (process.env.VERCEL) return "file-ephemeral";
  return "file";
}

function backend() {
  if (kvConfigured()) return kv;
  if (supabaseConfigured()) return supabase;
  return file;
}

export async function ensureData() {
  return backend().ensureData();
}
export async function loadSites() {
  return backend().loadSites();
}
export async function saveSites(sites) {
  return backend().saveSites(sites);
}
export async function upsertSite(entry) {
  return backend().upsertSite(entry);
}
export async function appendHit(hit, siteId = hit?.site) {
  return backend().appendHit(hit, siteId);
}
export async function loadHits(siteId = "default") {
  return backend().loadHits(siteId);
}
export async function loadHitsForEvaluation(hit, siteId = hit?.site, windowMs = 24 * 60 * 60 * 1000) {
  const active = backend();
  if (typeof active.loadHitsForEvaluation === "function") {
    return active.loadHitsForEvaluation(hit, siteId, windowMs);
  }
  return active.loadHits(siteId);
}
export async function loadBlocks(siteId = "default") {
  return backend().loadBlocks(siteId);
}
export async function saveBlocks(blocks, siteId = "default") {
  return backend().saveBlocks(blocks, siteId);
}
export async function upsertBlock(entry, siteId = entry?.sites?.[0]) {
  return backend().upsertBlock(entry, siteId);
}
export async function loadExtraCidrs() {
  const fromStore = await backend().loadExtraCidrs();
  const fromEnv = (process.env.GARDECLIC_EXTRA_CIDRS ?? "")
    .split(/[,\s]+/)
    .map((line) => line.trim())
    .filter(Boolean);
  return [...fromStore, ...fromEnv];
}
export async function pruneHits(maxAgeMs, siteId = "default") {
  return backend().pruneHits(maxAgeMs, siteId);
}
export async function appendPageView(pageView) {
  return backend().appendPageView(pageView);
}
export async function loadPageViews(days = 30) {
  return backend().loadPageViews(days);
}
