import test from "node:test";
import assert from "node:assert/strict";
import { isSyncOk } from "../src/ads.mjs";

test("isSyncOk returns true only when all campaign calls return 2xx", () => {
  assert.equal(isSyncOk({ skipped: false, results: [{ status: 200 }] }), true);
  assert.equal(isSyncOk({ skipped: false, results: [{ status: 200 }, { status: 401 }] }), false);
  assert.equal(isSyncOk({ skipped: false, results: [{ status: 500 }] }), false);
  assert.equal(isSyncOk({ skipped: false, results: [] }), false);
  assert.equal(isSyncOk({ skipped: true, reason: "no_ads_credentials" }), false);
  assert.equal(isSyncOk(null), false);
});
