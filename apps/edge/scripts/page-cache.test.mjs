import test from "node:test";
import assert from "node:assert/strict";
import { cacheKeyUrl, purgePageCache, renderVersion } from "../src/page-cache.ts";

test("renderVersion changes with doc, plan, and indexable", () => {
  const base = renderVersion('{"a":1}', "free", 0);
  assert.equal(base, renderVersion('{"a":1}', "free", 0), "hash must be stable");
  assert.notEqual(base, renderVersion('{"a":2}', "free", 0));
  assert.notEqual(base, renderVersion('{"a":1}', "pro", 0));
  assert.notEqual(base, renderVersion('{"a":1}', "free", 1));
});

test("cacheKeyUrl returns a slug-keyed url with the version query", () => {
  const req = new Request("https://swink.my.id/dev-uji?utm=x");
  const url = cacheKeyUrl("dev-uji", "abc123", req);
  assert.equal(url, "https://swink.my.id/dev-uji?v=abc123");
});

test("purgePageCache deletes the plain key and the versioned key", async () => {
  const deleted = [];
  globalThis.caches = {
    default: {
      async delete(r) {
        deleted.push(r.url);
        return true;
      }
    }
  };
  const env = { PUBLIC_ORIGIN: "https://swink.my.id" };
  const doc = '{"blocks":[]}';
  const n = await purgePageCache(env, "dev-uji", doc, "pro", 1);
  assert.equal(n, 2);
  assert.deepEqual(deleted, [
    "https://swink.my.id/dev-uji",
    `https://swink.my.id/dev-uji?v=${renderVersion(doc, "pro", 1)}`
  ]);
});

test("purgePageCache without doc only touches the plain key", async () => {
  const deleted = [];
  globalThis.caches = { default: { async delete(r) { deleted.push(r.url); return true; } } };
  const n = await purgePageCache({ PUBLIC_ORIGIN: "https://swink.my.id" }, "dev-uji");
  assert.equal(n, 1);
  assert.deepEqual(deleted, ["https://swink.my.id/dev-uji"]);
});
