import { mkdir, readFile, writeFile, appendFile } from "node:fs/promises";
import path from "node:path";
import { dataDir, packageRoot } from "./paths.mjs";
import { sinceUtcDay } from "./page-views.mjs";
import { normalizeSiteId } from "./site-id.mjs";

function requireSiteId(siteId) {
  const normalized = normalizeSiteId(siteId);
  if (!normalized) throw new Error("invalid_site");
  return normalized;
}
function siteDir(siteId) {
  return path.join(dataDir(), "sites", requireSiteId(siteId));
}
function hitsPath(siteId) {
  return path.join(siteDir(siteId), "hits.jsonl");
}
function blocksPath(siteId) {
  return path.join(siteDir(siteId), "blocks.json");
}
function sitesPath() {
  return path.join(dataDir(), "sites.json");
}
function pageViewsPath() {
  return path.join(dataDir(), "page-views.jsonl");
}

async function ensureSiteData(siteId) {
  await mkdir(siteDir(siteId), { recursive: true });
}

export async function ensureData() {
  await mkdir(dataDir(), { recursive: true });
  try {
    await readFile(sitesPath(), "utf8");
  } catch {
    let initial = '{\n  "sites": []\n}\n';
    try {
      initial = await readFile(path.join(packageRoot(), "sites.example.json"), "utf8");
    } catch {
      // Serverless bundles may omit sites.example.json
    }
    await writeFile(sitesPath(), initial);
  }
  await ensureSiteData("default");
}

export async function loadSites() {
  const raw = JSON.parse(await readFile(sitesPath(), "utf8"));
  return Array.isArray(raw.sites) ? raw.sites : [];
}

export async function saveSites(sites) {
  await writeFile(sitesPath(), `${JSON.stringify({ sites }, null, 2)}\n`);
}

export async function upsertSite(entry) {
  await ensureData();
  const id = String(entry.id ?? "").trim();
  if (!id) throw new Error("site id required");
  const sites = await loadSites();
  const campaignIds = Array.isArray(entry.campaignIds)
    ? entry.campaignIds.map(String).filter(Boolean)
    : [];
  const next = {
    id,
    host: String(entry.host ?? "").trim(),
    customerId: String(entry.customerId ?? "").replace(/-/g, ""),
    campaignIds,
  };
  const index = sites.findIndex((row) => row.id === id);
  if (index >= 0) {
    const prev = sites[index];
    sites[index] = {
      ...prev,
      ...next,
      host: next.host || prev.host,
      customerId: next.customerId || prev.customerId,
      campaignIds: campaignIds.length ? campaignIds : prev.campaignIds || [],
    };
  } else {
    sites.push(next);
  }
  await saveSites(sites);
  return sites.find((row) => row.id === id);
}

export async function appendHit(hit, siteId = hit?.site) {
  const id = requireSiteId(siteId);
  await ensureSiteData(id);
  await appendFile(hitsPath(id), `${JSON.stringify(hit)}\n`);
}

export async function loadHits(siteId = "default") {
  const id = requireSiteId(siteId);
  let raw = "";
  try {
    raw = await readFile(hitsPath(id), "utf8");
  } catch {
    return [];
  }
  if (!raw.trim()) return [];
  return raw
    .trim()
    .split("\n")
    .map((line) => {
      try {
        return JSON.parse(line);
      } catch {
        return null;
      }
    })
    .filter(Boolean);
}

export async function loadBlocks(siteId = "default") {
  const id = requireSiteId(siteId);
  try {
    return JSON.parse(await readFile(blocksPath(id), "utf8"));
  } catch {
    return [];
  }
}

export async function saveBlocks(blocks, siteId = "default") {
  const id = requireSiteId(siteId);
  await ensureSiteData(id);
  await writeFile(blocksPath(id), `${JSON.stringify(blocks, null, 2)}\n`);
}

export async function upsertBlock(entry, siteId = entry?.sites?.[0]) {
  const id = requireSiteId(siteId);
  const blocks = await loadBlocks(id);
  const existing = blocks.find(
    (row) => row.ip === entry.ip && row.customerId === entry.customerId,
  );
  if (existing) {
    const before = new Set(existing.reasons ?? []);
    existing.reasons = [...new Set([...(existing.reasons ?? []), ...(entry.reasons ?? [])])];
    existing.sites = [...new Set([...(existing.sites ?? []), ...(entry.sites ?? [])])];
    existing.updatedAt = entry.updatedAt;
    existing.synced = Boolean(entry.synced) || Boolean(existing.synced);
    await saveBlocks(blocks, id);
    return {
      block: existing,
      isNew: false,
      addedReasons: existing.reasons.filter((reason) => !before.has(reason)),
    };
  }
  blocks.push(entry);
  await saveBlocks(blocks, id);
  return {
    block: entry,
    isNew: true,
    addedReasons: entry.reasons ?? [],
  };
}

export async function loadExtraCidrs() {
  try {
    const raw = await readFile(path.join(dataDir(), "hosting.cidrs"), "utf8");
    return raw
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => line && !line.startsWith("#"));
  } catch {
    return [];
  }
}

export async function pruneHits(maxAgeMs, siteId = "default") {
  const id = requireSiteId(siteId);
  const hits = await loadHits(id);
  const cutoff = Date.now() - maxAgeMs;
  const kept = hits.filter((row) => Number(row.at) >= cutoff);
  if (kept.length === hits.length) return hits.length;
  await ensureSiteData(id);
  await writeFile(
    hitsPath(id),
    kept.map((row) => JSON.stringify(row)).join("\n") + (kept.length ? "\n" : ""),
  );
  return kept.length;
}

export async function appendPageView(pageView) {
  await mkdir(dataDir(), { recursive: true });
  await appendFile(pageViewsPath(), `${JSON.stringify(pageView)}\n`);
}

export async function loadPageViews(days = 30) {
  let raw = "";
  try {
    raw = await readFile(pageViewsPath(), "utf8");
  } catch {
    return [];
  }
  if (!raw.trim()) return [];
  const since = sinceUtcDay(days);
  return raw
    .trim()
    .split("\n")
    .map((line) => {
      try {
        return JSON.parse(line);
      } catch {
        return null;
      }
    })
    .filter((row) => row && String(row.day ?? "") >= since);
}
