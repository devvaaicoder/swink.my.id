import test from "node:test";
import assert from "node:assert/strict";
import { enforcePlanOnDoc, normalizePlan, PLAN_ENTITLEMENTS, renderPublicPage, resolveEffectivePlan } from "../.build/index.js";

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

test("normalizePlan never grants paid entitlements from unknown input", () => {
  for (const paid of ["xrv", "xlv"]) assert.equal(normalizePlan(paid), paid);
  for (const junk of ["free", "XRV", "Xlv", "pro", "", null, undefined, 0, 42, {}, ["xrv"]]) {
    assert.equal(normalizePlan(junk), "free", `${JSON.stringify(junk)} must fall back to free`);
  }
});

test("resolveEffectivePlan honours expiry without needing the sweep to run", () => {
  const now = new Date("2026-12-24T00:00:00.000Z");

  // free is always free, whatever the expiry says
  assert.equal(resolveEffectivePlan("free", "2030-01-01T00:00:00.000Z", now), "free");
  assert.equal(resolveEffectivePlan("free", null, now), "free");

  // live paid plan
  assert.equal(resolveEffectivePlan("xrv", "2026-12-25T00:00:00.000Z", now), "xrv");

  // expired paid plan loses entitlements immediately
  assert.equal(resolveEffectivePlan("xrv", "2026-12-23T23:59:59.000Z", now), "free");
  assert.equal(resolveEffectivePlan("xlv", "2026-12-23T23:59:59.000Z", now), "free");

  // boundary: expiry exactly now counts as expired
  assert.equal(resolveEffectivePlan("xlv", "2026-12-24T00:00:00.000Z", now), "free");

  // absent/blank expiry keeps a manually granted plan
  assert.equal(resolveEffectivePlan("xlv", null, now), "xlv");
  assert.equal(resolveEffectivePlan("xlv", undefined, now), "xlv");
  assert.equal(resolveEffectivePlan("xrv", "", now), "xrv");

  // corrupt timestamp fails closed
  assert.equal(resolveEffectivePlan("xrv", "bukan-tanggal", now), "free");

  // unknown plan strings never resolve to paid
  assert.equal(resolveEffectivePlan("pro", null, now), "free");
});

test("renderer includes floating watermark for swink.free and omits it for swink.xrv", () => {
  const doc = makeDoc(2);
  const freeHtml = renderPublicPage(doc, "djnova", "https://swink.my.id", { plan: "free" });
  const xrvHtml = renderPublicPage(doc, "djnova", "https://swink.my.id", { plan: "xrv" });
  assert.match(freeHtml, /class="wm"/);
  assert.doesNotMatch(xrvHtml, /class="wm"/);
});
