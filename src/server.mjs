import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import {
  adsConfigured,
  excludeIpOnCampaigns,
  isSyncOk,
} from "./ads.mjs";
import { enabledRuleNames, ruleOptions } from "./config.mjs";
import { loadEnv } from "./env.mjs";
import { brandLogoSvg, installPage, resolveInstallLang, SHARED_STYLE } from "./install-page.mjs";
import { notifyAdmin } from "./notify.mjs";
import { sanitizePageViewInput, summarizePageViews } from "./page-views.mjs";
import { packageRoot } from "./paths.mjs";
import { evaluateHit } from "./rules.mjs";
import { normalizeSiteId } from "./site-id.mjs";
import {
  appendHit,
  appendPageView,
  ensureData,
  loadBlocks,
  loadHits,
  loadHitsForEvaluation,
  loadPageViews,
  loadSites,
  pruneHits,
  storeName,
  upsertBlock,
  upsertSite,
} from "./store.mjs";
import { syncPendingBlocks } from "./sync.mjs";

loadEnv();

const PORT = Number(process.env.PORT ?? 8787);
const RETENTION_DAYS = Number(process.env.GARDECLIC_RETENTION_DAYS ?? 30);

function json(res, status, body) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*",
  });
  res.end(JSON.stringify(body));
}

function html(res, status, body) {
  res.writeHead(status, { "Content-Type": "text/html; charset=utf-8" });
  res.end(body);
}

function text(res, status, body, type = "text/plain; charset=utf-8") {
  res.writeHead(status, { "Content-Type": type, "Access-Control-Allow-Origin": "*" });
  res.end(body);
}

function escapeXml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function resolvedPublicOrigin(origin) {
  return (process.env.GARDECLIC_PUBLIC_ORIGIN || origin).replace(/\/$/, "");
}

function clientIp(req) {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.trim()) {
    return forwarded.split(",")[0].trim();
  }
  return req.socket.remoteAddress?.replace("::ffff:", "") ?? "0.0.0.0";
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", (chunk) => chunks.push(chunk));
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

function authorized(req, url) {
  const key = process.env.GARDECLIC_DASHBOARD_KEY;
  if (!key) return true;
  const header = req.headers.authorization;
  if (header === `Bearer ${key}`) return true;
  return url.searchParams.get("key") === key;
}

function snippet(origin, siteFromQuery) {
  return `/*! GardeClic — first-party paid-click beacon. No fingerprinting. */
(function () {
  var script = document.currentScript || document.querySelector('script[src*="/s.js"]');
  var site = ${JSON.stringify(siteFromQuery || "")} || (script && script.getAttribute("data-site")) || "default";
  var base = (script && script.src) ? script.src.replace(/\\/s\\.js(\\?.*)?$/, "") : ${JSON.stringify(origin)};
  var params = new URLSearchParams(location.search);
  var gclid = params.get("gclid") || params.get("gbraid") || params.get("wbraid") || "";
  if (!gclid) return;
  var payload = JSON.stringify({
    site: site,
    gclid: gclid,
    href: location.href,
    referrer: document.referrer || ""
  });
  if (navigator.sendBeacon) {
    navigator.sendBeacon(base + "/collect", payload);
  } else {
    fetch(base + "/collect", {
      method: "POST",
      body: payload,
      headers: { "Content-Type": "application/json" },
      keepalive: true
    });
  }
})();
`;
}

