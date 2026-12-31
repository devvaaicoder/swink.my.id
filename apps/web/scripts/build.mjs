import { copyFileSync, cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { NICHES, ORIGIN } from "../.build/data.js";
import { renderLayout } from "../.build/layout.js";
import { getAllPages } from "../.build/pages.js";
import { renderPhoneMockup, CLASSIC_EXTRA_SECTIONS, PREVIEW_SCREEN_COUNTS } from "../.build/templates.js";
import { renderPublicPage, validatePageDoc, enforcePlanOnDoc, DJ_VISUAL_CSS } from "../../../packages/blocks/.build/index.js";

import { buildTemplateDemos } from "./demo-fixtures.mjs";

const webRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const distDir = join(webRoot, "dist");
const cssSrc = join(webRoot, "src", "styles.css");
const jsSrc = join(webRoot, "src", "client.js");

rmSync(distDir, { recursive: true, force: true });
mkdirSync(distDir, { recursive: true });
const builtCss=join(distDir,"styles.css");
writeFileSync(builtCss,readFileSync(cssSrc,"utf8")+"\n"+DJ_VISUAL_CSS+"\n");
copyFileSync(jsSrc, join(distDir, "client.js"));
// A new HTML deployment must not load older cached CSS or JS from an unchanged URL.
const fingerprint = (file) => createHash("sha256").update(readFileSync(file)).digest("hex").slice(0,16);
const cssFile = `styles.${fingerprint(builtCss)}.css`;
const jsFile = `client.${fingerprint(jsSrc)}.js`;
copyFileSync(builtCss,join(distDir,cssFile));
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
    doc.theme={...doc.theme,layout:"full",sectionShape:"soft",buttonShape:"rounded"};
    if(niche==="dj") doc.blocks.splice(1,0,{id:"demo-vinyl",type:"dj-showcase",title:"Midnight Frequency Vol.3",variant:"vinyl",items:[{title:"Demo mixtape"}]});
    doc.blocks.unshift({id:"demo-primary-links",type:"links",layout:"grid",items:labels.map((label,i)=>({label,url:ORIGIN+"/studio",featured:i===0}))});
    // Studio-authored section designs shown in the exact output preview, not only the device mock.
    const art=ORIGIN+"/assets/niche-"+niche+".svg";
    const section=(id,design,title,items,extra={})=>({id,type:"section",title,design,layout:"grid",items,...extra});
    if(niche==="dj"){
      doc.blocks.splice(2,0,section("demo-stage","stage-3d","Lineup & Mixtape",[{title:"DJ NOVA",desc:"Techno & house"},{title:"Midnight Frequency",desc:"58 menit · SoundCloud",imageUrl:art,imageMode:"cover"}]));
    }else if(niche==="gm"){
      const now=new Date(),at=new Date(now);at.setUTCHours(13,0,0,0);if(at<=now)at.setUTCDate(at.getUTCDate()+1);
      doc.blocks.splice(1,0,section("demo-countdown","countdown","Live berikutnya",[{title:"KAIZENPLAY",desc:"20.00 WIB · YouTube & Discord",imageUrl:art,imageMode:"cover"}],{countdownAt:at.toISOString()}));
      doc.blocks.push(section("demo-metrics","metrics","Jadwal & Komunitas",[{title:"20.00",desc:"Jam live"},{title:"Discord",desc:"Komunitas"}]));
    }else if(niche==="dev"){
      doc.blocks.push(section("demo-flowchart","flowchart","Arsitektur",[{title:"Web",desc:"Interface"},{title:"Edge",desc:"Routing"},{title:"API",desc:"Data"}]));
    }else{
      const content=niche==="apartment"?["Pilihan unit",["Studio City View","Unit siap huni"],["Stay","Durasi fleksibel"],["Transit","Jeda singkat"],["Fasilitas","Wi-Fi & dapur"],["Booking","Kontak pengelola"]]:niche==="sm"?["Katalog pilihan",["Lookbook","Afiliasi pilihan kreator"],["Reels","Video pendek"],["UGC","Kolaborasi"],["Review","Produk"],["Media Kit","Kontak brand"]]:["Merch & Membership",["Official Merch","Edisi perjalanan"],["Fan","Membership"],["Supporter","Komunitas"],["Video","Episode terbaru"],["Sponsor","Kontak channel"]];
      doc.blocks.push(section("demo-bento","bento",content[0],content.slice(1).map(([title,desc],i)=>({title,desc,...(i===0?{imageUrl:art,imageMode:"cover"}:{})}))));
    }
    // A full-mode document begins with the profile+links screen, then one
    // rendered block per screen. Select a real contact block where available.
    const [profileLinks,...contentBlocks]=doc.blocks;
    const footerBlock=contentBlocks.findLast(block=>block.type==="media-kit"||block.type==="links");
    const footer=footerBlock||section("preview-contact","cards",niche==="apartment"?"Kontak Pengelola":"Kontak Kreator",[{title:"Konfirmasi melalui profil",desc:"Gunakan tautan resmi untuk pertanyaan dan kerja sama."}]);
    const curated=CLASSIC_EXTRA_SECTIONS[niche].map((entry,i)=>section(
      "preview-extra-"+i,entry.layout==="horizontal"?"horizontal":"cards",entry.title,
      entry.items.map(([title,desc],j)=>({title,desc,...(entry.image&&j===0?{imageUrl:art,imageMode:"cover"}:{})})),
      {layout:entry.layout==="grid"?"grid":"list"}
    ));
    const middle=[...contentBlocks.filter(block=>block!==footerBlock),...curated];
    const previewNow=Date.now();
    for(const count of PREVIEW_SCREEN_COUNTS) {
      const plan=count===3?"free":count===7?"xrv":"xlv";
      const slug=page.path.slice(1)+(count===7?"":"/"+count);
      const tierDoc={...doc,blocks:[profileLinks,...middle.slice(0,count-2),footer]};
      if(tierDoc.blocks.length!==count||!validatePageDoc(tierDoc)||(plan!=="free"&&!enforcePlanOnDoc(tierDoc,plan).ok))throw Error("Invalid renderer sample: "+slug);
      const switcher='<nav aria-label="Jumlah layar demo">'+PREVIEW_SCREEN_COUNTS.map(n=>'<a href="/preview/'+niche+(n===7?'':'/'+n)+'"'+(n===count?' aria-current="page"':'')+'>'+n+' layar</a>').join("")+'</nav>';
      let rendered=renderPublicPage(tierDoc,slug,ORIGIN,{plan,preview:"sample",now:previewNow});
      if(count!==7){
        rendered=rendered.replace(/href="\/preview\/(dj|dev|yt|sm|gm|apartment)"/g,(_,key)=>'href="/preview/'+key+'/'+count+'"');
        rendered=rendered.replace('href="/studio?plan=xrv&amp;niche=','href="/studio?plan='+plan+'&amp;niche=');
      }
      rendered=rendered.replace('<fieldset class="preview-widths">',switcher+'<fieldset class="preview-widths">');
      if(count===7){
        html=rendered;
        const framePath=join(dirname(outPath),"device","index.html");
        mkdirSync(dirname(framePath),{recursive:true});
        writeFileSync(framePath,renderPublicPage(tierDoc,slug,ORIGIN,{plan,preview:"device",now:previewNow}),"utf8");
      }else{
        const tierPath=join(distDir,slug,"index.html");
        mkdirSync(dirname(tierPath),{recursive:true});
        writeFileSync(tierPath,rendered,"utf8");
      }
    }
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
