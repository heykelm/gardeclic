import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  sanitizePageViewInput,
  summarizePageViews,
  visitorHash,
} from "../src/page-views.mjs";
import { handleRequest } from "../src/server.mjs";
import { appendPageView, loadPageViews } from "../src/store.mjs";
import { resetSupabaseCaches } from "../src/store-supabase.mjs";

async function withTempServer(envOverrides, fn) {
  const tmp = mkdtempSync(path.join(os.tmpdir(), "gardeclic-pv-"));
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
    await fn(baseUrl, tmp);
  } finally {
    await new Promise((resolve) => server.close(resolve));
    process.env = prevEnv;
    rmSync(tmp, { recursive: true, force: true });
  }
}

test("visitorHash rotates daily and never exposes raw IP or UA", () => {
  const h1 = visitorHash({ day: "2026-12-26", ip: "203.0.113.10", ua: "Mozilla/5.0", salt: "s1" });
  const h2 = visitorHash({ day: "2026-12-26", ip: "203.0.113.10", ua: "Mozilla/5.0", salt: "s1" });
  const hNextDay = visitorHash({ day: "2026-12-27", ip: "203.0.113.10", ua: "Mozilla/5.0", salt: "s1" });
  const hOtherSalt = visitorHash({ day: "2026-12-26", ip: "203.0.113.10", ua: "Mozilla/5.0", salt: "s2" });

  assert.equal(h1, h2);
  assert.equal(h1.length, 16);
  assert.notEqual(h1, hNextDay);
  assert.notEqual(h1, hOtherSalt);
  assert.doesNotMatch(h1, /203\.0\.113\.10/);
});

test("sanitizePageViewInput strips queries/www and stores only anonymous metadata", () => {
  const pv = sanitizePageViewInput(
    { path: "/install?site=test&lang=en", lang: "EN", referrerHost: "www.linkedin.com" },
    { ip: "198.51.100.99", ua: "Chrome/130", salt: "test-salt", now: Date.UTC(2026, 11, 26, 10, 0, 0) },
  );

  assert.equal(pv.day, "2026-12-26");
  assert.equal(pv.path, "/install");
  assert.equal(pv.lang, "en");
  assert.equal(pv.referrerHost, "linkedin.com");
  assert.equal(typeof pv.visitorHash, "string");
  assert.equal("ip" in pv, false);
  assert.equal("ua" in pv, false);
});

test("POST /page-view records GDPR-safe views and GET /api/page-views returns aggregated counts", async () => {
  await withTempServer(
    {
      GARDECLIC_DASHBOARD_KEY: "secret-key",
      GARDECLIC_ANALYTICS_SALT: "unit-test-salt",
    },
    async (baseUrl, tmpDir) => {
      const bad = await fetch(`${baseUrl}/page-view`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{bad-json",
      });
      assert.equal(bad.status, 400);

      // Same visitor hits / twice (e.g. reload)
      for (let i = 0; i < 2; i++) {
        const res = await fetch(`${baseUrl}/page-view`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-forwarded-for": "198.51.100.10",
            "user-agent": "Mozilla/5.0 (Macintosh)",
          },
          body: JSON.stringify({ path: "/", lang: "en", referrerHost: "www.linkedin.com" }),
        });
        assert.equal(res.status, 204);
      }

      // Second visitor from another IP
      const res2 = await fetch(`${baseUrl}/page-view`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-forwarded-for": "203.0.113.55",
          "user-agent": "Mozilla/5.0 (iPhone)",
        },
        body: JSON.stringify({ path: "/install", lang: "fr", referrerHost: "" }),
      });
      assert.equal(res2.status, 204);

      // Verify raw IPs and UAs are NOT written to disk
      const rawFile = readFileSync(path.join(tmpDir, "page-views.jsonl"), "utf8");
      assert.doesNotMatch(rawFile, /198\.51\.100\.10/);
      assert.doesNotMatch(rawFile, /203\.0\.113\.55/);
      assert.doesNotMatch(rawFile, /Macintosh/);

      // Unauthenticated GET /api/page-views is rejected
      assert.equal((await fetch(`${baseUrl}/api/page-views`)).status, 401);

      // Authenticated summary
      const statsRes = await fetch(`${baseUrl}/api/page-views?key=secret-key&days=7`);
      assert.equal(statsRes.status, 200);
      const stats = await statsRes.json();
      assert.equal(stats.days, 7);
      assert.equal(stats.totalViews, 3);
      assert.equal(stats.uniqueVisitors, 2);
      assert.deepEqual(stats.byPath, { "/": 2, "/install": 1 });
      assert.deepEqual(stats.byLang, { en: 2, fr: 1 });
      assert.deepEqual(stats.byReferrer, { "linkedin.com": 2, direct: 1 });
    },
  );
});

