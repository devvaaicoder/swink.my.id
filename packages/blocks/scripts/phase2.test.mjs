import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import { createValidator } from "./validate-examples.mjs";
import {TEMPLATES, DJ_SHOWCASE_VARIANTS, validatePageDoc, renderPublicPage, enforcePlanOnDoc, collectPageAssetRefs, countPagePhotos, getMediaByteLimit, SOURCE_PHOTO_BYTES, SOURCE_VIDEO_BYTES, AUTOPLAY_SCRIPT_HASH, COUNTDOWN_SCRIPT_HASH} from "../.build/index.js";
const origin="https://swink.my.id";
const schema=createValidator();
const make=(niche="dj",theme={},blocks=[])=>({version:1,niche,profile:{name:"Demo studio"},theme:{preset:"default",...theme},blocks});
const valid=(d)=>{assert.equal(validatePageDoc(d),true);assert.equal(schema(d),true,JSON.stringify(schema.errors));};
const reject=(d)=>{assert.equal(validatePageDoc(d),false);assert.equal(schema(d),false);};
test("19 visual templates implement unique responsive layout rules and tier restrictions",()=>{
 const counts={free:0,xrv:0,xlv:0};
 for(const t of TEMPLATES){
    counts[t.plan]++;
    const d=make(t.niche||"dev",{template:t.id},[{type:"links",id:"links",items:[{label:"Portfolio",url:"https://example.org"}]}]);
    valid(d);
    const html=renderPublicPage(d,"sample",origin,{plan:t.plan});
    assert.match(html,new RegExp('class="tpl-'+t.id+'(?: |")'));
    assert.match(html,new RegExp('\\.tpl-'+t.id+'\\s'));
    assert.equal(enforcePlanOnDoc(d,"free").ok,false);
    assert.equal(enforcePlanOnDoc(d,"xrv").ok,t.plan==="xrv");
    assert.equal(enforcePlanOnDoc(d,"xlv").ok,t.plan!=="free");
    if(t.niche)assert.equal(enforcePlanOnDoc({...d,niche:t.niche==="dj"?"dev":"dj"},"xlv").ok,false);
 }
 assert.deepEqual(counts,{free:3,xrv:11,xlv:5});
});
test("DJ visual variants use only CSS shapes and user-provided PNG assets; no invented media",()=>{
 for(const variant of DJ_SHOWCASE_VARIANTS){
   const d=make("dj",{lite:true,template:"xrv-matte"},[{id:"dj",type:"dj-showcase",variant,logoAssetId:"demo/logo-abc.png",items:[{title:"My set"}]}]);
   valid(d);assert.equal(enforcePlanOnDoc(d,"xrv").ok,true);
   const html=renderPublicPage(d,"test",origin,{plan:"xrv"});
   assert.match(html,new RegExp('class="dj-visual dj-'+variant+'"'));
   assert.match(html,/logo-abc\.png/);
   assert.match(html,/\.lite \.dj-disc/);
   assert.doesNotMatch(html,/<audio |<video |<iframe /);
   assert.equal(countPagePhotos(d),1);
   assert.deepEqual(collectPageAssetRefs(d),[{id:"demo/logo-abc.png",kind:"image",pngOnly:true}]);
   const wrong=structuredClone(d);wrong.blocks[0].logoAssetId="demo/tile.webp";reject(wrong);
 }
});
test("rich media validates typed extensions and niche, audio never auto-starts and only first video defers for muted visible autoplay",()=>{
 const b={id:"m",type:"media",items:[
   {kind:"audio",title:"Authorized audio",assetId:"stage/audio-55.mp3"},
   {kind:"video",title:"Authorized video",assetId:"stage/video-55.mp4",posterAssetId:"stage/tile-77.webp"},
   {kind:"video",title:"Authorized second",assetId:"stage/video-78.webm"},
   {kind:"pdf",title:"Press kit",assetId:"stage/pdf-b42.pdf"}
 ]};
 const d=make("dj",{},[b,{id:"v",type:"video",url:"https://www.youtube.com/watch?v=AAAAAAAAAAA"}]);
 valid(d);
 const html=renderPublicPage(d,"stage",origin,{plan:"xlv"});
 assert.match(html,/<audio controls preload="none"/);assert.doesNotMatch(html,/<audio[^>]*autoplay/);
 assert.equal((html.match(/data-sw-autoplay="native"/g)||[]).length,1);
 assert.equal((html.match(/<iframe[^>]*data-sw-autoplay/g)||[]).length,0);
 assert.match(html,/<video[^>]*muted data-sw-autoplay="native"/);
 assert.match(html,/href="https:\/\/swink\.my\.id\/media\/stage\/pdf-b42\.pdf" rel="nofollow noopener" download/);
 const script=html.match(/<script>(.*?)<\/script>/s)[1];
 assert.equal("sha256-"+createHash("sha256").update(script).digest("base64"),AUTOPLAY_SCRIPT_HASH);
 assert.match(script,/intersectionRatio>0.5/);assert.match(script,/saveData/);
 assert.doesNotMatch(renderPublicPage({...d,theme:{preset:"default",lite:true}},"stage",origin),/data-sw-autoplay="native"|<script>/);
 assert.equal(countPagePhotos(d),1);
 assert.equal(collectPageAssetRefs(d).length,5);
 for(const wrong of [
   {...d,niche:"dev"},
   make("dj",{},[{...b,items:[{kind:"audio",title:"Bad",assetId:"stage/pdf-b42.pdf"}]}]),
   make("dj",{},[{...b,items:[{kind:"video",title:"Bad",assetId:"https://example.org/video.mp4"}]}]),
   make("dj",{},[{...b,items:[{kind:"audio",title:"Bad",assetId:"stage/audio-55.mp3",posterAssetId:"stage/tile-77.webp"}]}])
 ])reject(wrong);
});
test("apartment catalog renders typed photos, video, PDF; repeat photo quantities and aggregate scope exact",()=>{
 const a={id:"apt",type:"apartment-catalog",units:[{name:"Unit",stayType:"stay",durations:[{duration:"harian",price:120000}],photoAssetIds:["stage/tile.webp","stage/tile.webp"],videoAssetId:"stage/video.mp4",pdfAssetId:"stage/pdf.pdf"}]};
 const d=make("apartment",{backgroundAssetId:"stage/bg.webp"},[a]);
 valid(d);assert.equal(countPagePhotos(d),3);
 assert.equal(collectPageAssetRefs(d).length,4);
 assert.match(renderPublicPage(d,"stage",origin,{plan:"xrv"}),/<article class="aptunit"><div class="photo-grid">/);
 reject({...d,niche:"dj"});
 const overflow=structuredClone(d);overflow.blocks[0].units[0].photoAssetIds=Array(25).fill("stage/tile.webp");
 assert.equal(enforcePlanOnDoc(overflow,"xrv").ok,false);assert.equal(enforcePlanOnDoc(overflow,"xlv").ok,true);
 for(const niche of ["dj","apartment","dev","yt","sm","gm"]){
    assert.equal(getMediaByteLimit("free",niche),0);
    const rich=["dj","apartment"].includes(niche);
    assert.equal(getMediaByteLimit("xrv",niche),rich?50000000:5000000);
    assert.equal(getMediaByteLimit("xlv",niche),rich?100000000:15000000);
 }
 assert.equal(SOURCE_PHOTO_BYTES,3000000);
 assert.equal(SOURCE_VIDEO_BYTES,100000000);
});