function dashboardPage(origin, keyQuery) {
  return `<!doctype html>
<html lang="fr">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="color-scheme" content="light dark" />
  <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
  <link rel="apple-touch-icon" href="/apple-touch-icon.svg" />
  <title>GardeClic — Administration</title>
  <style>${SHARED_STYLE}
    .wrap { max-width: 960px; margin: 0 auto; padding: 1.75rem 1.25rem 3.5rem; }
    .topbar { display: flex; align-items: center; justify-content: space-between; margin-bottom: 1.5rem; gap: 1rem; flex-wrap: wrap; }
    .actions { display: flex; gap: 0.75rem; flex-wrap: wrap; align-items: center; font-size: 0.88rem; }
    .actions a { color: var(--muted); text-decoration: none; font-weight: 500; }
    .actions a:hover { color: var(--fg); }
    h1 { font-size: 1.5rem; font-weight: 700; letter-spacing: -0.025em; margin: 0 0 0.3rem; }
    h2 { font-size: 1.02rem; font-weight: 700; margin: 0 0 0.75rem; }
    table { border-collapse: collapse; width: 100%; }
    th, td { border-bottom: 1px solid var(--border); text-align: left; padding: 0.5rem 0.6rem; font-size: 0.88rem; }
    th { color: var(--subtle); font-weight: 600; font-size: 0.78rem; text-transform: uppercase; letter-spacing: 0.04em; }
    tr:last-child td { border-bottom: 0; }
  </style>
</head>
<body>
  <main class="wrap">
    <header class="topbar">
      <a class="brand-link" href="/admin${keyQuery}">${brandLogoSvg()}</a>
      <nav class="actions">
        <a href="/export.csv${keyQuery}">Export CSV</a>
        <a href="/api/sync${keyQuery}" id="sync">Sync Ads</a>
        <a href="/install">Guide client</a>
      </nav>
    </header>
    <section class="card">
      <h1>Administration</h1>
      <p class="muted" style="margin:0 0 0.75rem;">Clics payants, plusieurs sites, règles nommées.</p>
      <p style="margin:0 0 0.45rem;">Snippet : <code>&lt;script src="${origin}/s.js?site=TON_ID" defer&gt;&lt;/script&gt;</code></p>
      <p id="rules" class="subtle" style="margin:0;"></p>
      <form id="manual" style="margin-top:1rem;display:flex;gap:.5rem;flex-wrap:wrap">
        <input name="ip" placeholder="IP à exclure" required />
        <input name="site" placeholder="id site (ex. serru24)" />
        <button type="submit" class="btn">Exclure</button>
      </form>
    </section>
    <section class="card">
      <h2>Sites</h2>
      <table id="sites"><thead><tr><th>id</th><th>host</th><th>Ads</th></tr></thead><tbody></tbody></table>
    </section>
    <section class="card">
      <h2>Exclusions</h2>
      <table id="blocks"><thead><tr><th>IP</th><th>raisons</th><th>sites</th><th>sync Ads</th></tr></thead><tbody></tbody></table>
    </section>
    <section class="card">
      <h2>Derniers clics payants</h2>
      <table id="hits"><thead><tr><th>quand</th><th>IP</th><th>site</th><th>UA</th></tr></thead><tbody></tbody></table>
    </section>
  </main>
  <script>
    const q = ${JSON.stringify(keyQuery)};
    Promise.all([
      fetch("/api/sites" + q).then((r) => r.json()),
      fetch("/api/blocks" + q).then((r) => r.json()),
      fetch("/api/hits" + q).then((r) => r.json()),
      fetch("/api/rules" + q).then((r) => r.json())
    ]).then(([sites, blocks, hits, rules]) => {
      document.querySelector("#rules").textContent = "Règles actives : " + (rules.enabled || []).join(", ");
      document.querySelector("#sites tbody").innerHTML = sites.map((s) =>
        "<tr><td>" + s.id + "</td><td>" + s.host + "</td><td>" + (s.customerId ? "oui" : "—") + "</td></tr>"
      ).join("");
      document.querySelector("#blocks tbody").innerHTML = blocks.map((b) =>
        "<tr><td>" + b.ip + "</td><td>" + (b.reasons || []).join(", ") + "</td><td>" +
        (b.sites || []).join(", ") + "</td><td>" + (b.synced ? "oui" : "non") + "</td></tr>"
      ).join("") || "<tr><td colspan=4 class=muted>Aucune exclusion pour l’instant.</td></tr>";
      const last = (hits || []).slice(-40).reverse();
      document.querySelector("#hits tbody").innerHTML = last.map((h) =>
        "<tr><td>" + new Date(h.at).toLocaleString() + "</td><td>" + h.ip + "</td><td>" +
        h.site + "</td><td class=muted>" + String(h.ua || "").slice(0, 48) + "</td></tr>"
      ).join("") || "<tr><td colspan=4 class=muted>Aucun clic payant pour l’instant.</td></tr>";
    });
    document.getElementById("manual").addEventListener("submit", async (event) => {
      event.preventDefault();
      const data = new FormData(event.target);
      const res = await fetch("/api/blocks" + q, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ip: data.get("ip"), site: data.get("site") })
      });
      if (res.ok) location.reload();
      else alert("Exclusion refusée");
    });
    document.getElementById("sync").addEventListener("click", async (event) => {
      event.preventDefault();
      await fetch("/api/sync" + q, { method: "POST" });
      location.reload();
    });
  </script>
</body>
</html>`;
}

