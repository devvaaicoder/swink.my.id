import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { createHash } from "node:crypto";
import { renderPublicPage, validatePageDoc, normalizeSocialUrl, parseVideoEmbed, AUTOPLAY_SCRIPT_HASH } from "../.build/index.js";

const blocksDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const examplesDir = join(blocksDir, "examples");

test("shared renderer renders all 5 niche examples safely under 100 KB gzipped", () => {
  const files = readdirSync(examplesDir).filter((f) => f.endsWith(".json")).sort();
  assert.ok(files.length >= 5);

  for (const file of files) {
    const doc = JSON.parse(readFileSync(join(examplesDir, file), "utf8"));
    assert.equal(validatePageDoc(doc), true, `${file} failed runtime validation`);

    const slug = file.replace(".json", "");
    const html = renderPublicPage(doc, slug, "https://swink.my.id");
    assert.match(html, /<h1>.+<\/h1>/);
    assert.match(html, /application\/ld\+json/);
    assert.match(html, /"@type":"ProfilePage"/);
    if (slug === "dj") {
      assert.match(html, /"@type":"Event"/);
    }
    if (slug === "sm") {
      assert.match(html, /rel="sponsored nofollow noopener"/);
    }
    assert.ok(gzipSync(html).length < 100 * 1024, `${file} exceeds 100 KB gzipped`);
  }
});

test("shared renderer escapes XSS in user profile and rejects invalid docs", () => {
  const malicious = {
    version: 1,
    niche: "dev",
    profile: { name: "<script>alert(1)</script>", bio: '"><img src=x onerror=alert(1)>' },
    theme: { preset: "dark" },
    blocks: []
  };
  assert.equal(validatePageDoc(malicious), true);
  const html = renderPublicPage(malicious, "xss", "https://swink.my.id");
  assert.doesNotMatch(html, /<script>alert/);
  assert.match(html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);

  assert.equal(validatePageDoc({ version: 2 }), false);
  assert.equal(validatePageDoc({
    ...malicious,
    blocks: [{ id: "same", type: "links", items: [] }, { id: "same", type: "links", items: [] }]
  }), false);
  assert.equal(
    validatePageDoc({
      version: 1,
      niche: "dev",
      profile: { name: "Ok" },
      theme: { preset: "dark" },
      blocks: [{ id: "bad", type: "links", items: [{ label: "x", url: "javascript:alert(1)" }] }]
    }),
    false
  );
});

test("shared renderer filters scheduled links by showFrom/showUntil and includes report link", () => {
  const doc = {
    version: 1,
    niche: "dj",
    profile: { name: "DJ Nova" },
    theme: { preset: "neon" },
    blocks: [
      {
        id: "sched",
        type: "links",
        items: [
          { label: "Active", url: "https://example.com/active", showFrom: "2026-12-01T00:00:00Z", showUntil: "2026-12-31T00:00:00Z" },
          { label: "Expired", url: "https://example.com/old", showUntil: "2026-11-01T00:00:00Z" },
          { label: "Upcoming", url: "https://example.com/next", showFrom: "2027-01-01T00:00:00Z" }
        ]
      }
    ]
  };
  const html = renderPublicPage(doc, "djnova", "https://swink.my.id", {
    now: Date.parse("2026-12-10T00:00:00Z")
  });
  assert.match(html, /Active/);
  assert.doesNotMatch(html, /Expired/);
  assert.doesNotMatch(html, /Upcoming/);
  assert.match(html, /\/lapor\?slug=djnova/);
});

test("shared renderer renders hero landing items beyond the first three", () => {
  const doc = {
    version: 1,
    niche: "dev",
    profile: { name: "Hero Test" },
    theme: { preset: "dark" },
    blocks: [
      {
        id: "land-1",
        type: "landing",
        variant: "lp-hero",
        items: [
          { title: "Satu", desc: "utama" },
          { title: "Dua" },
          { title: "Tiga" },
          { title: "Empat", desc: "keempat" },
          { title: "Lima" }
        ]
      }
    ]
  };
  assert.equal(validatePageDoc(doc), true);
  const html = renderPublicPage(doc, "hero", "https://swink.my.id");
  for (const label of ["Satu", "Dua", "Tiga", "Empat", "Lima"]) {
    assert.match(html, new RegExp(label), `${label} missing from hero output`);
  }
  assert.match(html, /class="lpgrid"/);
  assert.match(html, /keempat/);
});

test("shared renderer omits hero grid when there are only three items", () => {
  const doc = {
    version: 1,
    niche: "dev",
    profile: { name: "Hero Three" },
    theme: { preset: "dark" },
    blocks: [{ id: "land-2", type: "landing", variant: "lp-hero", items: [{ title: "A" }, { title: "B" }, { title: "C" }] }]
  };
  const html = renderPublicPage(doc, "hero3", "https://swink.my.id");
  assert.doesNotMatch(html, /class="lpgrid"/);
});