test("video orientation safe enum survives schema, renderer and provider allowlist",()=>{
 const url="https://www.youtube.com/watch?v=AAAAAAAAAAA";
 for(const [aspect,cls] of [["landscape","yt-player"],["portrait","tt-player"]]){
   const d=make("yt",{template:"xrv-niche-yt"},[{id:"video",type:"video",url,aspect,autoplay:false}]);
   valid(d); assert.match(renderPublicPage(d,"test",origin,{plan:"xrv"}),new RegExp('class="video-frame '+cls+'"'));
   reject({...d,blocks:[{...d.blocks[0],aspect:"square"}]});
   reject({...d,blocks:[{...d.blocks[0],url:"https://example.org/video"}]});
 }
 const shorts=make("sm",{},[{id:"v",type:"video",url:"https://www.youtube.com/shorts/AAAAAAAAAAA",autoplay:false}]);
 valid(shorts);assert.match(renderPublicPage(shorts,"test",origin),/class="video-frame tt-player"/);
 const dj=make("dj",{template:"xrv-niche-dj"},[{id:"dj",type:"dj-showcase",variant:"cassette",logoAssetId:"test/tile-abc.png",items:[{title:"Original set"}]}]);
 valid(dj);assert.equal(enforcePlanOnDoc(dj,"xrv").ok,true);
 assert.deepEqual(collectPageAssetRefs(dj),[{id:"test/tile-abc.png",kind:"image",pngOnly:true}]);
 assert.match(renderPublicPage(dj,"test",origin),/class="dj-visual dj-cassette"/);
});

