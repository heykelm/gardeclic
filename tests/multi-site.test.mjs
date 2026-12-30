import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { normalizeSiteId } from "../src/site-id.mjs";
import { handleRequest } from "../src/server.mjs";
import {
  appendHit,
  loadHits,
  loadHitsForEvaluation,
  loadBlocks,
  pruneHits,
  storeName,
  upsertBlock,
} from "../src/store.mjs";
import { resetSupabaseCaches } from "../src/store-supabase.mjs";

async function withTempServer(envOverrides, fn) {
  const tmp = mkdtempSync(path.join(os.tmpdir(), "gardeclic-multisite-"));
  const prevEnv = { ...process.env };
  process.env.GARDECLIC_DATA_DIR = tmp;
  process.env.GARDECLIC_DASHBOARD_KEY = "";
  delete process.env.KV_REST_API_URL;
  delete process.env.KV_REST_API_TOKEN;
  delete process.env.UPSTASH_REDIS_REST_URL;
  delete process.env.UPSTASH_REDIS_REST_TOKEN;
  delete process.env.SUPABASE_URL;
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  Object.assign(process.env, envOverrides);

  const server = createServer((req, res) => handleRequest(req, res));
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    await fn(baseUrl);
  } finally {
    await new Promise((resolve) => server.close(resolve));
    process.env = prevEnv;
    rmSync(tmp, { recursive: true, force: true });
  }
}

test("normalizeSiteId validates ^[a-z0-9_-]{2,40}$ and defaults empty values to 'default'", () => {
  assert.equal(normalizeSiteId(undefined), "default");
  assert.equal(normalizeSiteId(null), "default");
  assert.equal(normalizeSiteId(""), "default");
  assert.equal(normalizeSiteId("   "), "default");
  assert.equal(normalizeSiteId("nicehub"), "nicehub");
  assert.equal(normalizeSiteId("client_01-fr"), "client_01-fr");
  assert.equal(normalizeSiteId("ab"), "ab");
  assert.equal(normalizeSiteId("a".repeat(40)), "a".repeat(40));

  assert.equal(normalizeSiteId("a"), null);
  assert.equal(normalizeSiteId("a".repeat(41)), null);
  assert.equal(normalizeSiteId("BadCaps"), null);
  assert.equal(normalizeSiteId("../etc"), null);
  assert.equal(normalizeSiteId("bad site"), null);
  assert.equal(normalizeSiteId("site!1"), null);
});

test("two different siteIds remain strictly isolated for hits, blocks, and CSV export", async () => {
  await withTempServer({}, async (baseUrl) => {
    const headers = {
      "Content-Type": "application/json",
      "x-forwarded-for": "198.51.100.42",
      "user-agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)",
    };

    for (let i = 0; i < 4; i++) {
      const res = await fetch(`${baseUrl}/collect`, {
        method: "POST",
        headers,
        body: JSON.stringify({ site: "client_alpha", gclid: `g-${i}` }),
      });
      assert.equal(res.status, 204);
    }

    const resBeta = await fetch(`${baseUrl}/collect`, {
      method: "POST",
      headers,
      body: JSON.stringify({ site: "client_beta", gclid: "g-beta-1" }),
    });
    assert.equal(resBeta.status, 204);

    const hitsAlpha = await (await fetch(`${baseUrl}/api/hits?site=client_alpha`)).json();
    const hitsBeta = await (await fetch(`${baseUrl}/api/hits?site=client_beta`)).json();
    assert.equal(hitsAlpha.length, 4);
    assert.equal(hitsBeta.length, 1);

    const blocksAlpha = await (await fetch(`${baseUrl}/api/blocks?site=client_alpha`)).json();
    const blocksBeta = await (await fetch(`${baseUrl}/api/blocks?site=client_beta`)).json();
    assert.equal(blocksAlpha.length, 1);
    assert.equal(blocksAlpha[0].ip, "198.51.100.42");
    assert.ok(blocksAlpha[0].reasons.includes("repeat_paid"));
    assert.equal(blocksBeta.length, 0);

    const csvAlpha = await (await fetch(`${baseUrl}/export.csv?site=client_alpha`)).text();
    const csvBeta = await (await fetch(`${baseUrl}/export.csv?site=client_beta`)).text();
    assert.match(csvAlpha, /198\.51\.100\.42/);
    assert.doesNotMatch(csvBeta, /198\.51\.100\.42/);
  });
});

