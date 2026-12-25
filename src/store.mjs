import * as file from "./store-file.mjs";
import * as kv from "./store-kv.mjs";

export function kvConfigured() {
  return Boolean(
    (process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL) &&
      (process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN),
  );
}

export function storeName() {
  if (kvConfigured()) return "kv";
  if (process.env.VERCEL) return "file-ephemeral";
  return "file";
}

function backend() {
  return kvConfigured() ? kv : file;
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