test("safe official player URLs, visible autoplay and no automatic playback in lite mode", () => {
  const youtube="https://youtu.be/A1b2C3d4E5F";
  const tiktok="https://www.tiktok.com/@fixture/video/1234567890123456789";
  assert.equal(parseVideoEmbed(youtube)?.provider,"youtube");
  assert.equal(parseVideoEmbed(tiktok)?.provider,"tiktok");
  for(const bad of ["https://youtube.com.evil.test/watch?v=A1b2C3d4E5F","https://youtube.com@evil.test/watch?v=A1b2C3d4E5F","https://www.tiktok.com@evil.test/@fixture/video/1234567890123456789","https://vm.tiktok.com/short","javascript:alert(1)","https://www.youtube.com/watch?v=A1b2C3d4E5F&v=wrong"]) assert.equal(parseVideoEmbed(bad),null);
  const doc={version:1,niche:"dj",profile:{name:"Fixture"},theme:{preset:"dark"},blocks:[{id:"yt",type:"video",url:youtube},{id:"tt",type:"video",url:tiktok}]};
  assert.equal(validatePageDoc(doc),true);
  let html=renderPublicPage(doc,"demo","https://swink.my.id",{plan:"xrv"});
  assert.equal((html.match(/data-sw-autoplay="/g)||[]).length,1);
  assert.match(html,/youtube-nocookie\.com\/embed\/A1b2C3d4E5F\?autoplay=1&amp;mute=1/);
  assert.match(html,/src="https:\/\/www.tiktok.com\/player\/v1\/1234567890123456789\?autoplay=0&amp;muted=0"/);
  assert.match(html,/threshold:\[0,\.51,1\]/);
  const script=html.match(/<script>(.+)<\/script>/)?.[1];
  assert.equal("sha256-"+createHash("sha256").update(script).digest("base64"),AUTOPLAY_SCRIPT_HASH);
  assert.match(html,/Buka di YouTube/);
  assert.match(html,/Buka di TikTok/);
  doc.theme.lite=true;
  html=renderPublicPage(doc,"demo","https://swink.my.id",{plan:"xrv"});
  assert.doesNotMatch(html,/data-sw-autoplay=/);
  assert.match(html,/autoplay=0&amp;mute=0/);
});

test("social handles, grid links and bounded styles/photos render safely", () => {
  for(const [key,value,expected] of [
    ["ig","instagram.com/contohjawa","https://instagram.com/contohjawa"],
    ["x","contohjawa","https://x.com/contohjawa"],
    ["tt","@contohjawa","https://www.tiktok.com/@contohjawa"],
    ["line","@fixture","https://line.me/R/ti/p/%40fixture"],
    ["wa","+621234567890","https://wa.me/621234567890"],
    ["threads","contohjawa","https://www.threads.com/@contohjawa"],
    ["wechat","fixture123",null],
    ["ig","https://evil.example/fixture",null]
  ]) assert.equal(normalizeSocialUrl(key,value),expected);
  const doc={version:1,niche:"apartment",profile:{name:"Fixture",socials:{ig:"contohjawa",wechat:"fixture123"}},theme:{preset:"dark",canvas:"aurora",font:"mono",backgroundAssetId:"fixture/bg.webp"},blocks:[
    {id:"links",type:"links",layout:"grid",style:{border:{color:"#abc123",width:2,radius:12}},items:[{label:"Example",url:"https://example.com",style:{glass:false,border:{width:1}}}]},
    {id:"photos",type:"photos",items:[{assetId:"fixture/photo.webp"},{url:"https://example.com/p.jpg",alt:"<unsafe>"}]},
    {id:"tiles",type:"section",layout:"grid",title:"Details",items:[{title:"Tile",imageUrl:"https://example.com/tile.jpg",desc:"A tile",url:"https://example.com"}]}
  ]};
  assert.equal(validatePageDoc(doc),true);
  const html=renderPublicPage(doc,"demo","https://swink.my.id",{plan:"xlv"});
  assert.match(html,/link-grid" style="border-color:#abc123;border-style:solid;border-width:2px;border-radius:12px/);
  assert.match(html,/class="page-background" src="https:\/\/swink.my.id\/media\/fixture\/bg.webp"/);
  assert.match(html,/photo-grid/);
  assert.match(html,/alt="&lt;unsafe&gt;" width="640" height="480" loading="lazy"/);
  assert.match(html,/WeChat: fixture123/);
  assert.match(html,/href="https:\/\/www.instagram.com\/contohjawa"/);
  const bad=structuredClone(doc);bad.blocks[0].style.border.color="red; background:url(https://evil.example)";
  assert.equal(validatePageDoc(bad),false);
  bad.blocks[0].style=undefined;bad.blocks[1].items[0].assetId="../x";
  assert.equal(validatePageDoc(bad),false);
});