function dashboardLink(origin) {
  const key = process.env.GARDECLIC_DASHBOARD_KEY;
  if (!key) return `${origin}/admin`;
  return `${origin}/admin?key=${encodeURIComponent(key)}`;
}

export function incomingUrl(req) {
  const host = String(req.headers["x-forwarded-host"] || req.headers.host || "localhost")
    .split(",")[0]
    .trim();
  const proto = String(req.headers["x-forwarded-proto"] || (process.env.VERCEL ? "https" : "http"))
    .split(",")[0]
    .trim();
  const url = new URL(req.url ?? "/", `${proto}://${host}`);
  const injected = url.searchParams.get("__path");
  if (injected) {
    url.searchParams.delete("__path");
    const next = new URL(injected, url.origin);
    next.search = url.search;
    return next;
  }
  if (url.pathname === "/api/index" || url.pathname === "/api") {
    return new URL("/", url.origin);
  }
  return url;
}

async function alertIfNew(result, extra) {
  if (!result.isNew && result.addedReasons.length === 0) return;
  await notifyAdmin({
    ip: result.block.ip,
    site: extra.site,
    host: extra.host,
    reasons: result.isNew ? result.block.reasons : result.addedReasons,
    paidCount: extra.paidCount,
    dashboardUrl: extra.dashboardUrl,
  }).catch(() => {});
}

