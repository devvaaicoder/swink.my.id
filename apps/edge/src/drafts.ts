import { COUNTDOWN_SCRIPT_HASH, enforcePlanOnDoc, collectPageAssetRefs, validatePageDoc, renderPublicPage, escapeHtml, PLAN_ENTITLEMENTS, type PlanId, type PageDocument } from "../../../packages/blocks/src/index.js";

interface DraftEnv { DB: D1Database; ASSETS?: R2Bucket; PUBLIC_ORIGIN: string; DRAFTS_ENABLED?: string; FREE_EDITOR_ENABLED?: string }
interface Creator { id: number; googleSub: string; plan: PlanId }
interface DraftRow {slug:string;niche:string;doc:string;revision:string;updated_at:string}
const ACTIVE="(plan_expires_at IS NULL OR plan_expires_at = '' OR julianday(plan_expires_at) > julianday('now'))";
const MAX_BYTES=65_536;
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const result=(data:unknown,status=200)=>Response.json(data,{status,headers:{"cache-control":"no-store","x-robots-tag":"noindex"}});
const availableSQL=`NOT EXISTS(SELECT 1 FROM pages WHERE slug=? AND user_id!=?)
  AND (EXISTS(SELECT 1 FROM pages WHERE slug=? AND user_id=?) OR NOT EXISTS(SELECT 1 FROM slug_aliases WHERE old_slug=?))`;
const grantSQL=`EXISTS(SELECT 1 FROM users WHERE id=? AND google_sub=? AND status='active' AND plan=? AND ${ACTIVE})`;
function representation(row:DraftRow) {return {slug:row.slug,niche:row.niche,doc:JSON.parse(row.doc),revision:row.revision,updatedAt:row.updated_at};}
async function boundedJSON(req:Request):Promise<unknown> {
  const declared=req.headers.get("content-length");
  if(declared!==null && (!/^\d+$/.test(declared)||Number(declared)>MAX_BYTES+1024)) throw new Error("payload_too_large");
  if(!req.body) throw new Error("invalid_json");
  const reader=req.body.getReader(),decoder=new TextDecoder("utf-8",{fatal:true,ignoreBOM:false});
  let count=0,text="";
  try {while(true){const part=await reader.read();if(part.done)break;count+=part.value.byteLength;if(count>MAX_BYTES+1024)throw new Error("payload_too_large");text+=decoder.decode(part.value,{stream:true});}text+=decoder.decode();return JSON.parse(text);}
  catch(err){await reader.cancel().catch(()=>{});throw err;}
}
async function draftAssets(env:DraftEnv,actor:Creator,slug:string,doc:PageDocument):Promise<string[]|null> {
  const refs=collectPageAssetRefs(doc,[env.PUBLIC_ORIGIN]);
  if(!refs.length)return [];
  const keys=[...new Set(refs.map(ref=>ref.id))];
  const rows=await env.DB.prepare("SELECT r2_key,user_id,state,content_type,bound_slug,bound_niche FROM creator_media WHERE r2_key IN (SELECT value FROM json_each(?))")
    .bind(JSON.stringify(keys)).all<{r2_key:string;user_id:number;state:string;content_type:string;bound_slug:string|null;bound_niche:string|null}>();
  const byKey=new Map(rows.results.map(row=>[row.r2_key,row]));
  for(const ref of refs) {
    const row=byKey.get(ref.id);
    if(!row||row.user_id!==actor.id||row.state!=="ready")return null;
    const kind=row.content_type==="application/pdf"?"pdf":row.content_type.split("/")[0];
    if(kind!==ref.kind||(ref.pngOnly&&row.content_type!=="image/png")||
      (row.bound_slug&&(row.bound_slug!==slug||row.bound_niche!==doc.niche)))return null;
  }
  return keys;
}

