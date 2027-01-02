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
function assertRendererScreenCount(html,count,route) {
  assert.match(html,/<html[^>]*class="[^"]*layout-full/,route);
  const screenBody=html.match(/<div class="page-sections">([\s\S]*?)<\/main>/)?.[1];
  assert.ok(screenBody,route+" missing rendered sections");
  assert.equal((screenBody.match(/<section class="blk(?: |")/g)||[]).length + 1,count,route);
  assert.equal((html.match(/<header class="profile-head">/g)||[]).length,1,route+" profile");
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
    assert.match(html, /<link rel="icon" href="\/swink-cat-icon\.svg"/, `${route} missing favicon.svg`);
    assert.equal((html.match(/src="\/brand-mark\.svg"/g)||[]).length, 3, `${route} missing shared logo in header/sidebar/footer`);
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
  for (const asset of ["brand-mark.svg", "favicon.svg", "favicon-32.png", "apple-touch-icon.png", "swink-cat-icon.svg", "swink-cat-32.png", "swink-cat-touch.png", "og-image.png", "site.webmanifest"]) {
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

test("Free marketing demo never exposes an active editor on initial render", () => {
  const html = readFileSync(htmlPath("/studio"), "utf8");
  const js = readFileSync(join(distDir, "client.js"), "utf8");
  assert.match(html, /id="studioEditor" hidden inert/);
  assert.match(html, /data-demo-plan="xrv">XRV · 7 layar/);
  assert.match(html, /data-demo-plan="xlv">XLV · 10 layar/);
  assert.match(html, /id="demoNiche"/);
  assert.match(html, /<option value="apartment">/);
  assert.equal((html.match(/data-wizard-panel="[0-5]"/g) || []).length, 6);
  assert.doesNotMatch(html, /data-plan="(?:xrv|xlv)"/);
  assert.match(js, /plan: "free", \/\/ never derived from preview\/query string/);
  assert.match(js, /const plan = data\?\.user\?\.plan/);
  assert.match(js, /if \(!requireEditor\(\) \|\| wizardStep !== 5\) return/);
  const harga = readFileSync(htmlPath("/harga"), "utf8");
  assert.match(harga, /25 foto per halaman, total media akun 5 MB/);
  assert.match(harga, /50 foto per halaman, total media akun 15 MB/);
  assert.match(harga, /Satu link-in-bio publik · maksimal 3 layar/);
});

test("Phase2 template collections and streamed niche media remain behind the verified editor",()=>{
  const html=readFileSync(htmlPath("/studio"),"utf8"),js=readFileSync(join(distDir,"client.js"),"utf8");
  assert.match(html,/data-demo-plan="free">Free · 3 layar/);
  for(const id of ["free-portrait","free-stack","free-grid","xrv-pastel","xrv-clay","xrv-matte","xrv-abstract","xrv-doodle","xlv-atelier","xlv-mosaic","xlv-gallery","xlv-editorial","xlv-arcade"])assert.match(js,new RegExp(id));
  assert.match(html,/id="djLogo" type="file" accept="image\/png"/);
  assert.match(js,/if\(!requireEditor\(\)\|\|!nicheMediaAllowed\(\)\|\|!streamEnabled\)/);
  assert.match(js,/api\/media\/capabilities/);
  assert.match(js,/api\/media\/stream/);
  for(const t of ["dj-showcase","gig-schedule","apartment-catalog","media"])assert.match(js,new RegExp('type:"'+t+'"'));
});

test("all 125 immutable renderer demos have exact screen counts, are noindex and have no editor or media requests",()=>{
  const ids=["free-portrait","free-stack","free-grid","xrv-pastel","xrv-clay","xrv-matte","xrv-abstract","xrv-doodle","xlv-atelier","xlv-mosaic","xlv-gallery","xlv-editorial","xlv-arcade"];
  const niches=["dj","dev","yt","sm","gm","apartment"];
  const paths=ids.flatMap(id=>niches.map(n=>"/demo/"+id+"/"+n)).concat(["vinyl","cassette","deck","waveform","sleeve"].map(v=>"/demo/dj/"+v));
  paths.push(...niches.flatMap(n=>["/demo/xrv-niche-"+n+"/"+n,"/demo/xrv-niche-"+n+"/"+n+"/xlv"]));
  paths.push(...ids.filter(id=>id.startsWith("xrv-")).flatMap(id=>niches.map(n=>"/demo/"+id+"/"+n+"/xlv")));
  assert.equal(paths.length,125);
  for(const path of paths){
     const html=readFileSync(htmlPath(path),"utf8");
     assert.match(html, /name="robots" content="noindex"/);
     assert.match(html, /Pratinjau .*konte[nN] fiktif/);
     assert.doesNotMatch(html, /<iframe|<(?:audio|video)\b|<form|\/api\/media\/stream|studioEditor/);
     assert.ok(gzipSync(html).length < 100*1024);
     const count=path.endsWith("/xlv")||path.startsWith("/demo/xlv-")||path.startsWith("/demo/dj/")?10:path.startsWith("/demo/free-")?3:7;
     assertRendererScreenCount(html,count,path);
  }
  const studio=readFileSync(htmlPath("/studio"),"utf8");
  assert.match(studio,/id="demoFullLink"/);
  assert.doesNotMatch(readFileSync(join(distDir,"sitemap-marketing.xml"),"utf8"),/\/demo\//);
});

test("Login gate replaces fake local registration and AI requires explicit action",()=>{
  const studio=readFileSync(htmlPath("/studio"),"utf8"),reg=readFileSync(htmlPath("/daftar"),"utf8"),js=readFileSync(join(distDir,"client.js"),"utf8");
  assert.match(studio,/class="studio-auth-gate"/);
  assert.match(reg,/id="googleBtn"/);assert.doesNotMatch(reg,/id="go"|Google <span class="st">Rencana/);
  assert.match(studio,/id="aiAskBtn"/);assert.match(studio,/id="aiBioOptions"/);
  assert.match(js,/fetch\("\/ai\/suggest"/);assert.match(js,/if \(!requireEditor\(\)\) return/);
  assert.match(js,/tidak dikirim ke model/);
});

test("dashboard keeps operator and payment controls guarded until real server status",()=>{
  const html=readFileSync(htmlPath("/dashboard"),"utf8"),js=readFileSync(join(distDir,"client.js"),"utf8");
  assert.match(html,/id="dashDevBtn" hidden/);
  assert.match(html,/data-upgrade="xrv" disabled/);
  assert.match(html,/data-upgrade="xlv" disabled/);
  assert.doesNotMatch(html,/Mode Sandbox aktif/);
  assert.match(js,/data\.role === "developer"/);
  assert.match(js,/\/api\/billing\/capabilities/);
});

test("Responsive sidebar has six niches, current route semantics, SVG controls and focus-contained mobile drawer",()=>{
 const html=readFileSync(htmlPath("/template/apartment"),"utf8");
 const js=readFileSync(join(distDir,"client.js"),"utf8");
 const css=readFileSync(join(distDir,"styles.css"),"utf8");
 const sidebar=html.slice(html.indexOf('<aside class="sidebar"'),html.indexOf('<div class="content">'));
 assert.equal((sidebar.match(/class="sb-chip(?: on)?"/g)||[]).length,6);
 assert.match(sidebar,/href="\/template\/apartment" aria-current="page"><svg/);
 assert.match(html,/aria-label="Navigasi 6 panggung niche"/);
 assert.match(html,/class="pm-close"[^>]*><svg|id="sbClose"[^>]*><svg/);
 assert.match(sidebar,/id="themeBtn"[^>]*><svg/);
 assert.match(sidebar,/id="lt"[^>]*><svg/);
 assert.match(js,/aria-modal/);assert.match(js,/e.key==="Escape"&&drawerOpen\(\)/);
 assert.match(js,/document.activeElement===last/);
 assert.match(js,/location.replace\(link.href\)/);
 assert.match(css,/\.sidebar\{overflow-y:auto/);
 assert.match(css,/@media\(max-width:460px\)/);
});

test("private draft controls are inside paid Studio and Dashboard and do not publish",()=>{
  const studio=readFileSync(htmlPath("/studio"),"utf8");
  const dashboard=readFileSync(htmlPath("/dashboard"),"utf8");
  const client=readFileSync(join(distDir,"client.js"),"utf8");
  assert.match(studio,/<div class="tpl" id="studioEditor" hidden inert>/);
  assert.match(studio,/<section class="slot-card" id="draftPanel" hidden/);
  for(const id of ["draftSaveBtn","draftLoadBtn","draftDeleteBtn","slugCheckBtn"])assert.match(studio,new RegExp('id="'+id+'"'));
  assert.match(dashboard,/id="dashDraftsPanel" hidden/);
  assert.match(client,/\/api\/drafts\/_capabilities/);
  assert.match(client,/stableJSON\(buildPageDocV1\(\)\)!==stableJSON\(doc\)/);
  assert.match(client,/revision:draftRevisions\.get\(slug\)\|\|null/);
  assert.match(client,/Tidak ada halaman diterbitkan/);
});

test("gated dashboard controls cannot be exposed by author display rules",()=>{
 const dashboard=readFileSync(htmlPath("/dashboard"),"utf8");
 const css=readFileSync(join(distDir,"styles.css"),"utf8");
 const client=readFileSync(join(distDir,"client.js"),"utf8");
 for(const id of ["dashDevBtn","dashDraftsPanel","dashDomainPanel","dashPanels"]) assert.match(dashboard,new RegExp('id="'+id+'" hidden'));
 assert.ok(css.includes('[hidden]:not([hidden="until-found"]) { display: none !important; }'));
 assert.ok(client.includes('devButton.hidden = !isDeveloper'));
 assert.ok(client.includes('directDomain.hidden = !(isDeveloper || plan==="xrv" || plan==="xlv")'));assert.ok(client.includes('domainPanel.hidden = false'));
});

test("Classic marketing previews share stage templates; full preview uses actual renderer",async()=>{
  const html=readFileSync(htmlPath("/"),"utf8"), css=readFileSync(join(distDir,"styles.css"),"utf8"), js=readFileSync(join(distDir,"client.js"),"utf8");
  const {renderNicheInner,NICHE_CLASS,NICHE_THEMES}=await import("../.build/templates.js");
  const {renderDevicePreview}=await import("../.build/editorial.js");
  const slugs={dj:"dj",dev:"developer",yt:"youtube",sm:"tiktok-instagram",gm:"gaming",apartment:"apartment"};
  assert.match(html,/<body>/);assert.doesNotMatch(html,/<body[^>]*editorial-home/);
  assert.match(html,/<h1>Satu alamat bio\. <span class="grad-text">Enam panggung kreator/);
  const studio=readFileSync(htmlPath("/studio"),"utf8");
  const distinct=new Set();
  for(const [key,slug] of Object.entries(slugs)){
    const stage=renderNicheInner(key);distinct.add(stage);
    assert.match(stage,/has-img sample-tile/);
    assert.doesNotMatch(stage,/data-a="remind"|custom CSS/);
    if(key==="dj")assert.match(stage,/studio-shape design-stage-3d/);
    if(key==="gm")assert.match(stage,/stage-countdown/);
    if(key==="dev")assert.match(stage,/design-flowchart/);
    assert.ok(stage.includes("/assets/niche-"+key+".svg"));
    const tpl=renderDevicePreview(key);
    assert.ok(html.includes('data-ed-niche="'+key+'"'));
    assert.match(html,new RegExp('id="ed-template-'+key+'"'));
    assert.ok(readFileSync(htmlPath("/template/"+slug),"utf8").includes(tpl),key+" tab");
    const full=readFileSync(htmlPath("/preview/"+key),"utf8");
    assert.match(full,/class="render-preview"/);assert.match(full,/class="page-viewport"/);
    assert.match(full,/name="robots" content="noindex"/);
    assert.match(full,new RegExp('<link rel="canonical" href="https://swink\\.my\\.id/preview/'+key+'">'));
    assert.match(full,/Preview renderer nyata/);
    assert.match(full,/id="pv-280"/);assert.match(full,/id="pv-540"/);assert.match(full,/id="pv-desktop"/);
    assert.match(full,new RegExp('/assets/niche-'+key+'\\.svg'));
    assert.doesNotMatch(full,/<iframe|type="submit"/);
    assert.ok(studio.includes('<template id="classic-studio-'+key+'" data-stage-class="'+NICHE_CLASS[key]+'" data-stage-style="'+NICHE_THEMES[key]+'" data-extra-sections='),key+" studio");
    assert.ok(studio.includes(renderNicheInner(key,10)+'</template>'),key+" studio curated deck");
    for(const d of ["monitor","tablet","phone"])assert.ok(tpl.includes('data-device-choice="'+d+'"'));
    assert.equal((tpl.match(/<iframe /g)||[]).length,0);
    assert.equal((tpl.match(/data-device-frame/g)||[]).length,1);
    assert.match(tpl,/data-classic-preview/);assert.ok(tpl.includes(stage));assert.match(tpl,/Preview hasil publish/);
    const frame=readFileSync(htmlPath("/preview/"+key+"/device"),"utf8");
    assert.match(frame,/class="device-preview"/);
    assert.doesNotMatch(frame,/<aside class="preview-toolbar"|<iframe|type="submit"/);
    assert.equal(frame.match(/<div class="page-viewport">[\s\S]*?<main[ >][\s\S]*?<\/main>/)?.[0],full.match(/<div class="page-viewport">[\s\S]*?<main[ >][\s\S]*?<\/main>/)?.[0]);
    assert.match(full,/class="preview-brand"/);
    assert.ok(tpl.includes('href="/preview/'+key+'"'));
  }
  assert.equal(distinct.size,6);
  assert.match(html,/id="edPreviewStatus"[^>]*role="status"/);
  assert.match(css,/\.site-footer\{backdrop-filter:blur/);
  assert.match(css,/stage-canvas:is\(\.stage-monitor,\.stage-tablet\)\{[^}]*grid-auto-rows:max-content/);
  assert.match(js,/const host=hero\?edHost:stageHost/);
  assert.match(js,/setDevice\(figure,b.dataset.deviceChoice\)/);
  assert.match(html,/class="ed-exhibit classic-exhibit spotlight-exhibit"/);
  assert.equal((html.match(/data-device-frame=/g)||[]).length,4);
  assert.equal((html.match(/class="device-hit"/g)||[]).length,3);
  assert.match(css,/spotlight-stage \.ed-device\[data-focused\]/);
  assert.match(css,/slide:has\(> \.bento-full,> \.bf-horiz,> \.m-bento\)\{min-height:100%/);
  assert.match(css,/\.sample-tile\{min-height:clamp/);
  assert.match(css,/\.dj-visual\{[^}]+aspect-ratio:16\/10/);
  assert.match(css,/background-size:cover!important;background-repeat:no-repeat!important/);
  assert.match(js,/data-countdown-target/);assert.match(js,/data-finish-target/);assert.match(js,/countdownAt:st.countdowns/);assert.match(js,/style.finish=effectiveFinish/);
  assert.match(js,/OLD_TEMPLATES\[id\]\[0\]===k/);assert.match(js,/CLASSIC_STARTERS\[k\]/);assert.match(js,/st.classicNiche!==\$\("sk"\).value/);
  assert.match(js,/toggleAttribute\("data-focused",active\)/);
  assert.match(js,/demoOptions\(demoPlan,initNiche\)/);
  assert.match(js,/typeof IntersectionObserver !== "function"/);
  assert.match(js,/\["ArrowRight","ArrowLeft","Home","End"\]/);
  assert.match(html,/data-sm-step="0" role="button" tabindex="0" aria-pressed="true"/);
  assert.match(css,/\.lite \.site-footer\{backdrop-filter:none/);
  assert.match(css,/animation-timeline:scroll\(root block\)/);
});

test("marketing HTML references fingerprinted CSS and JS with identical content to stable aliases",()=>{
  for(const route of EXPECTED_ROUTES){
    const html=readFileSync(htmlPath(route),"utf8");
    const css=html.match(/href="\/(styles\.[a-f0-9]{16}\.css)"/)?.[1];
    const js=html.match(/src="\/(client\.[a-f0-9]{16}\.js)"/)?.[1];
    assert.ok(css&&js,route);
    assert.deepEqual(readFileSync(join(distDir,css)),readFileSync(join(distDir,"styles.css")));
    assert.deepEqual(readFileSync(join(distDir,js)),readFileSync(join(distDir,"client.js")));
  }
});

test("niche edition previews, ratio control and PNG logo path remain paid editor-only",()=>{
 const studio=readFileSync(htmlPath("/studio"),"utf8");
 const js=readFileSync(join(distDir,"client.js"),"utf8");
 const css=readFileSync(join(distDir,"styles.css"),"utf8");
 assert.match(studio,/id="videoAspect"/);assert.match(studio,/id="djEnabled"/);
 assert.match(js,/uploadMediaReal\(slug,"tile",r.dataUrl\)/);
 assert.match(css,/aspect-ratio:9\/19\.5/);
 for(const key of ["dj","dev","yt","sm","gm","apartment"]){
  for(const suffix of ["","/xlv"]){
    const h=readFileSync(htmlPath("/demo/xrv-niche-"+key+"/"+key+suffix),"utf8");
    assert.match(h,new RegExp('class="tpl-xrv-niche-'+key+' '));
    assert.doesNotMatch(h,/<iframe|<audio|<video|studioEditor/);
  }
 }
});

test("Studio exposes visual three-layer controls and uses six local niche sample assets",()=>{
  const studio=readFileSync(htmlPath("/studio"),"utf8"), home=readFileSync(htmlPath("/"),"utf8"),js=readFileSync(join(distDir,"client.js"),"utf8");
  for(const k of ["dj","dev","yt","sm","gm","apartment"]){assert.ok(existsSync(join(distDir,"assets","niche-"+k+".svg")));assert.match(readFileSync(htmlPath("/preview/"+k+"/device"),"utf8"),new RegExp("/assets/niche-"+k+"\\.svg"));}
  for(const id of ["fa","fc","fb","studioSurface","buttonShape","sectionShape"])assert.match(studio,new RegExp('id="'+id+'"'));
  assert.match(js,/\/api\/media\/photo/);assert.match(js,/avatarCrop/);assert.match(js,/coverCrop/);assert.match(js,/st\.sectionVisualExplicit/);
  assert.match(js,/publishBtn"\)\.disabled=true;\$\("studioEditor"\)\.inert=true/);
});

test("all classic niche slides have clean public content; demo navigation owns its viewport",async()=>{
 const {renderNicheInner}=await import("../.build/templates.js");
 for(const niche of ["dj","dev","yt","sm","gm","apartment"]){
  const html=renderNicheInner(niche);
  assert.doesNotMatch(html,/powered quietly by swink|<span class="slide-tag">|<div class="hint"|Preset Teks 3D Statis/i,niche);
  for(const other of ["dj","dev","yt","sm","gm","apartment"].filter(k=>k!==niche))assert.doesNotMatch(html,new RegExp('/assets/niche-'+other+'\\.svg'),niche);
 }
 const css=readFileSync(join(distDir,"styles.css"),"utf8"),js=readFileSync(join(distDir,"client.js"),"utf8");
 assert.match(css,/#demoScr\.scr-snap>\.slide,#stScr\.scr-snap>\.slide[^}]+min-height:100%[^}]+scroll-snap-stop:always/);
 assert.match(js,/watchSlides\(\$\("demoScr"\)/);
 assert.match(js,/demoScr\.replaceChildren\(\.\.\.selected\)/);
 assert.doesNotMatch(js,/powered quietly by swink/);
 assert.match(js,/const branding = isPaid \? ""/);
});


test("studio spacing and DJ hardware art stay aligned with the public renderer",async()=>{
 const {DJ_VISUAL_CSS}=await import("../../../packages/blocks/.build/index.js");
 const {renderNicheInner}=await import("../.build/templates.js");
 const css=readFileSync(join(distDir,"styles.css"),"utf8");
 const client=readFileSync(join(distDir,"client.js"),"utf8");
 assert.ok(css.includes(DJ_VISUAL_CSS),"Studio must consume the same artwork styles as publish");
 assert.match(css,/#demoLayouts,#demoDjVariants\{margin-top:16px;gap:12px/);
 assert.match(css,/#studioEditor \.studio-steps\{gap:10px/);
 assert.match(renderNicheInner("dj"),/class="dj-visual dj-vinyl"[^>]+><div class="dj-disc"><span>NOVA<\/span><\/div><div class="dj-detail"/);
 assert.match(client,/dj-visual dj-\$\{\$\("djVariant"\)\.value\}/);
 assert.doesNotMatch(client,/studio-dj-deck/);
 for(const variant of ["vinyl","cassette","deck","waveform","sleeve"]){
  const html=readFileSync(htmlPath("/demo/dj/"+variant),"utf8");
  assert.ok(html.includes(DJ_VISUAL_CSS));
  assert.match(html,new RegExp('class="dj-visual dj-'+variant+'"[^>]+><div class="dj-disc">'));
 }
});

test("DJ variants switch within the existing frame and SoundCloud controls remain in the gated editor",()=>{
 const studio=readFileSync(htmlPath("/studio"),"utf8"),js=readFileSync(join(distDir,"client.js"),"utf8");
 assert.match(studio,/id="studioEditor" hidden inert/);
 assert.match(studio,/id="djSoundcloud" type="url"/);
 assert.match(studio,/id="djSoundTest"/);
 assert.match(js,/button type="button" class="btn o" data-demo-dj/);
 assert.match(js,/jumpPreview\(\$\("demoScr"\),visual\.closest\("\.slide"\)\)/);
 assert.doesNotMatch(js,/href="\/demo\/dj\/\$\{v\}" target="_blank"/);
 assert.match(js,/if\(!requireEditor\(\)\|\|\$\("sk"\)\.value!=="dj"\)return/);
 assert.match(js,/items\.push\(\{title:soundTitle\(\),url:sound\}\)/);
 assert.match(js,/\$\("djSoundcloud"\)\.value=item\.url/);
});

test("R5.4 every niche and viewport deck has exactly 3, 7 or 10 distinct screens",async()=>{
 const {renderNicheInner,renderStageCanvas,PREVIEW_SCREEN_COUNTS,CLASSIC_EXTRA_SECTIONS}=await import("../.build/templates.js");
 const {renderDevicePreview}=await import("../.build/editorial.js");
 const home=readFileSync(htmlPath("/"),"utf8"),studio=readFileSync(htmlPath("/studio"),"utf8"),js=readFileSync(join(distDir,"client.js"),"utf8");
 assert.deepEqual([...PREVIEW_SCREEN_COUNTS],[3,7,10]);
 for(const niche of ["dj","dev","yt","sm","gm","apartment"]){
   const deck10=renderNicheInner(niche,10);
   const footer=deck10.match(/<section class="slide" data-slide="9">([\s\S]*?)<\/section>/)?.[1];
   assert.ok(footer);
   for(const count of PREVIEW_SCREEN_COUNTS){
     const deck=renderNicheInner(niche,count);
     const headings=[...deck.matchAll(/<h3>([^<]+)<\/h3>/g)].map(m=>m[1]);
     assert.equal(headings.length,count,niche+" headings");
     assert.equal(new Set(headings).size,count,niche+" distinct screens");
     assert.deepEqual([...deck.matchAll(/data-slide="(\d+)"/g)].map(m=>Number(m[1])),Array.from({length:count},(_,i)=>i),niche);
     assert.ok(deck.endsWith(footer+"</section>"),niche+" contact footer must be last");
     for(const kind of ["phone","tablet","monitor"]){
       const canvas=renderStageCanvas(niche,kind,count);
       assert.match(canvas,new RegExp('data-screen-count="'+count+'"'));
       assert.equal((canvas.match(/data-slide="/g)||[]).length,count,niche+" "+kind);
     }
     const route="/preview/"+niche+(count===7?"":"/"+count);
     const actual=readFileSync(htmlPath(route),"utf8");
     assertRendererScreenCount(actual,count,route);
     assert.match(actual,/name="robots" content="noindex"/);
     assert.doesNotMatch(actual,/<iframe|type="submit"/);
     assert.match(actual,/aria-label="Jumlah layar demo"/);
     assert.ok(gzipSync(actual).length<100*1024,route);
   }
   assert.equal((renderDevicePreview(niche).match(/data-screen-choice="/g)||[]).length,3);
   assert.ok(CLASSIC_EXTRA_SECTIONS[niche].every(s=>s.items.length>=2));
   assert.ok(studio.includes('id="classic-studio-'+niche+'"'));
 }
 assert.match(home,/data-exhibit="dj" data-device="phone" data-screen-count="7"/);
 assert.match(home,/class="ed-exhibit classic-exhibit spotlight-exhibit"/);
 assert.match(js,/const deckSlides=\(source,count\)/);
 assert.match(js,/setScreenCount\(figure,Number\(screen.dataset.screenChoice\)\)/);
 assert.match(js,/mountStageDeck\(figure\)/);
 assert.match(js,/st.customs=st.customs.map\(/);
 assert.match(js,/\$\("classic-studio-"\+k\).dataset.extraSections/);
});

test("marketed billing amounts must match the authoritative API prices",async()=>{
  const {PLANS,effectivePrice}=await import("../.build/data.js");
  const {PLAN_PRICES}=await import("../../../packages/blocks/.build/pricing.js");
  for (const plan of PLANS.filter(p=>p.id!=="free")) {
    assert.equal(effectivePrice(plan),PLAN_PRICES[plan.id],plan.id+" current checkout");
    if (plan.promoUntil) assert.equal(effectivePrice(plan,new Date(Date.parse(plan.promoUntil)+1000)),PLAN_PRICES[plan.id],plan.id+" post-promo checkout requires coordinated price policy");
  }
});

test("payment UI starts disabled without embedded merchant QR and reveals only server-verified checkout",()=>{
  const html=readFileSync(htmlPath("/bayar"),"utf8"),client=readFileSync(join(distDir,"client.js"),"utf8");
  assert.match(html,/data-qris-image[^>]*hidden/);
  assert.doesNotMatch(html,/data-qris-image[^>]*src=/);
  assert.match(html,/data-qris-active hidden/);
  assert.match(html,/Pembayaran belum tersedia. Jangan transfer/);
  assert.match(client,/data.paymentEnabled!==true/);
  assert.match(client,/await qr.decode\(\)/);
  assert.match(client,/m.imageUrl!=="\/api\/billing\/merchant\/qr.png"/);
  const dash=readFileSync(htmlPath("/dashboard"),"utf8");
  assert.match(dash,/id="dashDirectDomain" hidden/);
  assert.match(dash,/pengalihan HTTPS 301/);
});


test("public copy matches hosted routing and conditional billing readiness",()=>{
  const home=readFileSync(htmlPath("/"),"utf8"),article=readFileSync(htmlPath("/artikel"),"utf8"),guide=readFileSync(htmlPath("/panduan"),"utf8"),privacy=readFileSync(htmlPath("/privasi"),"utf8"),terms=readFileSync(htmlPath("/ketentuan"),"utf8");
  for(const html of [home,article]){
    assert.match(html,/href="\/bayar"/);
    assert.doesNotMatch(html,/penagihan, domain sendiri|Pembayaran QRIS serta domain pribadi belum tersedia|QRIS \(rencana\)<\/td>|Demo tanpa penerbitan|Belum ditetapkan/);
  }
  assert.match(article,/Rp29\.000\/bulan/);assert.match(article,/Rp59\.000\/bulan/);
  assert.match(article,/tip QRIS kreator|Tip QRIS kreator/);
  assert.match(guide,/Halaman Langsung \(200 OK/);assert.doesNotMatch(guide,/301 Redirect ke Kanonik/);
  assert.match(privacy,/Data Langganan/);assert.match(privacy,/bukti pembayaran/);
  assert.match(terms,/30 hari setelah konfirmasi/);
});
