import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { createHmac,createHash } from "node:crypto";
import { mkdtempSync, rmSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { fileURLToPath, pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { execFileSync } from "node:child_process";
const root=fileURLToPath(new URL("../../../",import.meta.url));
const out=mkdtempSync(resolve(tmpdir(),"swink-edge-test-"));
writeFileSync(resolve(out,"package.json"),'{"type":"module"}');
execFileSync(process.execPath,[resolve(root,"node_modules/typescript/bin/tsc"),"--module","NodeNext","--moduleResolution","NodeNext","--target","ES2022","--lib","ES2022","--types","@cloudflare/workers-types","--skipLibCheck","--strict","--noUncheckedIndexedAccess","--rootDir",root,"--outDir",out,"apps/edge/src/index.ts"],{cwd:root,stdio:"inherit"});
const {default:edge}=await import(pathToFileURL(resolve(out,"apps/edge/src/index.js")).href);
const {reviewPayment}=await import(pathToFileURL(resolve(out,"apps/edge/src/payments.js")).href);
test.after(()=>rmSync(out,{recursive:true,force:true}));
// Node mock for Workers FixedLengthStream, while the production code uses the
// actual platform primitive that supplies R2 a known length.
globalThis.FixedLengthStream=class extends TransformStream { constructor(_length){super();} };
const SECRET="local-synthetic-test-key";
const origin="https://swink.my.id";
const fakeImage=(size=32, marker=0)=>{const bytes=Buffer.alloc(size,marker);Buffer.from([137,80,78,71,13,10,26,10]).copy(bytes);return bytes;};
const document=(extra={})=>({version:1,niche:"dj",profile:{name:"Synthetic"},theme:{preset:"neon"},blocks:[{id:"links",type:"links",items:[{label:"Synthetic",url:"https://example.invalid"}]}],...extra});
function fixture(){
  const db=new DatabaseSync(":memory:");
  db.exec("PRAGMA foreign_keys=ON");
  for(const f of readdirSync(resolve(root,"apps/edge/migrations")).filter(f=>f.endsWith(".sql")).sort()) db.exec(readFileSync(resolve(root,"apps/edge/migrations",f),"utf8"));
  let transactionTail=Promise.resolve();
  const DB={
    prepare(sql){
      const make=(args=[])=>({ bind(...a){return make(a);}, async first(){return db.prepare(sql).get(...args)??null;},
        async all(){return {results:db.prepare(sql).all(...args)};}, async run(){return {meta:{changes:Number(db.prepare(sql).run(...args).changes)}};}});
      return make();
    },
    async batch(ops){const result=transactionTail.then(async()=>{db.exec("BEGIN");try{const r=[];for(const op of ops)r.push(await op.run());db.exec("COMMIT");return r;}catch(e){db.exec("ROLLBACK");throw e;}});transactionTail=result.catch(()=>{});return result;}
  };
  const objects=new Map();
  const ASSETS={async put(k,v,opt){
      const bytes=v instanceof ReadableStream?new Uint8Array(await new Response(v).arrayBuffer()):new Uint8Array(v);
      objects.set(k,{bytes,contentType:opt.httpMetadata.contentType});
    },
    async get(k,options){const obj=objects.get(k);const r=options?.range;return obj?{body:r?obj.bytes.slice(r.offset,r.offset+r.length):obj.bytes,size:obj.bytes.length,writeHttpMetadata(h){h.set("content-type",obj.contentType)}}:null;},
    async head(k){const obj=objects.get(k);return obj?{size:obj.bytes.length,writeHttpMetadata(h){h.set("content-type",obj.contentType)}}:null;}, async delete(k){objects.delete(k);}};
  const env={DB,ASSETS,PUBLIC_ORIGIN:origin,API_URL:"https://api.example.invalid",INTERNAL_SECRET:SECRET,QRIS_PAYMENT_ENABLED:"true"};
  const merchantImage=fakeImage(256);
  const merchantKey="billing/merchant/qr.png";
  const merchantObjects=new Map([[merchantKey,{bytes:merchantImage,contentType:"image/png"}]]);
  const originalGet=ASSETS.get;
  ASSETS.get=async(k,options)=>merchantObjects.has(k)?{body:merchantObjects.get(k).bytes,size:merchantObjects.get(k).bytes.length}:originalGet(k,options);
  env.QRIS_MERCHANT_CONFIG=JSON.stringify({merchantName:"Synthetic Test Merchant",nmid:"ID1234567890000",imageSha256:createHash("sha256").update(merchantImage).digest("hex")});
  globalThis.caches={default:{async delete(){return true;},async match(){return undefined;},async put(){}}};
  const ctx={waitUntil(p){p.catch(()=>{});}};
  function cookie(email,sub,claims={}){const payload=Buffer.from(JSON.stringify({email,sub,email_verified:true,exp:Math.floor(Date.now()/1000)+3600,...claims})).toString("base64url");return "swink_session="+payload+"."+createHmac("sha256",SECRET).update(payload).digest("base64url");}
  function signed(path,method,body,override={}){const u=new URL(origin+path);const signedBody=method==="GET"||method==="DELETE"?u.search:JSON.stringify(body);
    const ts=String(Math.floor(Date.now()/1000));const sig=createHmac("sha256",SECRET).update(ts+"."+method+" "+u.pathname+"\n"+signedBody).digest("hex");
    return new Request(u,{method,headers:{"x-swink-ts":ts,"x-swink-sig":sig,"content-type":"application/json",...override},...(["GET","DELETE"].includes(method)?{}:{body:signedBody})});}
  const call=(path,body,method="POST")=>edge.fetch(signed(path,method,body),env,ctx);
  function addUser(email,sub,plan="free",exp=null){return Number(db.prepare("INSERT INTO users(email,google_sub,plan,plan_expires_at) VALUES (?,?,?,?)").run(email,sub,plan,exp).lastInsertRowid);}
  const media=(email,googleSub,slug,bytes=fakeImage())=>call("/internal/media/upload",{email,googleSub,slug,kind:"tile",dataUrl:"data:image/png;base64,"+bytes.toString("base64")});
  const publish=(actor,slug,doc=document())=>call("/internal/pages/"+slug+"/publish",{...actor,doc});
  function pay(email,sub,bytes=fakeImage(),plan="xrv",price=29000,formEmail=email){
    const form=new FormData(); for(const [k,v] of Object.entries({email:formEmail,customer_name:"Synthetic Fixture",plan,amount:String(price)}))form.set(k,v);
    form.set("proof",new Blob([bytes],{type:"image/png"}),"proof.png");
    return edge.fetch(new Request(origin+"/api/payments",{method:"POST",headers:{"cookie":cookie(email,sub)},body:form}),env,ctx);
  }
  const review=(id,decision,reference="REFERENCE123",settledAmount,settlementVerified=true)=>reviewPayment(new Request(origin+"/dev/api/payments/review",{method:"POST",body:JSON.stringify({id,decision,transfer_reference:reference,settlement_verified:settlementVerified,settled_amount:settledAmount??db.prepare("SELECT amount FROM payment_orders WHERE id=?").get(id)?.amount})}),env,"operator@example.invalid");
  return {db,env,objects,merchantObjects,merchantKey,ctx,call,publish,addUser,media,cookie,pay,review,signed};
}
test("identities and signed routes do not permit free publishing, media or self activation",async()=>{
  const f=fixture();const actor={email:"free@example.invalid",googleSub:"gfree"};
  const account=await f.call("/internal/account",actor);assert.equal(account.status,200);assert.equal((await account.json()).user.plan,"free");
  assert.equal((await f.publish({...actor,plan:"xlv",userId:1},"free-stage")).status,403);
  assert.equal((await f.media(actor.email,actor.googleSub,"free-stage")).status,403);
  assert.equal((await f.call("/internal/billing/upgrade",{...actor,plan:"xlv"})).status,403);
  const signed=f.signed("/internal/account","POST",actor);
  assert.equal((await edge.fetch(new Request(origin+"/internal/billing/upgrade",{method:"POST",headers:signed.headers,body:JSON.stringify(actor)}),f.env,f.ctx)).status,401);
  assert.equal(f.db.prepare("SELECT COUNT(*) n FROM pages").get().n,0);assert.equal(f.objects.size,0);
});
test("Free editor opt-in: one basic three-screen page with watermark, no premium/AI/media",async()=>{
  const f=fixture();const actor={email:"free-manual@example.invalid",googleSub:"gmanual"};
  const id=f.addUser(actor.email,actor.googleSub,"free");
  const doc=document({theme:{preset:"neon",template:"free-portrait",layout:"full",surface:"pastel"}});
  doc.blocks.push({id:"s2",type:"section",design:"cards",items:[{title:"About"}]},{id:"s3",type:"section",design:"bento",items:[{title:"Contact"}]});
  assert.equal((await f.publish(actor,"free-manual",doc)).status,403);
  f.env.FREE_EDITOR_ENABLED="true";
  assert.equal((await f.publish({...actor,plan:"xlv"},"free-manual",doc)).status,200);
  assert.equal((await f.publish(actor,"free-other",doc)).status,409);
  assert.equal((await f.publish(actor,"free-manual",doc)).status,200);
  const row=f.db.prepare("SELECT doc FROM pages WHERE slug='free-manual'").get();
  assert.deepEqual(JSON.parse(row.doc),doc);
  const attempts=[
    {...doc,blocks:[...doc.blocks,{id:"s4",type:"section",items:[{title:"Extra"}]}]},
    {...doc,theme:{...doc.theme,template:"xlv-atelier"}},
    {...doc,theme:{...doc.theme,canvas:"aurora"}},
    {...doc,blocks:[doc.blocks[0],{...doc.blocks[1],design:"stage-3d"},doc.blocks[2]]},
    {...doc,blocks:[doc.blocks[0],{...doc.blocks[1],items:[{title:"Image",imageUrl:"https://example.invalid/image.png"}]},doc.blocks[2]]},
    {...doc,blocks:[doc.blocks[0],{...doc.blocks[1],items:[{title:"Custom",col:6,row:2}]},doc.blocks[2]]}
  ];
  for(const attempt of attempts)assert.equal((await f.publish(actor,"free-manual",attempt)).status,403);
  assert.equal((await f.media(actor.email,actor.googleSub,"free-manual")).status,403);
  assert.equal((await f.call("/internal/ai/reserve",actor)).status,403);
  assert.equal(f.db.prepare("SELECT COUNT(*) n FROM pages WHERE user_id=?").get(id).n,1);
  assert.equal(f.objects.size,0);
  const publicPage=await edge.fetch(new Request(origin+"/free-manual"),f.env,f.ctx);
  assert.equal(publicPage.status,200);assert.match(await publicPage.text(),/class="wm"/);
  const hosted=await edge.fetch(new Request("https://free-manual.swink.my.id/"),f.env,f.ctx);
  assert.equal(hosted.status,200);const hostedHtml=await hosted.text();assert.match(hostedHtml,/class="wm"/);assert.match(hostedHtml,/rel="canonical" href="https:\/\/swink\.my\.id\/free-manual"/);
});
test("creator wildcard hostnames render public pages; canonical host owns account routes",async()=>{
  const f=fixture(),actor={email:"routing@example.invalid",googleSub:"grouting"};
  f.addUser(actor.email,actor.googleSub,"xrv");
  assert.equal((await f.publish(actor,"routing-stage")).status,200);
  const fetchHost=(host,path="/",method="GET")=>edge.fetch(new Request("https://"+host+path,{method,headers:{"cookie":f.cookie(actor.email,actor.googleSub)}}),f.env,f.ctx);
  const pub=await fetchHost("routing-stage.swink.my.id");
  assert.equal(pub.status,200);assert.equal(pub.headers.get("location"),null);
  const canonical=await edge.fetch(new Request(origin+"/routing-stage"),f.env,f.ctx);
  const html=await pub.text();
  assert.equal(html,await canonical.text());assert.match(html,/rel="canonical" href="https:\/\/swink\.my\.id\/routing-stage"/);
  assert.doesNotMatch(html,/class="wm"/);
  assert.match(pub.headers.get("content-security-policy"),/form-action https:\/\/swink\.my\.id;/);
  assert.equal((await fetchHost("routing-stage.swink.my.id","/","HEAD")).body,null);
  for(const path of ["/api/payments","/auth/me","/dev","/studio","/routing-stage","/robots.txt","/internal/account"])
    assert.equal((await fetchHost("routing-stage.swink.my.id",path)).status,404);
  assert.equal((await fetchHost("missing-stage.swink.my.id","/")).status,404);
  assert.equal((await fetchHost("bad.name.swink.my.id","/")).status,404);
  const www=await fetchHost("www.swink.my.id","/studio/?plan=free");
  assert.equal(www.status,301);assert.equal(www.headers.get("location"),origin+"/studio/?plan=free");
  assert.equal((await fetchHost("api.swink.my.id","/api/drafts")).status,404);
  assert.equal((await fetchHost("routing-stage.swink.my.id","/api/payments","POST")).status,403);
  assert.equal((await fetchHost("routing-stage.swink.my.id","/internal/account","POST")).status,403);
  // An already-approved mapping keeps its page, but never private endpoints.
  f.db.prepare("INSERT INTO custom_domains(hostname,page_id,status) SELECT ?,id,'active' FROM pages WHERE slug=?").run("creator.example.invalid","routing-stage");
  assert.equal((await fetchHost("creator.example.invalid","/")).status,200);
  assert.equal((await fetchHost("creator.example.invalid","/api/payments")).status,404);
  assert.equal((await fetchHost("creator.example.invalid","/api/fans/routing-stage","POST")).status,403);
  assert.equal(f.db.prepare("SELECT COUNT(*) n FROM payment_orders").get().n,0);
  assert.equal(f.db.prepare("SELECT COUNT(*) n FROM fans").get().n,0);
  f.db.prepare("UPDATE users SET plan_expires_at='2000-01-01T00:00:00Z' WHERE email=?").run(actor.email);
  const expired=await fetchHost("routing-stage.swink.my.id");assert.match(await expired.text(),/class="wm"/);
  assert.equal((await fetchHost("creator.example.invalid","/")).status,404);
  f.db.prepare("UPDATE users SET status='suspended' WHERE email=?").run(actor.email);
  assert.equal((await fetchHost("routing-stage.swink.my.id")).status,404);
});
test("custom domain onboarding does not mark DNS-only candidates active",async()=>{
 const f=fixture(),actor={email:"custom-domain@example.invalid",googleSub:"gcustom-domain"};
 f.addUser(actor.email,actor.googleSub,"xrv");
 assert.equal((await f.publish(actor,"domain-stage")).status,200);
 const res=await f.call("/internal/domains/verify",{...actor,slug:"domain-stage",hostname:"creator.example.invalid"});
 assert.equal(res.status,503);assert.equal((await res.json()).error,"custom_domain_not_available");
 assert.equal(f.db.prepare("SELECT COUNT(*) n FROM custom_domains").get().n,0);
});
test("stage capacity and owner identity; paid lifetime grant remains valid; expiry forbids write",async()=>{
  const f=fixture();const a={email:"xrv@example.invalid",googleSub:"gxrv"};f.addUser(a.email,a.googleSub,"xrv");
  assert.equal((await f.publish(a,"xrv-first")).status,200);
  assert.equal((await f.publish(a,"xrv-other")).status,409);
  assert.equal((await f.publish(a,"xrv-first")).status,200);
  const b={email:"xlv@example.invalid",googleSub:"gxlv"};f.addUser(b.email,b.googleSub,"xlv");
  assert.equal((await f.publish(b,"xrv-first")).status,409);
  for(let n=0;n<5;n++)assert.equal((await f.publish(b,"xlv-stage-"+n)).status,200);
  assert.equal((await f.publish(b,"xlv-stage-5")).status,409);
  f.db.prepare("UPDATE users SET plan_expires_at='2000-01-01T00:00:00Z' WHERE email=?").run(a.email);
  assert.equal((await f.publish(a,"xrv-first")).status,403);
  // The legacy record is preserved, no deletion or forced status mutation.
  assert.equal(f.db.prepare("SELECT status FROM pages WHERE slug='xrv-first'").get().status,"published");
});
test("media reserves bytes, keeps uploads private until referenced, prevents foreign/ref'd deletion",async()=>{
  const f=fixture();const a={email:"owner@example.invalid",googleSub:"gowner"};f.addUser(a.email,a.googleSub,"xrv");
  const other={email:"other@example.invalid",googleSub:"gother"};f.addUser(other.email,other.googleSub,"xrv");
  const upload=await f.media(a.email,a.googleSub,"media-stage");assert.equal(upload.status,200);const {key}=await upload.json();
  assert.equal((await edge.fetch(new Request(origin+"/media/"+key),f.env,f.ctx)).status,404);
  const doc=document({profile:{name:"Synthetic",avatarAssetId:key}});
  assert.equal((await f.publish(other,"other-stage",doc)).status,403);
  assert.equal((await f.publish(a,"media-stage",doc)).status,200);
  assert.equal((await edge.fetch(new Request(origin+"/media/"+key),f.env,f.ctx)).status,200);
  assert.equal((await f.call("/internal/media/remove",{...a,key})).status,409);
  assert.equal((await f.call("/internal/media/remove",{...other,key})).status,409);
  assert.equal((await f.publish(a,"media-stage",document())).status,200);
  assert.equal((await f.call("/internal/media/remove",{...a,key})).status,200);assert.equal(f.objects.size,0);
  for(let n=0;n<4;n++)assert.equal((await f.media(a.email,a.googleSub,"media-stage",fakeImage(1_200_000,n))).status,200);
  assert.equal((await f.media(a.email,a.googleSub,"media-stage",fakeImage(300_000))).status,409);
  assert.equal(f.db.prepare("SELECT SUM(bytes) n FROM creator_media").get().n,4_800_000);
});
test("payment requires verified session/identity and genuine evidence; duplicate proof and transfer reference fail",async()=>{
  const f=fixture();const email="paid@example.invalid",sub="gpaid";f.addUser(email,sub);
  const forged=await f.pay(email,sub,fakeImage(),"xrv",29000,"not-owner@example.invalid");assert.equal(forged.status,400);assert.equal(f.objects.size,0);
  const wrongAmount=await f.pay(email,sub,fakeImage(),"xrv",1);assert.equal(wrongAmount.status,400);
  const first=await f.pay(email,sub,fakeImage());assert.equal(first.status,201);const p=await first.json();
  assert.equal(f.db.prepare("SELECT plan FROM users WHERE email=?").get(email).plan,"free");
  assert.equal((await f.pay(email,sub,fakeImage())).status,409);assert.equal(f.objects.size,1);
  assert.equal((await f.review(p.payment_id,"confirmed","")).status,422);
  assert.equal((await f.review(p.payment_id,"confirmed","REFERENCE123",100,true)).status,422);
  assert.equal((await f.review(p.payment_id,"confirmed","REFERENCE123",29000,false)).status,422);
  assert.equal((await f.review(p.payment_id,"confirmed","REFERENCE123")).status,200);
  const user=f.db.prepare("SELECT plan,plan_expires_at FROM users WHERE email=?").get(email);assert.equal(user.plan,"xrv");
  assert.equal((await f.review(p.payment_id,"confirmed","OTHERREF123")).status,409);
  assert.equal(f.db.prepare("SELECT plan_expires_at FROM users WHERE email=?").get(email).plan_expires_at,user.plan_expires_at);
  const second=await f.pay(email,sub,fakeImage(33,1));assert.equal(second.status,201);const q=await second.json();
  assert.equal((await f.review(q.payment_id,"confirmed","reference-123")).status,409);
  assert.equal(f.db.prepare("SELECT status FROM payment_orders WHERE id=?").get(q.payment_id).status,"pending");
});
test("expired/forged session cannot submit proof; paid lifetime and unrelated legacy account are protected",async()=>{
  const f=fixture();const email="lifetime@example.invalid",sub="glife";f.addUser(email,sub,"xlv");
  const form=new FormData();form.set("email",email);
  const unauth=await edge.fetch(new Request(origin+"/api/payments",{method:"POST",body:form}),f.env,f.ctx);assert.equal(unauth.status,401);
  const stale=await edge.fetch(new Request(origin+"/api/payments",{method:"POST",headers:{"cookie":f.cookie(email,sub,{email_verified:false})},body:form}),f.env,f.ctx);assert.equal(stale.status,401);
  const p=await (await f.pay(email,sub,fakeImage())).json();
  assert.equal((await f.review(p.payment_id,"confirmed")).status,409);
  assert.equal(f.db.prepare("SELECT plan FROM users WHERE email=?").get(email).plan,"xlv");assert.equal(f.db.prepare("SELECT plan_expires_at FROM users WHERE email=?").get(email).plan_expires_at,null);
  f.db.prepare("INSERT INTO payment_orders(id,access_token_hash,email,customer_name,plan,amount,proof_key,proof_content_type) VALUES (?,?,?,?,?,?,?,?)").run("legacy","dummy","legacy@example.invalid","Fixture","xrv",29000,"payments/legacy/proof","image/png");
  f.objects.set("payments/legacy/proof",{bytes:fakeImage(),contentType:"image/png"});
  assert.equal((await f.review("legacy","confirmed","LEGACY12345")).status,409);
  assert.equal(f.db.prepare("SELECT COUNT(*) n FROM users WHERE email='legacy@example.invalid'").get().n,0);
});

test("two concurrent operators cannot activate one payment twice",async()=>{
  const f=fixture();const email="race@example.invalid",sub="grace";f.addUser(email,sub);
  const order=await(await f.pay(email,sub,fakeImage())).json();
  const results=await Promise.all([f.review(order.payment_id,"confirmed","REFRACE01"),f.review(order.payment_id,"confirmed","REFRACE02")]);
  assert.deepEqual(results.map(x=>x.status).sort(),[200,409]);
  assert.equal(f.db.prepare("SELECT COUNT(*) n FROM plan_events WHERE source='manual_qris'").get().n,1);
  assert.equal(f.db.prepare("SELECT COUNT(*) n FROM dev_audit WHERE action='payment.confirmed'").get().n,1);
  const days=f.db.prepare("SELECT julianday(plan_expires_at)-julianday('now') days FROM users WHERE email=?").get(email).days;
  assert.ok(days>29.99&&days<=30.001);
});
test("displayed photos are tier-limited even if every item uses external media",async()=>{
  const f=fixture();const a={email:"photolimit@example.invalid",googleSub:"gphoto"};f.addUser(a.email,a.googleSub,"xrv");
  const docs=n=>document({blocks:[{id:"photos",type:"photos",items:Array.from({length:n},(_,i)=>({url:"https://images.example.invalid/"+i+".webp"}))}]});
  assert.equal((await f.publish(a,"photos-site",docs(25))).status,200);
  assert.equal((await f.publish(a,"photos-site",docs(26))).status,403);
  f.db.prepare("UPDATE users SET plan='xlv' WHERE email=?").run(a.email);
  assert.equal((await f.publish(a,"photos-site",docs(50))).status,200);
  assert.equal((await f.publish(a,"photos-site",docs(51))).status,422);
});


function streamFixture(f,a,{niche="dj",slug="dj-stage",kind="video",type="video/mp4",body=Buffer.from([0,0,0,24,102,116,121,112,105,115,111,109,0,0,0,0]),length, cookie=true,originHeader}={}) {
  const headers={"content-type":type,"content-length":String(length??body.length)};
  if(cookie) headers.cookie=f.cookie(a.email,a.googleSub);
  if(originHeader) headers.origin=originHeader;
  return edge.fetch(new Request(origin+`/api/media/stream?slug=${slug}&niche=${niche}&kind=${kind}`,{method:"POST",headers,body}),f.env,f.ctx);
}
const enableStreams=f=>{f.env.MEDIA_STREAM_ENABLED="true";f.env.MEDIA_GLOBAL_BYTES="200000000";};
test("stream uploads are OFF by default, authenticated, paid and bounded by MIME + exact bytes",async()=>{
  const f=fixture(),a={email:"stream@example.invalid",googleSub:"gstream"};f.addUser(a.email,a.googleSub,"xrv");
  assert.equal((await streamFixture(f,a)).status,503);
  enableStreams(f);
  assert.equal((await streamFixture(f,a,{cookie:false})).status,401);
  assert.equal((await streamFixture(f,a,{originHeader:"https://forged.invalid"})).status,403);
  const free={email:"free2@example.invalid",googleSub:"gfree2"};f.addUser(free.email,free.googleSub);
  assert.equal((await streamFixture(f,free)).status,403);
  assert.equal((await streamFixture(f,a,{niche:"dev"})).status,415);
  assert.equal((await streamFixture(f,a,{kind:"logo",type:"image/jpeg",body:Buffer.from([255,216,255,0])})).status,415);
  assert.equal((await streamFixture(f,a,{body:Buffer.alloc(30)})).status,415);
  assert.equal((await streamFixture(f,a,{length:100})).status,502);
  assert.equal((await streamFixture(f,a,{length:10})).status,502);
  assert.equal((await streamFixture(f,a,{length:50_000_001})).status,413);
  assert.equal(f.db.prepare("SELECT COUNT(*) n FROM creator_media").get().n,0);
  assert.equal(f.objects.size,0);
});
test("typed stream objects stay private before publication; range, HEAD, attachment and niche binding",async()=>{
  const f=fixture(),a={email:"media2@example.invalid",googleSub:"gmedia2"};f.addUser(a.email,a.googleSub,"xlv");enableStreams(f);
  const v=await streamFixture(f,a);assert.equal(v.status,200);const video=(await v.json()).key;
  const p=await streamFixture(f,a,{kind:"pdf",type:"application/pdf",body:Buffer.from("%PDF-1.7 synthetic")});assert.equal(p.status,200);const pdf=(await p.json()).key;
  const logoResponse=await streamFixture(f,a,{kind:"logo",type:"image/png",body:fakeImage()});assert.equal(logoResponse.status,200);const logo=(await logoResponse.json()).key;
  const get=(key,headers={},method="GET")=>edge.fetch(new Request(origin+"/media/"+key,{method,headers}),f.env,f.ctx);
  assert.equal((await get(video)).status,404);
  assert.equal((await get(pdf)).status,404);
  const doc=document({blocks:[{id:"media",type:"media",items:[{kind:"video",assetId:video,title:"Fixture"},{kind:"pdf",assetId:pdf,title:"Fixture"}]},{id:"dj",type:"dj-showcase",variant:"vinyl",logoAssetId:logo,items:[{title:"Song"}]}]});
  assert.equal((await f.publish(a,"other-stage",doc)).status,403);
  assert.equal((await f.publish(a,"dj-stage",document({niche:"dev",profile:{name:"Fixture",avatarAssetId:logo}}))).status,403);
  assert.equal((await f.publish(a,"dj-stage",doc)).status,200);
  const range=await get(video,{range:"bytes=4-7"});assert.equal(range.status,206);assert.equal(range.headers.get("content-range"),"bytes 4-7/16");assert.equal(await range.text(),"ftyp");
  const suffix=await get(video,{range:"bytes=-2"});assert.equal(suffix.status,206);assert.equal((await suffix.arrayBuffer()).byteLength,2);
  assert.equal((await get(video,{range:"bytes=40-"})).status,416);
  assert.equal((await get(video,{range:"bytes=0-2,3-4"})).status,416);
  const head=await get(video,{},"HEAD");assert.equal(head.status,200);assert.equal(head.headers.get("content-length"),"16");assert.equal(await head.text(),"");
  const attachment=await get(pdf);assert.equal(attachment.status,200);assert.match(attachment.headers.get("content-disposition"),/^attachment/);
  assert.equal((await f.call("/internal/media/remove",{...a,key:video})).status,409);
  assert.equal((await f.publish(a,"dj-stage",document())).status,200);
  assert.equal((await get(video)).status,404);
});
test("ordinary, combined and global limits cover pending reservations across concurrent requests",async()=>{
  const f=fixture(),a={email:"quota2@example.invalid",googleSub:"gquota2"};const uid=f.addUser(a.email,a.googleSub,"xrv");enableStreams(f);
  const reserve=(key,bytes,niche)=>f.db.prepare("INSERT INTO creator_media(r2_key,user_id,bytes,kind,content_type,state,bound_slug,bound_niche,stream_kind) VALUES (?,?,?,'tile','image/png','reserved','dj-stage',?,'tile')").run(key,uid,bytes,niche);
  reserve("synthetic-ordinary",4_999_990,null);
  assert.equal((await streamFixture(f,a,{niche:"dev",kind:"tile",type:"image/png",body:fakeImage()})).status,409);
  reserve("synthetic-special",44_999_985,"dj");
  const both=await Promise.all([streamFixture(f,a),streamFixture(f,a)]);
  assert.deepEqual(both.map(x=>x.status).sort(),[200,409]);
  assert.equal(f.db.prepare("SELECT SUM(bytes) n FROM creator_media").get().n,49_999_991);
  const other={email:"quota3@example.invalid",googleSub:"gquota3"};f.addUser(other.email,other.googleSub,"xlv");f.env.MEDIA_GLOBAL_BYTES="50000000";
  assert.equal((await streamFixture(f,other,{slug:"xlv-stage"})).status,409);
  assert.equal((await f.media(other.email,other.googleSub,"xlv-stage")).status,409);
});

test("QRIS is fail-closed until verified merchant configuration is enabled",async()=>{
 const f=fixture();delete f.env.QRIS_PAYMENT_ENABLED;
 const res=await edge.fetch(new Request(origin+"/api/payments",{method:"POST"}),f.env,f.ctx);
 assert.equal(res.status,503);assert.equal((await res.json()).error,"payment_not_available");
});

test("AI provider budget is paid-only, persistent, atomic and globally capped",async()=>{
  const f=fixture();
  const free={email:"ai-free@example.invalid",googleSub:"ai-free"};
  f.addUser(free.email,free.googleSub,"free");
  assert.equal((await f.call("/internal/ai/reserve",free)).status,403);
  const creators=Array.from({length:11},(_,i)=>({email:`ai-${i}@example.invalid`,googleSub:`ai-${i}`}));
  for(const u of creators)f.addUser(u.email,u.googleSub,"xrv");
  const all=await Promise.all(creators.map(async u=>Promise.all(Array.from({length:4},async()=>{const r=await f.call("/internal/ai/reserve",u);assert.equal(r.status,200);return (await r.json()).allowed;}))));
  assert.equal(all.flat().filter(Boolean).length,30);
  assert.ok(all.every(a=>a.filter(Boolean).length<=3));
  assert.equal(f.db.prepare("SELECT SUM(calls) total FROM ai_request_budget").get().total,30);
});

test("developer lifetime plan and unlimited stage access are server-role bound",async()=>{
  const f=fixture();
  const dev={email:"developer@example.invalid",googleSub:"gdev-full"};
  const id=f.addUser(dev.email,dev.googleSub,"xlv");
  f.db.prepare("UPDATE users SET role='developer' WHERE id=?").run(id);
  assert.throws(()=>f.db.prepare("UPDATE users SET plan='free' WHERE id=?").run(id),/developer_lifetime_plan_required/);
  assert.throws(()=>f.db.prepare("UPDATE users SET plan_expires_at='2030-01-01' WHERE id=?").run(id),/developer_lifetime_plan_required/);
  const acct=await f.call("/internal/account",dev);
  assert.equal((await acct.json()).user.role,"developer");
  for(let n=0;n<7;n++) assert.equal((await f.publish(dev,"dev-stage-"+n)).status,200);
  assert.equal((await f.pay(dev.email,dev.googleSub)).status,409);
  assert.equal(f.db.prepare("SELECT COUNT(*) n FROM payment_orders").get().n,0);
  const creator={email:"fake-role@example.invalid",googleSub:"gfake"};f.addUser(creator.email,creator.googleSub,"free");
  assert.equal((await f.publish({...creator,role:"developer"},"fake-dev-stage")).status,403);
  assert.throws(()=>f.db.prepare("UPDATE users SET role='developer' WHERE email=?").run(creator.email),/developer_lifetime_plan_required/);
});

test("payment capability fails closed until operator-configured QR image digest is verified",async()=>{
  const f=fixture();const cfg=f.env.QRIS_MERCHANT_CONFIG;f.env.QRIS_PAYMENT_ENABLED="false";
  const get=(path)=>edge.fetch(new Request(origin+path),f.env,f.ctx);
  const cap=()=>get("/api/billing/capabilities");
  const qr=()=>get("/api/billing/merchant/qr.png");
  assert.deepEqual(await(await cap()).json(),{paymentEnabled:false});assert.equal((await qr()).status,404);
  const actor={email:"merchant@example.invalid",googleSub:"gmerchant"};f.addUser(actor.email,actor.googleSub);
  assert.equal((await f.pay(actor.email,actor.googleSub)).status,503);
  f.env.QRIS_PAYMENT_ENABLED="true";
  delete f.env.QRIS_MERCHANT_CONFIG;
  assert.deepEqual(await(await cap()).json(),{paymentEnabled:false});assert.equal((await f.pay(actor.email,actor.googleSub)).status,503);
  f.env.QRIS_MERCHANT_CONFIG=cfg;
  const c=await(await cap()).json();
  assert.equal(c.paymentEnabled,true);assert.equal(c.merchant.merchantName,"Synthetic Test Merchant");assert.deepEqual(c.prices,{xrv:29000,xlv:59000});
  const image=await qr();assert.equal(image.status,200);assert.equal(image.headers.get("content-type"),"image/png");
  const bad=(await edge.fetch(new Request("https://test-user.swink.my.id/api/billing/merchant/qr.png"),f.env,f.ctx));assert.equal(bad.status,404);
  f.merchantObjects.get(f.merchantKey).bytes[12]=9;
  assert.deepEqual(await(await cap()).json(),{paymentEnabled:false});assert.equal((await qr()).status,404);
  assert.equal((await f.pay(actor.email,actor.googleSub)).status,503);
  assert.equal(f.db.prepare("SELECT COUNT(*) n FROM payment_orders").get().n,0);
});

function draftFetch(f,actor,path,method="GET",body,originHeader){
  const headers={"content-type":"application/json"};
  if(actor)headers.cookie=f.cookie(actor.email,actor.googleSub);
  if(originHeader)headers.origin=originHeader;
  return edge.fetch(new Request(origin+path,{method,headers,...(body!==undefined?{body:JSON.stringify(body)}:{})}),f.env,f.ctx);
}
test("Free private draft opt-in shares the manual allowlist and never creates a public page",async()=>{
 const f=fixture(), actor={email:"free-draft-manual@example.invalid",googleSub:"g-free-draft"};
 f.addUser(actor.email,actor.googleSub,"free");
 f.env.DRAFTS_ENABLED="true";
 const payload={doc:document({theme:{preset:"neon",template:"free-stack",layout:"full",surface:"matte"}}),revision:null};
 const path="/api/drafts/free-draft-manual";
 assert.equal((await draftFetch(f,actor,path,"PUT",payload)).status,403);
 f.env.FREE_EDITOR_ENABLED="true";
 const saved=await draftFetch(f,actor,path,"PUT",payload);assert.equal(saved.status,200);
 const {revision}=await saved.json();
 assert.equal((await draftFetch(f,actor,"/api/drafts/second-free","PUT",payload)).status,409);
 const preview=await draftFetch(f,actor,path+"/preview?revision="+revision);
 assert.equal(preview.status,200);assert.match(await preview.text(),/class="wm"/);
 assert.equal((await draftFetch(f,actor,path,"PUT",{doc:{...payload.doc,theme:{...payload.doc.theme,template:"xlv-atelier"}},revision})).status,403);
 assert.equal(f.db.prepare("SELECT COUNT(*) n FROM pages").get().n,0);
 assert.equal(f.objects.size,0);
});
test("paid drafts are private, capped, CAS versioned and never published by saving",async()=>{
  const f=fixture(),a={email:"draft-owner@example.invalid",googleSub:"gdraftowner"},b={email:"draft-other@example.invalid",googleSub:"gdraftother"},fr={email:"draft-free@example.invalid",googleSub:"gdraftfree"};
  f.addUser(a.email,a.googleSub,"xrv");f.addUser(b.email,b.googleSub,"xlv");f.addUser(fr.email,fr.googleSub);
  const path="/api/drafts/private-stage",payload={doc:document(),revision:null};
  assert.equal((await draftFetch(f,a,path,"PUT",payload)).status,503);
  f.env.DRAFTS_ENABLED="true";
  assert.equal((await draftFetch(f,null,path)).status,401);
  assert.equal((await draftFetch(f,fr,path,"PUT",payload)).status,403);
  assert.equal((await draftFetch(f,a,path,"PUT",payload,"https://elsewhere.invalid")).status,403);
  assert.equal((await draftFetch(f,a,"/api/drafts/admin","PUT",payload)).status,400);
  assert.equal((await draftFetch(f,a,"/api/drafts/no","PUT",payload)).status,400);
  assert.equal((await draftFetch(f,a,path,"PUT",{doc:{...document(),evil:"x"},revision:null})).status,422);
  const first=await draftFetch(f,a,path,"PUT",payload);assert.equal(first.status,200);const rev=(await first.json()).revision;
  assert.equal((await draftFetch(f,b,path)).status,404);
  assert.equal((await draftFetch(f,a,path)).status,200);
  const listing=await (await draftFetch(f,a,"/api/drafts")).json();assert.equal(listing.drafts.length,1);assert.equal("doc" in listing.drafts[0],false);
  assert.equal(f.db.prepare("SELECT COUNT(*) n FROM pages").get().n,0);
  assert.equal((await edge.fetch(new Request(origin+"/private-stage"),f.env,f.ctx)).status,404);
  assert.equal((await draftFetch(f,a,"/api/drafts/other-stage","PUT",payload)).status,409);
  assert.equal((await draftFetch(f,b,path,"PUT",payload)).status,200); // drafts do not reserve public names
  const tabs=await Promise.all([draftFetch(f,a,path,"PUT",{doc:document(),revision:rev}),draftFetch(f,a,path,"PUT",{doc:document(),revision:rev})]);
  assert.deepEqual(tabs.map(x=>x.status).sort(),[200,409]);
  const latest=(await(await draftFetch(f,a,path)).json()).revision;
  assert.equal((await draftFetch(f,a,path+"?revision="+rev,"DELETE")).status,409);
  assert.equal((await draftFetch(f,b,path+"?revision="+latest,"DELETE")).status,409);
  assert.equal((await draftFetch(f,a,path+"?revision="+latest,"DELETE")).status,200);
  const newer=(await(await draftFetch(f,a,path,"PUT",payload)).json()).revision;
  assert.notEqual(newer,rev);
  assert.equal((await draftFetch(f,a,path+"?revision="+latest,"DELETE")).status,409);
  assert.equal(f.db.prepare("SELECT COUNT(*) n FROM creator_drafts").get().n,2);
  f.db.prepare("UPDATE users SET plan_expires_at='2000-01-01T00:00:00Z' WHERE email=?").run(a.email);
  assert.equal((await draftFetch(f,a,path)).status,403);
  assert.equal(f.db.prepare("SELECT COUNT(*) n FROM creator_drafts").get().n,2);
});
test("slug advisory and publish agree with alias ownership; concurrent distinct drafts honor count",async()=>{
  const f=fixture(),a={email:"check-a@example.invalid",googleSub:"gchecka"},b={email:"check-b@example.invalid",googleSub:"gcheckb"};f.addUser(a.email,a.googleSub,"xrv");f.addUser(b.email,b.googleSub,"xrv");f.env.DRAFTS_ENABLED="true";
  const availability=slug=>draftFetch(f,b,"/api/slugs/"+slug+"/availability");
  assert.equal((await (await availability("fresh-slug")).json()).available,true);
  assert.equal((await f.publish(a,"published-slug")).status,200);
  assert.equal((await (await availability("published-slug")).json()).available,false);
  const id=f.db.prepare("SELECT id FROM pages WHERE slug='published-slug'").get().id;
  f.db.prepare("INSERT INTO slug_aliases(old_slug,page_id) VALUES (?,?)").run("alias-slug",id);
  assert.equal((await (await availability("alias-slug")).json()).available,false);
  assert.equal((await f.publish(b,"alias-slug")).status,409);
  assert.equal((await draftFetch(f,b,"/api/drafts/alias-slug","PUT",{doc:document(),revision:null})).status,409);
  assert.equal((await draftFetch(f,b,"/api/slugs/fresh-slug/availability","PUT",{doc:document(),revision:null})).status,405);
  const attempts=await Promise.all([draftFetch(f,b,"/api/drafts/fresh-slug","PUT",{doc:document(),revision:null}),draftFetch(f,b,"/api/drafts/next-slug","PUT",{doc:document(),revision:null})]);
  assert.deepEqual(attempts.map(r=>r.status).sort(),[200,409]);
});
test("drafts protect owned media references privately; reject foreign media and byte oversize",async()=>{
  const f=fixture(),a={email:"draft-media@example.invalid",googleSub:"gdraftmedia"},b={email:"draft-foreign@example.invalid",googleSub:"gdraftforeign"};f.addUser(a.email,a.googleSub,"xrv");f.addUser(b.email,b.googleSub,"xrv");f.env.DRAFTS_ENABLED="true";
  const upload=await f.media(a.email,a.googleSub,"draft-media");assert.equal(upload.status,200);const {key}=await upload.json();
  const doc=document({profile:{name:"Synthetic",avatarAssetId:key}}),path="/api/drafts/draft-media";
  assert.equal((await draftFetch(f,b,path,"PUT",{doc,revision:null})).status,403);
  const saved=await draftFetch(f,a,path,"PUT",{doc,revision:null});assert.equal(saved.status,200);const {revision}=await saved.json();
  assert.equal((await edge.fetch(new Request(origin+"/media/"+key),f.env,f.ctx)).status,404);
  const preview="/api/drafts/_image?key="+encodeURIComponent(key);
  assert.equal((await draftFetch(f,b,preview)).status,404);
  const privatePhoto=await draftFetch(f,a,preview);assert.equal(privatePhoto.status,200);
  assert.equal(privatePhoto.headers.get("cache-control"),"private, no-store");
  assert.equal((await f.call("/internal/media/remove",{...a,key})).status,409);
  assert.equal((await draftFetch(f,a,path,"PUT",{doc:{...doc,junk:"x".repeat(70_000)},revision})).status,413);
  assert.equal((await draftFetch(f,a,path+"?revision="+revision,"DELETE")).status,200);
  assert.equal(f.db.prepare("SELECT COUNT(*) n FROM creator_draft_media_refs").get().n,0);
  assert.equal((await f.call("/internal/media/remove",{...a,key})).status,200);
});

test("scoped photo API is private, keeps Free locked and applies the correct DJ quota without enabling streaming",async()=>{
  const f=fixture(),a={email:"photo-a@example.invalid",googleSub:"photo-a"},b={email:"photo-b@example.invalid",googleSub:"photo-b"};
  const uid=f.addUser(a.email,a.googleSub,"xrv");f.addUser(b.email,b.googleSub,"free");
  const dataUrl="data:image/png;base64,"+fakeImage().toString("base64");
  const req=(actor,niche="dj",slug="photo-stage",over={})=>edge.fetch(new Request(origin+"/api/media/photo",{method:"POST",headers:{"content-type":"application/json",...(actor?{cookie:f.cookie(actor.email,actor.googleSub)}:{}),...(over.headers||{})},body:JSON.stringify({slug,niche,kind:"cover",dataUrl,email:b.email,googleSub:b.googleSub})}),f.env,f.ctx);
  assert.equal((await req(null)).status,401);assert.equal((await req(b)).status,403);
  assert.equal((await req(a,"dj","photo-stage",{headers:{origin:"https://evil.invalid"}})).status,403);
  assert.equal((await req(a,"invalid")).status,400);
  f.db.prepare("INSERT INTO creator_media(r2_key,user_id,bytes,kind,content_type,state) VALUES ('synthetic-ordinary',?,4999990,'tile','image/png','reserved')").run(uid);
  assert.equal((await req(a,"dev")).status,409);
  const r=await req(a);assert.equal(r.status,200,await r.clone().text());const key=(await r.json()).key;
  assert.deepEqual({...f.db.prepare("SELECT user_id,bound_slug,bound_niche FROM creator_media WHERE r2_key=?").get(key)},{user_id:uid,bound_slug:"photo-stage",bound_niche:"dj"});
  const wrong=await f.publish(a,"other-stage",document({profile:{name:"Test",coverAssetId:key}}));assert.equal(wrong.status,403);
  assert.equal((await f.publish(a,"photo-stage",document({profile:{name:"Test",coverAssetId:key}}))).status,200);
  assert.equal((await req(a,"dj","preview")).status,400);
  assert.equal(f.env.MEDIA_STREAM_ENABLED,undefined);
});

test("exact renderer draft preview is owner-only, revision-bound and never publishes or exposes private image",async()=>{
 const f=fixture(),a={email:"visual-preview@example.invalid",googleSub:"visual-preview"},b={email:"other-visual@example.invalid",googleSub:"other-visual"},fr={email:"free-visual@example.invalid",googleSub:"free-visual"};
 f.addUser(a.email,a.googleSub,"xrv");f.addUser(b.email,b.googleSub,"xlv");f.addUser(fr.email,fr.googleSub,"free");f.env.DRAFTS_ENABLED="true";
 const r=await f.media(a.email,a.googleSub,"visual-stage"), key=(await r.json()).key;
 const path="/api/drafts/visual-stage",doc=document({profile:{name:"Fixture",avatarAssetId:key},theme:{preset:"neon",layout:"flow",buttonShape:"pill"},blocks:[{id:"contact",type:"signup",channel:"email",label:"Contact"}]});
 const first=await draftFetch(f,a,path,"PUT",{doc,revision:null});assert.equal(first.status,200);const rev=(await first.json()).revision;
 const url=path+"/preview?revision="+rev;
 assert.equal((await draftFetch(f,null,url)).status,401);assert.equal((await draftFetch(f,fr,url)).status,403);assert.equal((await draftFetch(f,b,url)).status,404);
 assert.equal((await draftFetch(f,a,path+"/preview?revision=wrong")).status,409);
 assert.equal((await draftFetch(f,a,url,"PUT",{doc,revision:rev})).status,405);
 const preview=await draftFetch(f,a,url);assert.equal(preview.status,200);assert.match(preview.headers.get("cache-control"),/no-store/);assert.equal(preview.headers.get("x-robots-tag"),"noindex");
 const html=await preview.text();assert.match(html,/Draf privat/);assert.match(html,/id="pv-280"/);assert.match(html,/buttons-pill/);assert.match(html,/api\/drafts\/_image\?key=/);assert.doesNotMatch(html, /\/media\/visual-stage\/|type="submit"/);
 assert.equal(f.db.prepare("SELECT COUNT(*) n FROM pages").get().n,0);
 f.db.prepare("UPDATE users SET plan_expires_at='2000-01-01T00:00:00Z' WHERE email=?").run(a.email);assert.equal((await draftFetch(f,a,url)).status,403);
});

test("new Studio shape fields survive private draft, publish and CSP; no cross-plan or cross-owner access",async()=>{
 const f=fixture(),a={email:"shapes-xl@example.invalid",googleSub:"shapes-xl"},b={email:"shapes-xrv@example.invalid",googleSub:"shapes-xrv"},fr={email:"shapes-free@example.invalid",googleSub:"shapes-free"};
 f.addUser(a.email,a.googleSub,"xlv");f.addUser(b.email,b.googleSub,"xrv");f.addUser(fr.email,fr.googleSub,"free");f.env.DRAFTS_ENABLED="true";
 const upload=await f.media(a.email,a.googleSub,"shape-stage");assert.equal(upload.status,200);const {key}=await upload.json();
 const doc=document({niche:"dj",blocks:[
  {id:"clock",type:"section",title:"Live",layout:"grid",design:"countdown",countdownAt:"2030-01-01T13:00:00.000Z",items:[{title:"Next"}],style:{finish:"neon",glass:true}},
  {id:"text3d",type:"section",title:"Stage",layout:"grid",design:"stage-3d",items:[{title:"Creator",assetId:key,imageMode:"cover"}]},
  {id:"flow",type:"section",title:"Flow",layout:"grid",design:"flowchart",items:[{title:"Start"},{title:"Finish"}]}
 ]});
 const path="/api/drafts/shape-stage";
 assert.equal((await draftFetch(f,fr,path,"PUT",{doc,revision:null})).status,403);
 assert.equal((await draftFetch(f,b,path,"PUT",{doc,revision:null})).status,403);
 const saved=await draftFetch(f,a,path,"PUT",{doc,revision:null});assert.equal(saved.status,200);const {revision}=await saved.json();
 assert.deepEqual((await(await draftFetch(f,a,path)).json()).doc,doc);
 const preview=await draftFetch(f,a,path+"/preview?revision="+revision);assert.equal(preview.status,200);
 const html=await preview.text();assert.match(html,/data-sw-countdown/);assert.match(html,/data-finish="neon"/);assert.match(html,/section-photo-cover/);assert.doesNotMatch(html,/href="https:\/\/calendar\.google\.com/);
 assert.match(preview.headers.get("content-security-policy"),/script-src 'sha256-/);
 assert.equal((await f.publish(b,"shape-stage",doc)).status,403);
 assert.equal((await f.publish(a,"shape-stage",doc)).status,200);
 const live=await edge.fetch(new Request(origin+"/shape-stage"),f.env,f.ctx);assert.equal(live.status,200);
 const published=await live.text();assert.match(published,/calendar\.google\.com/);assert.match(published,/design-stage-3d/);assert.match(published,/data-finish="neon"/);assert.match(live.headers.get("content-security-policy"),/script-src 'sha256-[^']+' 'sha256-/);
 assert.deepEqual(JSON.parse(f.db.prepare("SELECT doc FROM pages WHERE slug='shape-stage'").get().doc),doc);
});

test("SoundCloud links persist in paid DJ drafts and publish only as trusted click-to-play embeds",async()=>{
 const f=fixture(),a={email:"soundqa@example.invalid",googleSub:"soundqa"},b={email:"soundfree@example.invalid",googleSub:"soundfree"};
 f.addUser(a.email,a.googleSub,"xrv");f.addUser(b.email,b.googleSub,"free");f.env.DRAFTS_ENABLED="true";
 const url="https://soundcloud.com/swink-qa/fixture-mixtape";
 const doc=document({niche:"dj",blocks:[{id:"dj-showcase",type:"dj-showcase",title:"DJ set",variant:"cassette",items:[{title:"Fixture track",url}]}]});
 const path="/api/drafts/sound-fixture";
 assert.equal((await draftFetch(f,b,path,"PUT",{doc,revision:null})).status,403);
 const saved=await draftFetch(f,a,path,"PUT",{doc,revision:null});assert.equal(saved.status,200);
 const {revision}=await saved.json();
 assert.deepEqual((await(await draftFetch(f,a,path)).json()).doc,doc);
 const preview=await draftFetch(f,a,path+"/preview?revision="+revision);assert.equal(preview.status,200);
 assert.doesNotMatch(await preview.text(),/<iframe|https:\/\/w\.soundcloud\.com\/player/);
 assert.equal((await f.publish(a,"sound-fixture",doc)).status,200);
 const published=await edge.fetch(new Request(origin+"/sound-fixture"),f.env,f.ctx);assert.equal(published.status,200);
 assert.match(published.headers.get("content-security-policy"),/frame-src[^;]+https:\/\/w\.soundcloud\.com;/);
 const html=await published.text();assert.match(html,/iframe class="soundcloud-player" src="https:\/\/w\.soundcloud\.com\/player\//);assert.match(html,/auto_play=false/);assert.match(html,/Buka di SoundCloud/);
});

test("billing routes fail closed even when called outside dashboard; no payment writes",async()=>{
  const f=fixture();const email="gate@example.invalid",sub="ggate";f.addUser(email,sub);
  f.env.QRIS_PAYMENT_ENABLED="false";
  const req=(path,body,foreign)=>new Request(origin+path,{method:"POST",headers:{"cookie":f.cookie(email,sub),"content-type":"application/json",...(foreign?{origin:foreign}:{})},body:JSON.stringify(body)});
  assert.equal((await edge.fetch(req("/api/billing/checkout",{plan:"xrv"}),f.env,f.ctx)).status,503);
  assert.equal((await f.pay(email,sub)).status,503);
  f.env.QRIS_PAYMENT_ENABLED="true";
  assert.equal((await edge.fetch(req("/api/billing/checkout",{plan:"xrv"},"https://other.example.invalid"),f.env,f.ctx)).status,403);
  assert.equal((await edge.fetch(req("/api/payments",{},"https://other.example.invalid"),f.env,f.ctx)).status,403);
  assert.equal(f.db.prepare("SELECT COUNT(*) n FROM payment_orders").get().n,0);
  assert.equal(f.objects.size,0);
});
test("billing history, status and receipts require verified ownership; disabled checkout preserves history",async()=>{
  const f=fixture();const a={email:"billing-a@example.invalid",sub:"gbilla"},b={email:"billing-b@example.invalid",sub:"gbillb"};
  f.addUser(a.email,a.sub);f.addUser(b.email,b.sub);
  const order=await (await f.pay(a.email,a.sub)).json();
  assert.equal(order.access_token,undefined);
  const get=(path,actor,host=origin)=>edge.fetch(new Request(host+path,{headers:actor?{cookie:f.cookie(actor.email,actor.sub)}:{}}),f.env,f.ctx);
  const status="/api/payments/"+order.payment_id;
  assert.equal((await get(status)).status,401);
  assert.equal((await get(status+"?token=any",b)).status,404);
  assert.equal((await get(status+"/receipt",b)).status,404);
  assert.equal((await get(status,a,"https://unrelated.example.invalid")).status,404);
  assert.equal((await get(status+"/receipt",a)).status,409);
  assert.equal((await get(status,a)).status,200);
  assert.equal((await (await get("/api/payments",b)).json()).payments.length,0);
  assert.equal((await f.review(order.payment_id,"confirmed","HISTORY123")).status,200);
  f.env.QRIS_PAYMENT_ENABLED="false";
  const history=await get("/api/payments",a);
  assert.equal(history.headers.get("cache-control"),"no-store");
  assert.deepEqual((await history.json()).payments.map(p=>[p.id,p.status]),[[order.payment_id,"confirmed"]]);
  assert.equal((await get(status+"/receipt",a)).status,200);
  assert.equal((await get(status+"/receipt",b)).status,404);
});


test("new slugs must also work as DNS hostnames, legacy pages and drafts stay readable",async()=>{
  const f=fixture(), actor={email:"hostname@example.invalid",googleSub:"g-hostname"};
  const id=f.addUser(actor.email,actor.googleSub,"xlv");f.env.DRAFTS_ENABLED="true";
  for(const slug of ["-leading","trailing-","---"]){
    const page=await f.publish(actor,slug);assert.equal(page.status,400);assert.equal((await page.json()).error,"invalid_hosted_slug");
    const availability=await draftFetch(f,actor,"/api/slugs/"+slug+"/availability");assert.deepEqual(await availability.json(),{ok:true,available:false});
    const save=await draftFetch(f,actor,"/api/drafts/"+slug,"PUT",{doc:document(),revision:null});assert.equal(save.status,400);
  }
  assert.equal(f.db.prepare("SELECT COUNT(*) n FROM pages").get().n,0);assert.equal(f.db.prepare("SELECT COUNT(*) n FROM creator_drafts").get().n,0);
  assert.equal((await f.publish(actor,"a-b")).status,200);
  assert.equal((await edge.fetch(new Request("https://a-b.swink.my.id/"),f.env,f.ctx)).status,200);
  f.db.prepare("INSERT INTO pages(user_id,slug,niche,doc,status) VALUES (?,?,?,?,?)").run(id,"-legacy","dj",JSON.stringify(document()),"published");
  assert.equal((await f.publish(actor,"-legacy")).status,200);
  assert.equal((await edge.fetch(new Request(origin+"/-legacy"),f.env,f.ctx)).status,200);
  const revision=crypto.randomUUID();
  f.db.prepare("INSERT INTO creator_drafts(user_id,slug,niche,doc,revision) VALUES (?,?,?,?,?)").run(id,"-legacy-draft","dj",JSON.stringify(document()),revision);
  const old=await draftFetch(f,actor,"/api/drafts/-legacy-draft");assert.equal(old.status,200);
  assert.equal((await draftFetch(f,actor,"/api/drafts/-legacy-draft","PUT",{doc:document(),revision})).status,200);
});

test("developer payment workflow enforces network, key, active developer, CSRF and exact settlement",async()=>{
  const f=fixture(), actor={email:"operator@example.invalid",googleSub:"goperator"},buyer={email:"buyer@example.invalid",googleSub:"gbuyer"};
  const op=f.addUser(actor.email,actor.googleSub,"xlv");f.db.prepare("UPDATE users SET role='developer' WHERE id=?").run(op);
  f.addUser(buyer.email,buyer.googleSub);f.env.DEV_ALLOW_IPS="192.0.2.10";f.env.DEV_ACCESS_KEY="local-only-test-key";
  const pay=await f.pay(buyer.email,buyer.googleSub);assert.equal(pay.status,201);const {payment_id:id}=await pay.json();
  const req=(path,{method="GET",body,ip="192.0.2.10",cookie,csrf}={})=>edge.fetch(new Request(origin+path,{method,headers:{"cf-connecting-ip":ip,"content-type":"application/json",...(cookie?{cookie}:{}),...(csrf?{"x-dev-csrf":csrf}:{})},...(body?{body:JSON.stringify(body)}:{})}),f.env,f.ctx);
  assert.equal((await req("/dev/api/payments",{ip:"192.0.2.11"})).status,403);
  assert.equal((await req("/dev/api/payments")).status,401);
  assert.equal((await req("/dev/login",{method:"POST",body:{email:buyer.email,key:f.env.DEV_ACCESS_KEY}})).status,401);
  const login=await req("/dev/login",{method:"POST",body:{email:actor.email,key:f.env.DEV_ACCESS_KEY}});assert.equal(login.status,200);
  const cookie=login.headers.get("set-cookie").split(";")[0];assert.match(login.headers.get("set-cookie"),/HttpOnly; Secure; SameSite=Strict/);
  const panel=await req("/dev/",{cookie});assert.equal(panel.status,200);const ui=await panel.text();assert.match(ui,/Pembayaran QRIS/);assert.match(ui,/Hasil review belum dapat dipastikan/);
  const csrf=ui.match(/const CSRF = "([A-Za-z0-9_-]+)"/)[1];
  const order=await req("/dev/api/payments",{cookie});assert.equal(order.status,200);assert.equal((await order.json()).payments[0].status,"pending");
  const proof=await req("/dev/api/payments/"+id+"/proof",{cookie});assert.equal(proof.status,200);assert.equal(proof.headers.get("content-disposition"),"attachment");
  const review={id,decision:"confirmed",transfer_reference:"LOCALREF123",settled_amount:29000,settlement_verified:true};
  assert.equal((await req("/dev/api/payments/review",{method:"POST",body:review,cookie})).status,403);
  assert.equal((await req("/dev/api/payments/review",{method:"POST",body:{...review,settled_amount:1},cookie,csrf})).status,422);
  assert.equal((await req("/dev/api/payments/review",{method:"POST",body:review,cookie,csrf})).status,200);
  assert.equal(f.db.prepare("SELECT plan FROM users WHERE email=?").get(buyer.email).plan,"xrv");
  assert.equal((await req("/dev/api/payments/review",{method:"POST",body:review,cookie,csrf})).status,409);
  assert.equal(f.db.prepare("SELECT COUNT(*) n FROM dev_audit WHERE action='payment.confirmed'").get().n,1);
});