export async function handleCreatorDraft(req:Request,url:URL,env:DraftEnv,user:Creator|null,slug:string|null,isReserved:(slug:string)=>boolean):Promise<Response>{
  if(env.DRAFTS_ENABLED!=="true")return result({error:"drafts_disabled"},503);
  if(!user)return result({error:"login_required"},401);
  const limits=PLAN_ENTITLEMENTS[user.plan];
  if(!limits.canPublish||(user.plan==="free"&&env.FREE_EDITOR_ENABLED!=="true"))return result({error:"plan_required"},403);
  const grant=[user.id,user.googleSub,user.plan];
  if(slug&&isReserved(slug))return result({error:"reserved_slug"},400);
  if(slug===null&&req.method==="GET"){
    const rows=await env.DB.prepare(`SELECT slug,niche,revision,updated_at FROM creator_drafts WHERE user_id=? AND ${grantSQL} ORDER BY updated_at DESC,slug`).bind(user.id,...grant).all<Omit<DraftRow,"doc">>();
    return result({ok:true,drafts:rows.results.map(x=>({slug:x.slug,niche:x.niche,revision:x.revision,updatedAt:x.updated_at}))});
  }
  if(!slug)return result({error:"invalid_method"},405);
  if(url.pathname.endsWith("/availability")){
    if(req.method!=="GET")return result({error:"invalid_method"},405);
    if(!/^[a-z0-9][a-z0-9-]{1,22}[a-z0-9]$/.test(slug))return result({ok:true,available:false});
    const row=await env.DB.prepare(`SELECT CASE WHEN ${availableSQL} THEN 1 ELSE 0 END AS available WHERE ${grantSQL}`)
      .bind(slug,user.id,slug,user.id,slug,...grant).first<{available:number}>();
    if(!row)return result({error:"plan_changed"},403);
    return result({ok:true,available:row.available===1});
  }
  const lookup=()=>env.DB.prepare(`SELECT slug,niche,doc,revision,updated_at FROM creator_drafts WHERE user_id=? AND slug=? AND ${grantSQL}`).bind(user.id,slug,...grant).first<DraftRow>();
  if(url.pathname.endsWith("/preview")){
    if(req.method!=="GET")return result({error:"invalid_method"},405);
    const row=await lookup();
    if(!row)return result({error:"draft_not_found"},404);
    const revision=url.searchParams.get("revision");
    if(!revision||revision!==row.revision)return result({error:"draft_revision_changed"},409);
    let doc:unknown;try{doc=JSON.parse(row.doc);}catch{return result({error:"invalid_page_doc"},422);}
    if(!validatePageDoc(doc)||!enforcePlanOnDoc(doc,user.plan).ok)return result({error:"plan_limit_exceeded"},403);
    const keys=await draftAssets(env,user,slug,doc);
    if(!keys)return result({error:"invalid_media_owner_or_scope"},403);
    const previewDoc={...doc,seo:{...doc.seo,indexable:false}};
    let html=renderPublicPage(previewDoc,slug,env.PUBLIC_ORIGIN,{plan:user.plan,preview:"draft"});
    // Private image references are fetched only through the authenticated draft owner route.
    for(const key of keys){
      if(!/\.(?:png|jpg|webp)$/.test(key))continue;
      const publicUrl=escapeHtml(env.PUBLIC_ORIGIN+"/media/"+key.split("/").map(encodeURIComponent).join("/"));
      const privateUrl=escapeHtml(env.PUBLIC_ORIGIN+"/api/drafts/_image?key="+encodeURIComponent(key));
      html=html.split(publicUrl).join(privateUrl);
    }
    return new Response(html,{headers:{"content-type":"text/html; charset=utf-8","cache-control":"private, no-store","x-robots-tag":"noindex","content-security-policy":`default-src 'none'; style-src 'unsafe-inline'; img-src 'self' https:; form-action 'none'; frame-src 'none'; media-src 'none'; script-src '${COUNTDOWN_SCRIPT_HASH}'; frame-ancestors 'none'`}});
  }
  if(req.method==="GET"){const row=await lookup();return row?result({ok:true,...representation(row)}):result({error:"draft_not_found"},404);}
  if(req.method==="DELETE"){
    const revision=url.searchParams.get("revision")||"";
    if(!UUID.test(revision))return result({error:"invalid_revision"},400);
    const deleted=await env.DB.prepare(`DELETE FROM creator_drafts WHERE user_id=? AND slug=? AND revision=? AND ${grantSQL}`).bind(user.id,slug,revision,...grant).run();
    return deleted.meta.changes?result({ok:true}):result({error:"draft_conflict_or_not_found"},409);
  }
  if(req.method!=="PUT")return result({error:"invalid_method"},405);
  let p:unknown;try{p=await boundedJSON(req);}catch(e){const large=e instanceof Error&&e.message==="payload_too_large";return result({error:large?"draft_too_large":"invalid_json"},large?413:400);}
  if(!p||typeof p!=="object"||Array.isArray(p)||Object.keys(p).some(k=>k!=="doc"&&k!=="revision"))return result({error:"invalid_draft"},400);
  const {doc,revision}=p as {doc:unknown;revision:unknown};
  if(revision!==null&&(typeof revision!=="string"||!UUID.test(revision)))return result({error:"invalid_revision"},400);
  if(revision===null&&!/^[a-z0-9][a-z0-9-]{1,22}[a-z0-9]$/.test(slug))return result({error:"invalid_hosted_slug"},400);
  if(!validatePageDoc(doc))return result({error:"invalid_page_doc"},422);
  const encoded=JSON.stringify(doc);
  if(new TextEncoder().encode(encoded).byteLength>MAX_BYTES)return result({error:"draft_too_large"},413);
  const planCheck=enforcePlanOnDoc(doc,user.plan);
  if(!planCheck.ok)return result({error:"plan_limit_exceeded",reasons:planCheck.reasons},403);
  const refs=await draftAssets(env,user,slug,doc);
  if(!refs)return result({error:"invalid_media_owner_or_scope"},403);
  const next=crypto.randomUUID(), keys=JSON.stringify(refs);
  const existingCheck=revision===null
    ? "NOT EXISTS(SELECT 1 FROM creator_drafts WHERE user_id=? AND slug=?) AND (SELECT COUNT(*) FROM creator_drafts WHERE user_id=?) < ?"
    : "EXISTS(SELECT 1 FROM creator_drafts WHERE user_id=? AND slug=? AND revision=?)";
  const existingArgs=revision===null?[user.id,slug,user.id,limits.maxStagesPerAccount]:[user.id,slug,revision];
  const save=env.DB.prepare(`INSERT INTO creator_drafts(user_id,slug,niche,doc,revision,updated_at)
    SELECT ?,?,?,?,?,datetime('now') WHERE ${grantSQL} AND ${availableSQL} AND ${existingCheck}
    AND (SELECT COUNT(*) FROM creator_media WHERE user_id=? AND state='ready' AND r2_key IN (SELECT value FROM json_each(?))
      AND (bound_slug IS NULL OR (bound_slug=? AND bound_niche=?)))=?
    ON CONFLICT(user_id,slug) DO UPDATE SET niche=excluded.niche,doc=excluded.doc,revision=excluded.revision,updated_at=excluded.updated_at`)
    .bind(user.id,slug,doc.niche,encoded,next,...grant,slug,user.id,slug,user.id,slug,...existingArgs,user.id,keys,slug,doc.niche,refs.length);
  const claimed="EXISTS(SELECT 1 FROM creator_drafts WHERE user_id=? AND slug=? AND revision=?)";
  const clear=env.DB.prepare(`DELETE FROM creator_draft_media_refs WHERE user_id=? AND slug=? AND ${claimed}`).bind(user.id,slug,user.id,slug,next);
  const insert=env.DB.prepare(`INSERT INTO creator_draft_media_refs(user_id,slug,r2_key) SELECT ?,?,value FROM json_each(?) WHERE ${claimed}`).bind(user.id,slug,keys,user.id,slug,next);
  const [saved]=await env.DB.batch([save,clear,insert]);
  if(!saved?.meta.changes)return result({error:"draft_conflict_slug_or_limit"},409);
  // Avoid returning another tab's later update as if it were our own.
  return result({ok:true,slug,niche:doc.niche,doc,revision:next,updatedAt:new Date().toISOString()});
}

