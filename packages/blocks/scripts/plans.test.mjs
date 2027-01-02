import test from "node:test";
import assert from "node:assert/strict";
import { enforcePlanOnDoc, normalizePlan, PLAN_ENTITLEMENTS, renderPublicPage, resolveEffectivePlan, countPagePhotos, collectPageAssetIds } from "../.build/index.js";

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
  assert.equal(enforcePlanOnDoc(makeDoc(3), "free").ok, false);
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
  assert.equal(resolveEffectivePlan("xrv", "2026-12-24 00:00:01", now), "xrv");
  assert.equal(resolveEffectivePlan("xrv", "2026-12-24 00:00:00", now), "free");
  assert.equal(resolveEffectivePlan("xrv", "2026-12-24T00:00:01", now), "free");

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

test("Free excludes paid landing elements, visual styles, and images", () => {
  const doc = makeDoc(1);
  doc.blocks = [{id:"hero",type:"landing",variant:"lp-hero",items:[]},{id:"faq",type:"landing",variant:"lp-faq",items:[]}];
  assert.equal(enforcePlanOnDoc(doc,"free").ok,false);
  assert.equal(enforcePlanOnDoc(doc,"xrv").ok,true);
  doc.blocks.push({id:"prices",type:"landing",variant:"lp-pricing",items:[]});
  assert.equal(enforcePlanOnDoc(doc,"xrv").ok,false);
  assert.equal(enforcePlanOnDoc(doc,"xlv").ok,true);
  doc.blocks = [{id:"a",type:"links",items:[{label:"a",url:"https://example.com",style:{border:{color:"#123456",width:2}}}]}];
  assert.equal(enforcePlanOnDoc(doc,"xrv").ok,true);
  doc.blocks[0].items[0].style.border.radius=12;
  assert.equal(enforcePlanOnDoc(doc,"xrv").ok,false);
  assert.equal(enforcePlanOnDoc(doc,"xlv").ok,true);
  doc.theme.font="mono";
  assert.equal(enforcePlanOnDoc(doc,"xrv").ok,false);
  doc.theme.font=undefined;
  doc.profile.avatarAssetId="avatar_1";
  doc.profile.coverAssetId="cover_1";
  doc.theme.backgroundAssetId="bg_1";
  const photos=Array.from({length:22},()=>({assetId:"album/my-photo.webp"}));
  doc.blocks=[{id:"photos",type:"photos",items:photos}];
  assert.equal(countPagePhotos(doc),25);
  assert.equal(enforcePlanOnDoc(doc,"xrv").ok,true);
  assert.deepEqual(collectPageAssetIds(doc),["avatar_1","cover_1","bg_1","album/my-photo.webp"]);
  doc.blocks.push({id:"cards",type:"section",items:[{title:"One",imageUrl:"https://swink.my.id/media/my-page/test.webp"}]});
  assert.equal(countPagePhotos(doc),26);
  assert.equal(enforcePlanOnDoc(doc,"xrv").ok,false);
  assert.equal(enforcePlanOnDoc(doc,"xlv").ok,true);
  assert.ok(collectPageAssetIds(doc).includes("my-page/test.webp"));
  doc.blocks[1].items[0].imageUrl="https://mycreator.fork.example/media/abc/def.webp";
  assert.ok(collectPageAssetIds(doc,["https://fork.example","https://alias.example"]).includes("abc/def.webp"));
  assert.ok(!collectPageAssetIds(doc).includes("abc/def.webp"));
  doc.blocks[1].items[0].imageUrl="https://profile.swink.my.id./media/abc/def.webp";
  assert.ok(collectPageAssetIds(doc).includes("abc/def.webp"));
  doc.blocks[0].items.push(...Array.from({length:25},()=>({url:"https://example.com/p.jpg"})));
  assert.equal(countPagePhotos(doc),51);
  assert.equal(enforcePlanOnDoc(doc,"xlv").ok,false);
  assert.equal(PLAN_ENTITLEMENTS.free.maxStagesPerAccount,1);
  assert.equal(PLAN_ENTITLEMENTS.xrv.mediaBytes,5000000);
  assert.equal(PLAN_ENTITLEMENTS.xlv.mediaBytes,15000000);
});

test("paid full-page renderer groups profile and primary links without editor labels or branding",()=>{
 const doc=makeDoc(1);
 doc.theme.layout="full";
 doc.blocks.unshift({id:"links-main",type:"links",items:[{label:"Contact me",url:"https://example.com/contact"}]});
 for(const plan of ["xrv","xlv"]){
  for(const preview of [undefined,"draft","sample","device"]){
   const html=renderPublicPage(doc,"sample","https://swink.my.id",{plan,preview});
   assert.match(html,/<header class="profile-head">[\s\S]*?<div class="profile-links">[\s\S]*?Contact me[\s\S]*?<\/header>/);
   const canvas=html.split('<div class="page-viewport">')[1];
   assert.equal((canvas.match(/Contact me/g)||[]).length,1);
   assert.doesNotMatch(canvas,/class="wm"|powered quietly|Layar \d|swink\.my\.id\/sample<\/a>/i);
   if(preview)assert.doesNotMatch(canvas,/href="https:\/\/example\.com\/contact"/);
  }
 }
 doc.theme.layout="flow";
 assert.doesNotMatch(renderPublicPage(doc,"sample","https://swink.my.id",{plan:"xlv"}),/class="profile-links"/);
});

test("Free three-screen manual document requires free template and fixed basic screen settings",()=>{
 const doc={version:1,niche:"dj",profile:{name:"Manual"},theme:{preset:"neon",template:"free-grid",layout:"full",surface:"abstract"},blocks:[{id:"links",type:"links",items:[{label:"Link",url:"https://example.invalid"}]},{id:"one",type:"section",design:"cards",items:[{title:"One"}]},{id:"two",type:"section",design:"bento",items:[{title:"Two"}]}]};
 assert.equal(enforcePlanOnDoc(doc,"free").ok,true);
 assert.equal(PLAN_ENTITLEMENTS.free.canUseAIBuilder,false);
 assert.equal(PLAN_ENTITLEMENTS.free.canUsePaidFeatures,false);
 assert.equal(PLAN_ENTITLEMENTS.free.maxStagesPerAccount,1);
 assert.match(renderPublicPage(doc,"manual","https://swink.my.id",{plan:"free"}),/class="wm"/);
 for(const theme of [{...doc.theme,layout:"flow"},{...doc.theme,font:"mono"},{...doc.theme,template:"xrv-pastel"},{...doc.theme,surface:"doodle"}])assert.equal(enforcePlanOnDoc({...doc,theme},"free").ok,false);
});