test("Studio three photos, crop, theme and section geometry are canonical and paid-only",()=>{
  const doc=make("dev",{template:"xrv-matte",surface:"clay",layout:"full",buttonShape:"pill",sectionShape:"round",backgroundAssetId:"fixture/background.webp"},[
    {id:"links",type:"links",layout:"grid",items:[{label:"Link",url:"https://example.invalid"}]},
    {id:"custom",type:"section",title:"Example",layout:"grid",design:"custom",items:[{title:"Tile",color:"#bada55",col:4,row:2,assetId:"fixture/tile.webp"}]}
  ]);
  doc.profile={name:"Studio fixture",avatarAssetId:"fixture/avatar.webp",coverAssetId:"fixture/cover.webp",avatarCrop:{x:12,y:65,zoom:145},coverCrop:{x:80,y:23,zoom:200}};
  valid(doc);assert.equal(countPagePhotos(doc),4);
  assert.equal(enforcePlanOnDoc(doc,"free").ok,false);assert.equal(enforcePlanOnDoc(doc,"xrv").ok,true);assert.equal(enforcePlanOnDoc(doc,"xlv").ok,true);
  const html=renderPublicPage(doc,"fixture",origin,{plan:"xrv"});
  assert.match(html,/<link rel="canonical" href="https:\/\/swink\.my\.id\/fixture">/);
  assert.match(html,/<meta property="og:url" content="https:\/\/swink\.my\.id\/fixture">/);
  const css=html.match(/<style>([\s\S]*?)<\/style>/)?.[1]||"";
  assert.match(css,/\.buttons-pill\s+\.page-sections\s+\.pb/);
  assert.match(css,/\.section-items\.design-custom/);
  assert.match(css,/@container page \(max-width:370px\)/);
  assert.match(html,/<div class="page-viewport">/);
  assert.match(html,/layout-full buttons-pill sections-round/);assert.match(html,/page-background.*background\.webp/);
  assert.match(html,/cov.*cover\.webp.*object-position:80% 23%;transform-origin:80% 23%;transform:scale\(2\)/);
  assert.match(html,/avatar\.webp.*object-position:12% 65%;transform-origin:12% 65%;transform:scale\(1\.45\)/);
  assert.match(html,/section-grid design-custom/);assert.match(html,/--item-color:#bada55;--item-col:4;--item-row:2/);
  for(const mutate of [d=>d.profile.avatarCrop.x=-1,d=>d.profile.coverCrop.zoom=241,d=>d.theme.buttonShape=["pill"],d=>d.theme.layout="overflow",d=>d.blocks[1].items[0].col=99,d=>d.blocks[1].design="script"]) {
    const copy=structuredClone(doc);mutate(copy);reject(copy);
  }
});


test("responsive renderer demo is same CSS and content as public page; preview disables actions",()=>{
  const d=make("apartment",{layout:"flow",template:"xrv-niche-apartment"},[{id:"link",type:"links",items:[{label:"Booking",url:"https://example.invalid"}]},{id:"contact",type:"signup",channel:"email",label:"Join"}]);
  const publicHtml=renderPublicPage(d,"fixture",origin,{plan:"xrv"});
  const demo=renderPublicPage(d,"preview/apartment",origin,{plan:"xrv",preview:"sample"});
  const style=h=>h.match(/<style>([\s\S]*?)<\/style>/)?.[1];
  assert.equal(style(demo),style(publicHtml));assert.match(style(demo),/\.lead\{grid-template-columns:minmax\(0,1fr\);width:100%;min-width:0\}/);assert.match(demo,/swink-cat-icon\.svg/);assert.match(demo,/class="render-preview"/);
  assert.match(demo,/<main>/);assert.match(demo,/id="pv-280"/);assert.match(demo,/id="pv-desktop"/);
  assert.doesNotMatch(demo,/type="submit"|href="https:\/\/example\.invalid"/);
  assert.match(publicHtml,/type="submit"/);
  assert.match(demo,/<link rel="canonical" href="https:\/\/swink\.my\.id\/preview\/apartment">/);
});

test("Studio visual presets persist, validate and render including local countdown and per-section glass",()=>{
 const at="2030-01-01T13:00:00.000Z", now=Date.parse("2030-01-01T12:59:00Z");
 const blocks=["stage-3d","countdown","flowchart","metrics"].map((design,i)=>({id:"shape-"+i,type:"section",title:"Shape "+i,layout:"grid",design,items:[{title:"<demo>",desc:"Example"},{title:"Next",desc:"detail"}],...(design==="countdown"?{countdownAt:at}:{})}));
 const doc=make("gm",{},blocks);
 valid(doc);assert.equal(enforcePlanOnDoc(doc,"xrv").ok,true);assert.equal(enforcePlanOnDoc(doc,"free").ok,false);
 const html=renderPublicPage(doc,"sample",origin,{plan:"xrv",now});
 for(const design of ["stage-3d","countdown","flowchart","metrics"])assert.match(html,new RegExp("design-"+design));
 assert.match(html,/00:01:00/);assert.match(html,/calendar\.google\.com\/calendar\/render/);assert.doesNotMatch(html,/<demo>/);
 const script=html.match(/<script>(\(\(\)=>\{const nodes=.*?)<\/script>/s)?.[1];
 assert.ok(script);assert.equal("sha256-"+createHash("sha256").update(script).digest("base64"),COUNTDOWN_SCRIPT_HASH);
 const preview=renderPublicPage(doc,"sample",origin,{plan:"xrv",preview:"draft",now});assert.doesNotMatch(preview,/href="https:\/\/calendar\.google\.com/);
 const glass=structuredClone(doc);glass.blocks[0].style={finish:"neon",glass:true};valid(glass);
 assert.equal(enforcePlanOnDoc(glass,"xlv").ok,true);assert.equal(enforcePlanOnDoc(glass,"xrv").ok,false);
 assert.match(renderPublicPage(glass,"sample",origin,{plan:"xlv",now}),/data-finish="neon"/);
 const photo=structuredClone(doc);photo.blocks[0].items[1].imageUrl="https://example.org/image.webp";photo.blocks[0].items[1].imageMode="cover";valid(photo);
 assert.match(renderPublicPage(photo,"sample",origin,{plan:"xrv",now}),/class="card section-item section-photo-cover"/);
 delete photo.blocks[0].items[1].imageUrl;reject(photo);
 const bad=structuredClone(doc);delete bad.blocks[1].countdownAt;reject(bad);
 const wrong=structuredClone(doc);wrong.blocks[0].countdownAt=at;reject(wrong);
 const invalid=structuredClone(glass);invalid.blocks[0].style.finish="url(javascript:alert(1))";reject(invalid);
});

test("SoundCloud track and playlist use only an official lazy player with manual playback",async()=>{
 const {soundCloudPermalink,soundCloudPlayer}=await import("../.build/index.js");
 const track="https://soundcloud.com/swink-qa/fixture-track";
 const set="https://soundcloud.com/swink-qa/sets/fixture-set";
 for(const [input,height] of [[track,166],[set,360]]){
  const p=soundCloudPlayer(input+"?si=tracking");
  assert.equal(p.href,input);assert.equal(p.height,height);
  const url=new URL(p.src);assert.equal(url.origin,"https://w.soundcloud.com");assert.equal(url.searchParams.get("url"),input);assert.equal(url.searchParams.get("auto_play"),"false");
  const d=make("dj",{layout:"full"},[{type:"dj-showcase",id:"dj",variant:"vinyl",items:[{title:"Fixture mix",url:input}]}]);
  valid(d);assert.equal(enforcePlanOnDoc(d,"xrv").ok,true);assert.deepEqual(collectPageAssetRefs(d),[]);
  const html=renderPublicPage(d,"fixture",origin,{plan:"xrv"});
  assert.match(html,/iframe class="soundcloud-player" src="https:\/\/w\.soundcloud\.com\/player\/\?/);
  assert.match(html,/loading="lazy"/);assert.match(html,/Buka di SoundCloud/);
  for(const preview of ["draft","sample","device"]){
   const out=renderPublicPage(d,"fixture",origin,{plan:"xrv",preview});
   assert.doesNotMatch(out,/<iframe|https:\/\/w\.soundcloud\.com\/player/);
   assert.match(out,/Pratinjau SoundCloud/);
  }
 }
 for(const bad of ["http://soundcloud.com/a/b","https://soundcloud.com.evil.test/a/b","https://soundcloud.com@evil.test/a/b","https://soundcloud.com:123/a/b","https://on.soundcloud.com/short","https://soundcloud.com/a","https://soundcloud.com/a/b/s-secret","https://soundcloud.com/a/b?secret_token=s-secret","https://soundcloud.com/a/../x"]){
  assert.equal(soundCloudPermalink(bad),null,bad);
 }
 const legacy=make("dj",{},[{id:"mix",type:"mixtape",items:[{title:"Fixture",platform:"soundcloud",url:track}]}]);
 valid(legacy);assert.match(renderPublicPage(legacy,"fixture",origin,{plan:"xrv"}),/iframe class="soundcloud-player"/);
});