/** Authenticated thumbnail route, never a public or transferable media URL. */
export async function handleDraftImage(url:URL,env:DraftEnv,user:Creator|null):Promise<Response>{
  if(env.DRAFTS_ENABLED!=="true")return result({error:"drafts_disabled"},503);
  if(!user||!PLAN_ENTITLEMENTS[user.plan].canUsePaidFeatures)return result({error:"plan_required"},403);
  const key=url.searchParams.get("key")||"";
  if(!/^[a-z0-9-]{1,24}\/[a-z0-9-]{1,64}\.(?:png|jpg|webp)$/.test(key))return result({error:"invalid_key"},400);
  const row=await env.DB.prepare(`SELECT m.content_type FROM creator_media m
    WHERE m.r2_key=? AND m.user_id=? AND m.state='ready' AND m.content_type IN ('image/png','image/jpeg','image/webp')
      AND EXISTS(SELECT 1 FROM creator_draft_media_refs r WHERE r.r2_key=m.r2_key AND r.user_id=m.user_id)
      AND ${grantSQL}`).bind(key,user.id,user.id,user.googleSub,user.plan).first<{content_type:string}>();
  if(!row||!env.ASSETS)return result({error:"not_found"},404);
  const object=await env.ASSETS.get(key);
  if(!object)return result({error:"not_found"},404);
  return new Response(object.body,{headers:{"content-type":row.content_type,"cache-control":"private, no-store","x-content-type-options":"nosniff","content-security-policy":"default-src 'none'; sandbox","x-robots-tag":"noindex","cross-origin-resource-policy":"same-origin"}});
}