export async function handleRequest(req, res) {
  try {
    const url = incomingUrl(req);
    const origin = `${url.protocol}//${url.host}`;

    if (req.method === "OPTIONS") {
      res.writeHead(204, {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type,Authorization",
      });
      res.end();
      return;
    }

    if (url.pathname === "/health") {
      json(res, 200, { ok: true, ads: adsConfigured(), store: storeName() });
      return;
    }

    if (
      (url.pathname === "/favicon.svg" ||
        url.pathname === "/logo.svg" ||
        url.pathname === "/apple-touch-icon.svg") &&
      (req.method === "GET" || req.method === "HEAD")
    ) {
      const fileName = url.pathname.slice(1);
      const svg = await readFile(path.join(packageRoot(), "public", fileName), "utf8");
      res.writeHead(200, {
        "Content-Type": "image/svg+xml; charset=utf-8",
        "Cache-Control": "public, max-age=86400",
      });
      res.end(req.method === "HEAD" ? undefined : svg);
      return;
    }

    if (
      url.pathname === "/nicehub-logo.png" &&
      (req.method === "GET" || req.method === "HEAD")
    ) {
      const png = await readFile(path.join(packageRoot(), "public", "nicehub-logo.png"));
      res.writeHead(200, {
        "Content-Type": "image/png",
        "Cache-Control": "public, max-age=86400",
      });
      res.end(req.method === "HEAD" ? undefined : png);
      return;
    }

    if (url.pathname === "/robots.txt" && (req.method === "GET" || req.method === "HEAD")) {
      const siteOrigin = resolvedPublicOrigin(origin);
      const body = [
        "User-agent: *",
        "Allow: /",
        "Allow: /install",
        "Disallow: /api",
        "",
        `Sitemap: ${siteOrigin}/sitemap.xml`,
        "",
      ].join("\n");
      res.writeHead(200, {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "public, max-age=3600",
      });
      res.end(req.method === "HEAD" ? undefined : body);
      return;
    }

    if (url.pathname === "/sitemap.xml" && (req.method === "GET" || req.method === "HEAD")) {
      const siteOrigin = resolvedPublicOrigin(origin);
      const body = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        "  <url>",
        `    <loc>${escapeXml(`${siteOrigin}/`)}</loc>`,
        "  </url>",
        "  <url>",
        `    <loc>${escapeXml(`${siteOrigin}/install`)}</loc>`,
        "  </url>",
        "</urlset>",
        "",
      ].join("\n");
      res.writeHead(200, {
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control": "public, max-age=3600",
      });
      res.end(req.method === "HEAD" ? undefined : body);
      return;
    }

    if (url.pathname === "/s.js") {
      const rawSite = url.searchParams.get("site");
      const siteId = normalizeSiteId(rawSite);
      if (!siteId) {
        json(res, 400, { error: "invalid_site" });
        return;
      }
      text(
        res,
        200,
        snippet(origin, siteId),
        "application/javascript; charset=utf-8",
      );
      return;
    }

    if ((url.pathname === "/" || url.pathname === "/install") && req.method === "GET") {
      const rawSite = url.searchParams.get("site");
      const siteId = normalizeSiteId(rawSite);
      if (!siteId) {
        json(res, 400, { error: "invalid_site" });
        return;
      }
      const lang = resolveInstallLang(
        url.searchParams.get("lang"),
        req.headers["accept-language"],
      );
      html(
        res,
        200,
        installPage({
          origin: resolvedPublicOrigin(origin),
          siteId: rawSite?.trim() ? siteId : lang === "en" ? "MY_SITE" : "MON_SITE",
          calcomUrl: process.env.CALCOM_AUDIT_URL || "",
          lang,
        }),
      );
      return;
    }

    await ensureData();

    if (url.pathname === "/page-view" && req.method === "POST") {
      const raw = await readBody(req);
      let payload = {};
      try {
        payload = JSON.parse(raw || "{}");
      } catch {
        json(res, 400, { error: "invalid_json" });
        return;
      }
      const salt =
        process.env.GARDECLIC_ANALYTICS_SALT ||
        process.env.GARDECLIC_DASHBOARD_KEY ||
        "gardeclic-pv";
      const pageView = sanitizePageViewInput(payload, {
        ip: clientIp(req),
        ua: String(req.headers["user-agent"] ?? "").slice(0, 300),
        salt,
      });
      try {
        await appendPageView(pageView);
      } catch {
        // Fail-open so public visitors never see errors if DB schema is pending migration.
      }
      res.writeHead(204, { "Access-Control-Allow-Origin": "*" });
      res.end();
      return;
    }

    if (url.pathname === "/collect" && req.method === "POST") {
      const raw = await readBody(req);
      let payload = {};
      try {
        payload = JSON.parse(raw || "{}");
      } catch {
        json(res, 400, { error: "invalid_json" });
        return;
      }
      const siteId = normalizeSiteId(payload.site);
      if (!siteId) {
        json(res, 400, { error: "invalid_site" });
        return;
      }
      const sites = await loadSites();
      const site = sites.find((row) => row.id === siteId) ?? {
        id: siteId,
        host: "",
        customerId: "",
        campaignIds: [],
      };
      const hit = {
        id: randomUUID(),
        at: Date.now(),
        ip: clientIp(req),
        site: site.id,
        host: site.host,
        gclid: String(payload.gclid ?? "").slice(0, 200),
        href: String(payload.href ?? "").slice(0, 500),
        referrer: String(payload.referrer ?? "").slice(0, 400),
        ua: String(req.headers["user-agent"] ?? "").slice(0, 300),
      };
      const opts = await ruleOptions();
      await pruneHits(RETENTION_DAYS * 24 * 60 * 60 * 1000, siteId);
      const hits = await loadHitsForEvaluation(hit, siteId, opts.windowMs);
      const verdict = evaluateHit(hit, [...hits, hit], opts);
      await appendHit(hit, siteId);
      if (verdict.flagged) {
        const result = await upsertBlock(
          {
            ip: hit.ip,
            customerId: site.customerId || "",
            campaignIds: site.campaignIds || [],
            reasons: verdict.reasons,
            sites: [site.id],
            updatedAt: new Date().toISOString(),
            synced: false,
          },
          siteId,
        );
        await alertIfNew(result, {
          site: site.id,
          host: site.host,
          paidCount: verdict.paidCount,
          dashboardUrl: dashboardLink(origin),
        });
        if (adsConfigured() && site.customerId && site.campaignIds?.length) {
          const sync = await excludeIpOnCampaigns({
            customerId: site.customerId,
            campaignIds: site.campaignIds,
            ip: hit.ip,
          });
          if (isSyncOk(sync)) {
            await upsertBlock(
              {
                ...result.block,
                synced: true,
                updatedAt: new Date().toISOString(),
              },
              siteId,
            );
          }
        }
      }
      res.writeHead(204, { "Access-Control-Allow-Origin": "*" });
      res.end();
      return;
    }

    if (!authorized(req, url)) {
      json(res, 401, { error: "unauthorized" });
      return;
    }

    if (url.pathname === "/api/sites" && req.method === "POST") {
      const raw = await readBody(req);
      let payload = {};
      try {
        payload = JSON.parse(raw || "{}");
      } catch {
        json(res, 400, { error: "invalid_json" });
        return;
      }
      try {
        json(res, 201, await upsertSite(payload));
      } catch (error) {
        json(res, 400, { error: String(error.message ?? error) });
      }
      return;
    }
    if (url.pathname === "/api/sites") {
      json(res, 200, await loadSites());
      return;
    }
    if (url.pathname === "/api/rules") {
      const opts = await ruleOptions();
      json(res, 200, {
        enabled: enabledRuleNames(opts),
        extraCidrs: opts.extraCidrs.length,
      });
      return;
    }
    if (url.pathname === "/api/blocks" && req.method === "POST") {
      const raw = await readBody(req);
      let payload = {};
      try {
        payload = JSON.parse(raw || "{}");
      } catch {
        json(res, 400, { error: "invalid_json" });
        return;
      }
      const ip = String(payload.ip ?? "").trim();
      if (!/^\d{1,3}(?:\.\d{1,3}){3}$/.test(ip)) {
        json(res, 400, { error: "invalid_ip" });
        return;
      }
      const siteId = normalizeSiteId(payload.site);
      if (!siteId) {
        json(res, 400, { error: "invalid_site" });
        return;
      }
      const sites = await loadSites();
      const site = sites.find((row) => row.id === siteId) ?? {
        id: siteId,
        host: "",
        customerId: "",
        campaignIds: [],
      };
      const result = await upsertBlock(
        {
          ip,
          customerId: site.customerId || "",
          campaignIds: site.campaignIds || [],
          reasons: ["manual"],
          sites: [site.id],
          updatedAt: new Date().toISOString(),
          synced: false,
        },
        siteId,
      );
      await alertIfNew(result, {
        site: site.id,
        host: site.host,
        dashboardUrl: dashboardLink(origin),
      });
      if (adsConfigured() && site.customerId && site.campaignIds?.length) {
        const sync = await excludeIpOnCampaigns({
          customerId: site.customerId,
          campaignIds: site.campaignIds,
          ip,
        });
        if (isSyncOk(sync)) {
          await upsertBlock(
            {
              ...result.block,
              synced: true,
              updatedAt: new Date().toISOString(),
            },
            siteId,
          );
        }
      }
      json(res, 201, { ok: true });
      return;
    }

    if (url.pathname === "/api/blocks") {
      const siteId = normalizeSiteId(url.searchParams.get("site"));
      if (!siteId) {
        json(res, 400, { error: "invalid_site" });
        return;
      }
      json(res, 200, await loadBlocks(siteId));
      return;
    }

    if (url.pathname === "/api/sync" && req.method === "POST") {
      const synced = await syncPendingBlocks();
      if (synced.error) {
        json(res, 400, synced);
        return;
      }
      json(res, 200, synced);
      return;
    }
    if (url.pathname === "/api/hits") {
      const siteId = normalizeSiteId(url.searchParams.get("site"));
      if (!siteId) {
        json(res, 400, { error: "invalid_site" });
        return;
      }
      json(res, 200, await loadHits(siteId));
      return;
    }
    if (url.pathname === "/api/page-views" && req.method === "GET") {
      const days = url.searchParams.get("days") ?? "30";
      const rows = await loadPageViews(days);
      json(res, 200, summarizePageViews(rows, days));
      return;
    }
    if (url.pathname === "/export.csv") {
      const siteId = normalizeSiteId(url.searchParams.get("site"));
      if (!siteId) {
        json(res, 400, { error: "invalid_site" });
        return;
      }
      const blocks = await loadBlocks(siteId);
      const csv = ["ip,reasons,sites,customerId,synced"]
        .concat(
          blocks.map((row) =>
            [row.ip, (row.reasons || []).join("|"), (row.sites || []).join("|"), row.customerId, row.synced]
              .join(","),
          ),
        )
        .join("\n");
      text(res, 200, `${csv}\n`, "text/csv; charset=utf-8");
      return;
    }

    json(res, 404, { error: "not_found" });
  } catch (error) {
    json(res, 500, { error: "server_error", message: String(error.message ?? error) });
  }
}

const server = createServer((req, res) => {
  handleRequest(req, res);
});

const isMain = process.argv[1]?.replace(/\\/g, "/").endsWith("/server.mjs");
if (isMain && !process.env.VERCEL) {
  await ensureData();
  server.listen(PORT, "0.0.0.0", () => {
    console.log(`GardeClic http://localhost:${PORT}`);
  });
}