test("invalid siteId is rejected with 400 on /s.js, /collect, /install, and API routes", async () => {
  await withTempServer({}, async (baseUrl) => {
    const jsInvalid = await fetch(`${baseUrl}/s.js?site=BAD!SITE`);
    assert.equal(jsInvalid.status, 400);
    assert.deepEqual(await jsInvalid.json(), { error: "invalid_site" });

    const collectInvalid = await fetch(`${baseUrl}/collect`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ site: "../escape", gclid: "g1" }),
    });
    assert.equal(collectInvalid.status, 400);
    assert.deepEqual(await collectInvalid.json(), { error: "invalid_site" });

    const installInvalid = await fetch(`${baseUrl}/install?site=X`);
    assert.equal(installInvalid.status, 400);

    const hitsInvalid = await fetch(`${baseUrl}/api/hits?site=BadCaps`);
    assert.equal(hitsInvalid.status, 400);

    const jsDefault = await fetch(`${baseUrl}/s.js`);
    assert.equal(jsDefault.status, 200);
    const jsBody = await jsDefault.text();
    assert.match(jsBody, /"default"/);
  });
});

test("GET /install renders French 3-step guide for WordPress, Wix/Shopify/Webflow, GTM, and CALCOM_AUDIT_URL CTA", async () => {
  await withTempServer(
    {
      GARDECLIC_PUBLIC_ORIGIN: "https://gardeclic.nicehub.app",
      CALCOM_AUDIT_URL: "https://cal.com/heykel/15min",
    },
    async (baseUrl) => {
      const res = await fetch(`${baseUrl}/install?site=serru24_client`);
      assert.equal(res.status, 200);
      const body = await res.text();
      assert.match(body, /https:\/\/gardeclic\.nicehub\.app\/s\.js\?site=serru24_client/);
      assert.match(body, /WPCode/);
      assert.match(body, /Wix \/ Shopify \/ Webflow/);
      assert.match(body, /Google Tag Manager/);
      assert.match(body, /Installer avec moi en 15 min/);
      assert.match(body, /https:\/\/cal\.com\/heykel\/15min/);
    },
  );
});

test("KV store prefixes hits and blocks keys by siteId", async () => {
  const prevEnv = { ...process.env };
  const prevFetch = globalThis.fetch;
  const kvMemory = new Map();

  process.env.KV_REST_API_URL = "https://kv.example.test";
  process.env.KV_REST_API_TOKEN = "test-token";

  globalThis.fetch = async (_url, init) => {
    const commands = JSON.parse(init.body);
    const results = commands.map(([cmd, key, val]) => {
      if (cmd === "GET") return { result: kvMemory.get(key) ?? null };
      if (cmd === "SET") {
        kvMemory.set(key, val);
        return { result: "OK" };
      }
      return { result: null };
    });
    return {
      ok: true,
      status: 200,
      json: async () => results,
    };
  };

  try {
    await appendHit({ id: "1", at: Date.now(), ip: "1.2.3.4", site: "site_one", gclid: "a" }, "site_one");
    await appendHit({ id: "2", at: Date.now(), ip: "5.6.7.8", site: "site_two", gclid: "b" }, "site_two");
    await upsertBlock({ ip: "1.2.3.4", customerId: "", reasons: ["manual"], sites: ["site_one"] }, "site_one");

    assert.ok(kvMemory.has("gardeclic:site_one:hits"));
    assert.ok(kvMemory.has("gardeclic:site_two:hits"));
    assert.ok(kvMemory.has("gardeclic:site_one:blocks"));
    assert.equal(kvMemory.has("gardeclic:site_two:blocks"), false);

    assert.equal((await loadHits("site_one")).length, 1);
    assert.equal((await loadHits("site_two")).length, 1);
    assert.equal((await loadBlocks("site_one")).length, 1);
    assert.equal((await loadBlocks("site_two")).length, 0);
  } finally {
    globalThis.fetch = prevFetch;
    process.env = prevEnv;
  }
});

