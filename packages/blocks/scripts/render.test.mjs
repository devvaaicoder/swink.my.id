import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { renderPublicPage, validatePageDoc } from "../.build/index.js";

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
