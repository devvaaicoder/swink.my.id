import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const webRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const distDir = join(webRoot, "dist");

const EXPECTED_ROUTES = [
  "/",
  "/template",
  "/template/dj",
  "/template/developer",
  "/template/youtube",
  "/template/tiktok-instagram",
  "/template/gaming",
  "/fitur",
  "/studio",
  "/dashboard",
  "/panduan",
  "/artikel",
  "/harga",
  "/daftar",
  "/privasi",
  "/ketentuan",
  "/lapor"
];

function htmlPath(route) {
  return route === "/" ? join(distDir, "index.html") : join(distDir, route.slice(1), "index.html");
}

test("R1.1 + R1.3: all routes exist with SSR content and SEO meta", () => {
  for (const route of EXPECTED_ROUTES) {
    const file = htmlPath(route);
    assert.ok(existsSync(file), `missing ${route}`);
    const html = readFileSync(file, "utf8");
    assert.match(html, /<h1>.+<\/h1>/, `${route} missing h1`);
    assert.match(html, /<title>.+\| Swink<\/title>/, `${route} missing title`);
    assert.match(html, /<meta name="description" content="[^"]+">/, `${route} missing description`);
    assert.match(html, /<link rel="canonical" href="https:\/\/swink\.my\.id/, `${route} missing canonical`);
    assert.match(html, /<meta property="og:title"/, `${route} missing og:title`);
    assert.match(html, /<meta property="og:image" content="https:\/\/swink\.my\.id\/og-image\.png">/, `${route} missing og:image`);
    assert.match(html, /<meta name="twitter:card" content="summary_large_image">/, `${route} missing twitter:card`);
    assert.match(html, /<link rel="icon" href="\/favicon\.svg"/, `${route} missing favicon.svg`);
    if (route === "/daftar" || route === "/studio" || route === "/dashboard" || route === "/lapor") {
      assert.match(html, /<meta name="robots" content="noindex">/, `${route} must be noindex`);
    } else {
      assert.doesNotMatch(html, /<meta name="robots" content="noindex">/, `${route} should be indexable`);
    }
  }

  const sitemap = readFileSync(join(distDir, "sitemap-marketing.xml"), "utf8");
  assert.match(sitemap, /https:\/\/swink\.my\.id\/template\/dj/);
  assert.doesNotMatch(sitemap, /\/daftar</, "noindex route must not be in sitemap");

  const robots = readFileSync(join(distDir, "robots.txt"), "utf8");
  assert.match(robots, /Sitemap: https:\/\/swink\.my\.id\/sitemap\.xml/);
  assert.match(robots, /User-agent: GPTBot/);
  assert.match(readFileSync(join(distDir, "llms.txt"), "utf8"), /Swink/);
  assert.match(readFileSync(join(distDir, "ai.txt"), "utf8"), /Sitemap/);
  for (const asset of ["favicon.svg", "favicon-32.png", "apple-touch-icon.png", "og-image.png", "site.webmanifest"]) {
    assert.ok(existsSync(join(distDir, asset)), `missing SEO asset ${asset}`);
  }
});

test("R1.2 + R1.4 + R1.5: no CDN, no internal vendor terms, lite mode, under 100 KB gzipped", () => {
  const css = readFileSync(join(distDir, "styles.css"), "utf8");
  assert.match(css, /\.lite\b/, "missing lite mode styles");
  assert.match(css, /prefers-reduced-motion/, "missing reduced motion rule");

  const forbidden = /\b(R2|D1|Cloudflare|Elixir)\b/i;
  for (const route of EXPECTED_ROUTES) {
    const html = readFileSync(htmlPath(route), "utf8");
    assert.doesNotMatch(html, /cdn\.tailwindcss\.com/, `${route} must not load Tailwind CDN`);
    assert.doesNotMatch(html, /fonts\.googleapis\.com/, `${route} must not load Google Fonts`);
    assert.doesNotMatch(html, forbidden, `${route} contains internal vendor term`);

    const gzBytes = gzipSync(html + css).length;
    assert.ok(gzBytes < 100 * 1024, `${route} gzipped HTML+CSS (${gzBytes} B) exceeds 100 KB`);
  }
});
