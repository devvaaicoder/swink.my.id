import test from "node:test";
import assert from "node:assert/strict";
import { enforcePlanOnDoc, PLAN_ENTITLEMENTS, renderPublicPage } from "../.build/index.js";

const makeDoc = (blockCount, extraProfile = {}) => ({
  version: 1,
  niche: "dj",
  profile: { name: "DJ Nova", ...extraProfile },
  theme: { preset: "neon-night" },
  blocks: Array.from({ length: blockCount }, (_, i) => ({
    id: `blk-${i + 1}`,
    type: "signup",
    label: `Section ${i + 1}`,
    channel: "whatsapp"
  }))
});

test("enforces section limits and cover entitlement per plan", () => {
  assert.equal(enforcePlanOnDoc(makeDoc(3), "free").ok, true);
  assert.equal(enforcePlanOnDoc(makeDoc(4), "free").ok, false);
  assert.equal(enforcePlanOnDoc(makeDoc(3, { coverAssetId: "cov_1" }), "free").ok, false);

  assert.equal(enforcePlanOnDoc(makeDoc(7, { coverAssetId: "cov_1" }), "xrv").ok, true);
  assert.equal(enforcePlanOnDoc(makeDoc(8), "xrv").ok, false);
  assert.equal(enforcePlanOnDoc(makeDoc(10, { coverAssetId: "cov_1" }), "xlv").ok, true);
  assert.equal(enforcePlanOnDoc(makeDoc(11), "xlv").ok, false);

  assert.equal(PLAN_ENTITLEMENTS.free.watermarkRequired, true);
  assert.equal(PLAN_ENTITLEMENTS.xrv.watermarkRequired, false);
  assert.equal(PLAN_ENTITLEMENTS.xlv.customFontAndGlass, true);
});

test("renderer includes floating watermark for swink.free and omits it for swink.xrv", () => {
  const doc = makeDoc(2);
  const freeHtml = renderPublicPage(doc, "djnova", "https://swink.my.id", { plan: "free" });
  const xrvHtml = renderPublicPage(doc, "djnova", "https://swink.my.id", { plan: "xrv" });
  assert.match(freeHtml, /class="wm"/);
  assert.doesNotMatch(xrvHtml, /class="wm"/);
});
