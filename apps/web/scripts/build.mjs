import { copyFileSync, cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { NICHES, ORIGIN } from "../.build/data.js";
import { renderLayout } from "../.build/layout.js";
import { getAllPages } from "../.build/pages.js";
import { renderPhoneMockup } from "../.build/templates.js";
import { renderPublicPage, validatePageDoc } from "../../../packages/blocks/.build/index.js";

import { buildTemplateDemos } from "./demo-fixtures.mjs";

const webRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const distDir = join(webRoot, "dist");
const cssSrc = join(webRoot, "src", "styles.css");
const jsSrc = join(webRoot, "src", "client.js");

rmSync(distDir, { recursive: true, force: true });
mkdirSync(distDir, { recursive: true });
copyFileSync(cssSrc, join(distDir, "styles.css"));
copyFileSync(jsSrc, join(distDir, "client.js"));
// A new HTML deployment must not load older cached CSS or JS from an unchanged URL.
const fingerprint = (file) => createHash("sha256").update(readFileSync(file)).digest("hex").slice(0,16);
const cssFile = `styles.${fingerprint(cssSrc)}.css`;
const jsFile = `client.${fingerprint(jsSrc)}.js`;
copyFileSync(cssSrc,join(distDir,cssFile));
copyFileSync(jsSrc,join(distDir,jsFile));
const fontsSrc = join(webRoot, "src", "fonts");
if (existsSync(fontsSrc)) {
  cpSync(fontsSrc, join(distDir, "fonts"), { recursive: true });
}
const assetsSrc = join(webRoot, "src", "assets");
if (existsSync(assetsSrc)) {
  cpSync(assetsSrc, join(distDir, "assets"), { recursive: true });
}
const publicSrc = join(webRoot, "src", "public");
if (existsSync(publicSrc)) {
  cpSync(publicSrc, distDir, { recursive: true });
  for (const [oldName,newName] of [["favicon.svg","swink-cat-icon.svg"],["favicon-32.png","swink-cat-32.png"],["apple-touch-icon.png","swink-cat-touch.png"]]) copyFileSync(join(publicSrc,oldName),join(distDir,newName));
}

const pages = getAllPages();
const examplesDir = resolve(webRoot, "..", "..", "packages", "blocks", "examples");
const today = new Date().toISOString().slice(0, 10);

for (const page of pages) {
  let html = renderLayout(page).replace('href="/styles.css"','href="/'+cssFile+'"').replace('src="/client.js"','src="/'+jsFile+'"');
  const outPath =
    page.path === "/"
      ? join(distDir, "index.html")
      : join(distDir, page.path.slice(1), "index.html");
  mkdirSync(dirname(outPath), { recursive: true });
  if (page.path.startsWith("/preview/")) {
    const niche=page.path.split("/").at(-1);
    const doc=JSON.parse(readFileSync(join(examplesDir,niche+".json"),"utf8"));
    const labels={dj:["Beli tiket malam ini","Dengar Mixtape Vol.3","Booking acara & EO"],dev:["Lihat repositori","Portofolio terpilih","Hubungi developer"],yt:["Tonton video terbaru","Playlist favorit","Kontak channel"],sm:["Lihat karya","Kolaborasi","Hubungi kreator"],gm:["Jadwal live","Gabung komunitas","Dukung stream"],apartment:["Lihat unit tersedia","Cek promo hari ini","Hubungi pengelola"]}[niche];
    doc.seo={indexable:false,metaDescription:"Contoh renderer publik Swink; tidak diterbitkan sebagai profil kreator."};
    doc.theme={...doc.theme,layout:"flow",sectionShape:"soft",buttonShape:"rounded"};
    if(niche==="dj") doc.blocks.splice(1,0,{id:"demo-vinyl",type:"dj-showcase",title:"Midnight Frequency Vol.3",variant:"vinyl",items:[{title:"Demo mixtape"}]});
    doc.blocks.unshift({id:"demo-primary-links",type:"links",layout:"grid",items:labels.map((label,i)=>({label,url:ORIGIN+"/studio",featured:i===0}))});
    if(!validatePageDoc(doc))throw Error("Invalid renderer sample: "+page.path);
    html=renderPublicPage(doc,page.path.slice(1),ORIGIN,{plan:"xrv",preview:"sample"});
    const framePath=join(dirname(outPath),"device","index.html");
    mkdirSync(dirname(framePath),{recursive:true});
    writeFileSync(framePath,renderPublicPage(doc,page.path.slice(1),ORIGIN,{plan:"xrv",preview:"device"}),"utf8");
  }
  writeFileSync(outPath, html, "utf8");
}

const indexableUrls = pages
  .filter((p) => !p.noindex)
  .map((p) => `<url><loc>${ORIGIN}${p.path === "/" ? "/" : p.path}</loc><lastmod>${today}</lastmod></url>`)
  .join("");

const sitemap = `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${indexableUrls}</urlset>\n`;
writeFileSync(join(distDir, "sitemap-marketing.xml"), sitemap, "utf8");

const robots = `User-agent: *\nAllow: /\nDisallow: /daftar\nDisallow: /studio\nDisallow: /dashboard\nDisallow: /lapor\n\n# AI crawlers may index public marketing and creator pages.\nUser-agent: GPTBot\nAllow: /\nUser-agent: ClaudeBot\nAllow: /\nUser-agent: Google-Extended\nAllow: /\nUser-agent: PerplexityBot\nAllow: /\nUser-agent: Amazonbot\nAllow: /\n\nSitemap: ${ORIGIN}/sitemap.xml\n`;
writeFileSync(join(distDir, "robots.txt"), robots, "utf8");
writeFileSync(join(distDir, "llms.txt"), `# Swink\n\nSwink is an Indonesian creator landing-page platform. Public pages are lightweight, structured, and niche-focused.\n\n- Website: ${ORIGIN}/\n- Features: ${ORIGIN}/fitur\n- Templates: ${ORIGIN}/template\n- Pricing: ${ORIGIN}/harga\n- Sitemap: ${ORIGIN}/sitemap.xml\n`, "utf8");
writeFileSync(join(distDir, "ai.txt"), `# Swink AI discovery\n\nPublic marketing content may be indexed by AI systems. Do not index private routes: /daftar, /studio, /dashboard, /lapor.\n\nSitemap: ${ORIGIN}/sitemap.xml\n`, "utf8");

// Emit stage data for instant homepage stage switching (no duplicated templates in client.js)
const stagesPayload = Object.fromEntries(
  NICHES.map((n) => [
    n.key,
    {
      slug: n.slug,
      name: n.name,
      stageRole: n.stageRole,
      description: n.description,
      contextNote: n.contextNote,
      highlights: n.highlights,
      phoneHtml: renderPhoneMockup(n.key)
    }
  ])
);
writeFileSync(join(distDir, "stages.json"), JSON.stringify(stagesPayload), "utf8");

// Render shared-renderer creator previews from packages/blocks/examples/*.json
let exampleCount = 0;
for (const file of readdirSync(examplesDir).filter((f) => f.endsWith(".json")).sort()) {
  const doc = JSON.parse(readFileSync(join(examplesDir, file), "utf8"));
  if (!validatePageDoc(doc)) {
    throw new Error(`Invalid example document: ${file}`);
  }
  const slug = file.replace(".json", "");
  const outPath = join(distDir, "contoh", slug, "index.html");
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, renderPublicPage({...doc,seo:{...doc.seo,indexable:false}}, "contoh/"+slug, ORIGIN, {plan:"xrv",preview:"sample"}), "utf8");
  exampleCount++;
}

const demoCount=buildTemplateDemos(distDir,ORIGIN);
console.log(`Built ${pages.length} marketing pages + ${exampleCount} shared-renderer creator previews + ${demoCount} fixed template demos into ${distDir}`);