test("GET / serves public install guide in French or English based on Accept-Language or ?lang=, with no admin links", async () => {
  await withTempServer(
    {
      GARDECLIC_DASHBOARD_KEY: "secret-admin-key",
      GARDECLIC_PUBLIC_ORIGIN: "https://gardeclic.nicehub.app",
      CALCOM_AUDIT_URL: "https://cal.com/heykel/15min",
    },
    async (baseUrl) => {
      const home = await fetch(`${baseUrl}/`, {
        headers: { "Accept-Language": "fr-FR,fr;q=0.9,en;q=0.8" },
      });
      assert.equal(home.status, 200);
      const homeHtml = await home.text();
      assert.match(homeHtml, /<html lang="fr">/);
      assert.match(homeHtml, /Installer GardeClic sur votre site/);
      assert.match(homeHtml, /Installer avec moi en 15 min/);
      assert.match(homeHtml, /Protection anti-fraude Google Ads · Par NiceHub/);
      assert.match(homeHtml, /Chauffeur VTC ou flotte \?/);
      assert.match(homeHtml, /B2B PLATFORM/);
      assert.match(homeHtml, /Découvrir nicehub\.app →/);
      assert.match(homeHtml, /nhSnowDrift/);
      assert.match(homeHtml, /nhSnowDriftSlow/);
      assert.match(homeHtml, /prefers-reduced-motion: reduce/);
      assert.match(homeHtml, /nicehub-b2b-btn/);
      assert.match(homeHtml, /min-height: 44px/);
      assert.match(homeHtml, /src="\/nicehub-logo\.png"[^>]*width="46" height="46"/);
      assert.match(homeHtml, /href="https:\/\/nicehub\.app"/);
      assert.match(homeHtml, /href="https:\/\/adverdict\.nicehub\.app"/);
      assert.match(homeHtml, /href="https:\/\/adverdict\.nicehub\.app\/mentions-legales"/);
      assert.match(homeHtml, /href="https:\/\/adverdict\.nicehub\.app\/privacy"/);
      assert.match(homeHtml, /href="https:\/\/adverdict\.nicehub\.app\/cgv"/);
      assert.equal((homeHtml.match(/<footer\b/g) || []).length, 1);
      assert.doesNotMatch(homeHtml, /\/admin|\/dashboard|\/api\/|\/export\.csv/);

      const enHome = await fetch(`${baseUrl}/`, {
        headers: { "Accept-Language": "en-US,en;q=0.9" },
      });
      assert.equal(enHome.status, 200);
      const enHtml = await enHome.text();
      assert.match(enHtml, /<html lang="en">/);
      assert.match(enHtml, /Install GardeClic on your site/);
      assert.match(enHtml, /Set it up with me in 15 min/);
      assert.match(enHtml, /Private chauffeur or fleet\?/);
      assert.match(enHtml, /Explore nicehub\.app →/);
      assert.match(enHtml, /Google Ads click-fraud protection · By NiceHub/);
      assert.match(enHtml, />Legal</);
      assert.match(enHtml, />Privacy</);
      assert.match(enHtml, />Terms</);
      assert.match(enHtml, /MY_SITE/);

      const logoGet = await fetch(`${baseUrl}/nicehub-logo.png`);
      assert.equal(logoGet.status, 200);
      assert.equal(logoGet.headers.get("content-type"), "image/png");
      const logoBuf = await logoGet.arrayBuffer();
      assert.ok(logoBuf.byteLength > 30000);

      const logoHead = await fetch(`${baseUrl}/nicehub-logo.png`, { method: "HEAD" });
      assert.equal(logoHead.status, 200);
      assert.equal(logoHead.headers.get("content-type"), "image/png");

      const override = await fetch(`${baseUrl}/?lang=fr`, {
        headers: { "Accept-Language": "en-US,en;q=0.9" },
      });
      assert.match(await override.text(), /<html lang="fr">/);

      assert.equal((await fetch(`${baseUrl}/admin`)).status, 401);
      assert.equal((await fetch(`${baseUrl}/admin?key=secret-admin-key`)).status, 404);
      assert.equal((await fetch(`${baseUrl}/dashboard?key=secret-admin-key`)).status, 404);
      assert.equal((await fetch(`${baseUrl}/api/hits`)).status, 401);
      assert.equal((await fetch(`${baseUrl}/api/hits?key=secret-admin-key`)).status, 200);
    },
  );
});

