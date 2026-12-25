import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { normalizeSiteId } from "../src/site-id.mjs";
import { handleRequest } from "../src/server.mjs";
import { appendHit, loadHits, loadBlocks, upsertBlock } from "../src/store.mjs";

async function withTempServer(envOverrides, fn) {
  const tmp = mkdtempSync(path.join(os.tmpdir(), "gardeclic-multisite-"));
  const prevEnv = { ...process.env };
  process.env.GARDECLIC_DATA_DIR = tmp;
  process.env.GARDECLIC_DASHBOARD_KEY = "";
  delete process.env.KV_REST_API_URL;
  delete process.env.KV_REST_API_TOKEN;
  delete process.env.UPSTASH_REDIS_REST_URL;
  delete process.env.UPSTASH_REDIS_REST_TOKEN;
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