test("public install page embeds /page-view beacon without exposing admin routes", async () => {
  await withTempServer({ GARDECLIC_DASHBOARD_KEY: "secret-key" }, async (baseUrl) => {
    const res = await fetch(`${baseUrl}/?lang=en`);
    assert.equal(res.status, 200);
    const body = await res.text();
    assert.match(body, /\/page-view/);
    assert.match(body, /priority:\s*"low"/);
    assert.doesNotMatch(body, /\/api\//);
  });
});

test("POST /page-view fails open (204) if Supabase table is not migrated yet", async () => {
  const prevFetch = globalThis.fetch;
  await withTempServer(
    {
      SUPABASE_URL: "https://proj.supabase.co",
      SUPABASE_SERVICE_ROLE_KEY: "sb_secret_test123",
    },
    async (baseUrl) => {
      resetSupabaseCaches();
      globalThis.fetch = async (url, init) => {
        if (String(url).startsWith("https://proj.supabase.co")) {
          return {
            ok: false,
            status: 404,
            text: async () => '{"code":"PGRST205","message":"Could not find the table"}',
          };
        }
        return prevFetch(url, init);
      };

      try {
        const res = await fetch(`${baseUrl}/page-view`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ path: "/", lang: "en" }),
        });
        assert.equal(res.status, 204);
      } finally {
        globalThis.fetch = prevFetch;
        resetSupabaseCaches();
      }
    },
  );
});

test("KV and Supabase stores persist and load page views cleanly", async () => {
  const prevEnv = { ...process.env };
  const prevFetch = globalThis.fetch;
  const kvMemory = new Map();

  // 1. KV store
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
    return { ok: true, status: 200, json: async () => results };
  };

  try {
    const pv = sanitizePageViewInput(
      { path: "/", lang: "en", referrerHost: "linkedin.com" },
      { ip: "198.51.100.1", ua: "Test", salt: "s" },
    );
    await appendPageView(pv);
    const loaded = await loadPageViews(30);
    assert.equal(loaded.length, 1);
    assert.equal(loaded[0].referrerHost, "linkedin.com");

    // 2. Supabase store
    delete process.env.KV_REST_API_URL;
    delete process.env.KV_REST_API_TOKEN;
    process.env.SUPABASE_URL = "https://proj.supabase.co";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "sb_secret_test123";
    resetSupabaseCaches();

    const calls = [];
    globalThis.fetch = async (url, init = {}) => {
      calls.push({ url: String(url), method: init.method || "GET", headers: init.headers || {}, body: init.body });
      return {
        ok: true,
        status: init.headers?.Prefer?.includes("return=minimal") ? 204 : 200,
        text: async () =>
          JSON.stringify([
            { day: pv.day, path: "/", lang: "en", referrer_host: "linkedin.com", visitor_hash: pv.visitorHash },
          ]),
      };
    };

    await appendPageView(pv);
    assert.match(calls[0].url, /\/rest\/v1\/gardeclic_page_views$/);
    assert.equal(calls[0].headers.Prefer, "return=minimal");
    assert.doesNotMatch(calls[0].body, /198\.51\.100\.1/);

    const sbLoaded = await loadPageViews(30);
    assert.equal(sbLoaded.length, 1);
    assert.deepEqual(summarizePageViews(sbLoaded, 30).byReferrer, { "linkedin.com": 1 });
  } finally {
    globalThis.fetch = prevFetch;
    process.env = prevEnv;
    resetSupabaseCaches();
  }
});