test("GET and HEAD /robots.txt and /sitemap.xml are public even when GARDECLIC_DASHBOARD_KEY is set", async () => {
  await withTempServer(
    {
      GARDECLIC_DASHBOARD_KEY: "secret-admin-key",
      GARDECLIC_PUBLIC_ORIGIN: "https://gardeclic.nicehub.app/",
    },
    async (baseUrl) => {
      const robotsRes = await fetch(`${baseUrl}/robots.txt`);
      assert.equal(robotsRes.status, 200);
      assert.match(robotsRes.headers.get("content-type") ?? "", /^text\/plain\b/);
      const robotsBody = await robotsRes.text();
      assert.equal(
        robotsBody,
        [
          "User-agent: *",
          "Allow: /",
          "Allow: /install",
          "Disallow: /api",
          "",
          "Sitemap: https://gardeclic.nicehub.app/sitemap.xml",
          "",
        ].join("\n"),
      );

      const robotsHead = await fetch(`${baseUrl}/robots.txt`, { method: "HEAD" });
      assert.equal(robotsHead.status, 200);
      assert.equal(await robotsHead.text(), "");

      const sitemapRes = await fetch(`${baseUrl}/sitemap.xml`);
      assert.equal(sitemapRes.status, 200);
      assert.match(sitemapRes.headers.get("content-type") ?? "", /^application\/xml\b/);
      const sitemapBody = await sitemapRes.text();
      assert.match(sitemapBody, /<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/);
      assert.match(sitemapBody, /<loc>https:\/\/gardeclic\.nicehub\.app\/<\/loc>/);
      assert.match(sitemapBody, /<loc>https:\/\/gardeclic\.nicehub\.app\/install<\/loc>/);

      const sitemapHead = await fetch(`${baseUrl}/sitemap.xml`, { method: "HEAD" });
      assert.equal(sitemapHead.status, 200);
      assert.equal(await sitemapHead.text(), "");
    },
  );

  await withTempServer({ GARDECLIC_DASHBOARD_KEY: "secret-admin-key" }, async (baseUrl) => {
    delete process.env.GARDECLIC_PUBLIC_ORIGIN;
    const robotsRes = await fetch(`${baseUrl}/robots.txt`);
    assert.equal(robotsRes.status, 200);
    assert.match(await robotsRes.text(), new RegExp(`Sitemap: ${baseUrl}/sitemap\\.xml`));

    const sitemapRes = await fetch(`${baseUrl}/sitemap.xml`);
    assert.equal(sitemapRes.status, 200);
    const sitemapBody = await sitemapRes.text();
    assert.match(sitemapBody, new RegExp(`<loc>${baseUrl}/</loc>`));
    assert.match(sitemapBody, new RegExp(`<loc>${baseUrl}/install</loc>`));
  });
});

test("Supabase store uses low-egress queries, return=minimal, sb_secret_ headers, and hourly prune throttle", async () => {
  const prevEnv = { ...process.env };
  const prevFetch = globalThis.fetch;
  const calls = [];

  delete process.env.KV_REST_API_URL;
  delete process.env.KV_REST_API_TOKEN;
  delete process.env.UPSTASH_REDIS_REST_URL;
  delete process.env.UPSTASH_REDIS_REST_TOKEN;
  process.env.SUPABASE_URL = "https://proj.supabase.co";
  process.env.SUPABASE_SERVICE_ROLE_KEY = "sb_secret_test123";
  resetSupabaseCaches();

  globalThis.fetch = async (url, init = {}) => {
    calls.push({ url: String(url), method: init.method || "GET", headers: init.headers || {}, body: init.body });
    return {
      ok: true,
      status: init.headers?.Prefer?.includes("return=minimal") ? 204 : 200,
      text: async () => "[]",
    };
  };

  try {
    assert.equal(storeName(), "supabase");

    await appendHit({ id: "00000000-0000-0000-0000-000000000001", at: Date.now(), ip: "1.2.3.4", site: "client_s", gclid: "g1" }, "client_s");
    assert.equal(calls[0].headers.apikey, "sb_secret_test123");
    assert.equal(calls[0].headers.Authorization, undefined);
    assert.equal(calls[0].headers.Prefer, "return=minimal");

    await loadHitsForEvaluation({ at: Date.now(), ip: "1.2.3.4", gclid: "g1" }, "client_s", 24 * 60 * 60 * 1000);
    assert.match(calls[1].url, /site_id=eq\.client_s/);
    assert.match(calls[1].url, /select=id,site_id,at,ip,gclid,ua/);
    assert.match(calls[1].url, /limit=50/);

    await pruneHits(30 * 24 * 60 * 60 * 1000, "client_s");
    await pruneHits(30 * 24 * 60 * 60 * 1000, "client_s");
    const deletes = calls.filter((c) => c.method === "DELETE");
    assert.equal(deletes.length, 1);
  } finally {
    globalThis.fetch = prevFetch;
    process.env = prevEnv;
    resetSupabaseCaches();
  }
});
