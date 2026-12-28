// Minimal, bounded content sniffing. This is not malware scanning, media
// decoding, copyright verification, or a substitute for content moderation.
const content = {
  "image/png": ["png", "image"],
  "image/jpeg": ["jpg", "image"],
  "image/webp": ["webp", "image"],
  "application/pdf": ["pdf", "pdf"],
  "audio/mpeg": ["mp3", "audio"],
  "audio/mp4": ["m4a", "audio"],
  "audio/ogg": ["ogg", "audio"],
  "video/mp4": ["mp4", "video"],
  "video/webm": ["webm", "video"],
} as const;
export type StreamContentType = keyof typeof content;
export const STREAM_MAX_BYTES = 100_000_000;
export const STREAM_IMAGE_MAX_BYTES = 3_000_000;
export const STREAM_KEY = /^[a-z0-9-]{3,24}\/(?:logo|avatar|cover|tile|background|pdf|audio|video)-[a-f0-9]{24}\.(?:png|jpg|webp|pdf|mp3|m4a|ogg|mp4|webm)$/;
export function streamFormat(type: string, kind: string) {
  if (!Object.hasOwn(content, type)) return null;
  const [ext, category] = content[type as StreamContentType];
  if (category === "image") {
    if (!["logo", "avatar", "cover", "tile", "background"].includes(kind) || (kind === "logo" && type !== "image/png")) return null;
  } else if (category !== kind) return null;
  return { ext, category };
}
export function extendedNiche(niche: string) { return niche === "dj" || niche === "apartment"; }
export function validNiche(niche: string) { return ["dj","dev","yt","sm","gm","apartment"].includes(niche); }
export function globalBudget(raw?: string): number | null {
  if (!raw || !/^[1-9][0-9]*$/.test(raw)) return null;
  const budget = Number(raw);
  return Number.isSafeInteger(budget) && budget <= 10_000_000_000 ? budget : null;
}
function at(bytes: Uint8Array, offset: number, expected: number[]) { return expected.every((x,i)=>bytes[offset+i]===x); }
function ascii(bytes: Uint8Array, offset: number, s: string) { return at(bytes,offset,[...s].map(x=>x.charCodeAt(0))); }
export function matchesStream(bytes: Uint8Array, type: string): boolean {
  if (type === "image/png") return at(bytes,0,[137,80,78,71,13,10,26,10]);
  if (type === "image/jpeg") return at(bytes,0,[255,216,255]);
  if (type === "image/webp") return ascii(bytes,0,"RIFF") && ascii(bytes,8,"WEBP");
  if (type === "application/pdf") return ascii(bytes,0,"%PDF-");
  if (type === "audio/mpeg") return ascii(bytes,0,"ID3") || (bytes[0]===255 && ((bytes[1]||0)&0xe0)===0xe0);
  if (type === "audio/mp4" || type === "video/mp4") return ascii(bytes,4,"ftyp");
  if (type === "audio/ogg") return ascii(bytes,0,"OggS");
  if (type === "video/webm") return at(bytes,0,[0x1a,0x45,0xdf,0xa3]);
  return false;
}
// Read at most 16 bytes into a separate prefix. Retain only the chunks
// already pulled (normally one), then forward them and the remainder with
// backpressure and an exact length check. Never concatenate the whole body.
export async function checkedBody(body: ReadableStream<Uint8Array>, length: number, type: string): Promise<ReadableStream<Uint8Array>> {
  const reader = body.getReader();
  const prefix = new Uint8Array(Math.min(16, length));
  const buffered: Uint8Array[] = [];
  let filled=0, received=0;
  try {
    while(filled<prefix.length) {
      const item=await reader.read();
      if(item.done) throw new Error("short_body");
      if(!item.value.byteLength) continue;
      received+=item.value.byteLength;
      if(received>length) throw new Error("oversize_body");
      const take=Math.min(prefix.length-filled,item.value.byteLength);
      prefix.set(item.value.subarray(0,take),filled);filled+=take;buffered.push(item.value);
    }
    if(!matchesStream(prefix,type)) throw new Error("invalid_media_magic");
  } catch(e) { await reader.cancel().catch(()=>{}); throw e; }
  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      try {
        if(buffered.length) {controller.enqueue(buffered.shift()!);return;}
        const item=await reader.read();
        if(item.done) {if(received!==length) throw new Error("short_body");controller.close();return;}
        received+=item.value.byteLength;
        if(received>length) throw new Error("oversize_body");
        controller.enqueue(item.value);
      } catch(e) { controller.error(e);await reader.cancel().catch(()=>{}); }
    },
    async cancel(reason) { await reader.cancel(reason).catch(()=>{}); }
  });
}
export function parseRange(value: string|null, size: number): {offset:number;length:number} | null | false {
  if(value===null) return null;
  const m=/^bytes=(\d*)-(\d*)$/.exec(value);
  if(!m || (!m[1]&&!m[2]) || size<=0) return false;
  const a=m[1]?Number(m[1]):null,b=m[2]?Number(m[2]):null;
  if((a!==null&&!Number.isSafeInteger(a))||(b!==null&&!Number.isSafeInteger(b))) return false;
  if(a===null) return b!>0?{offset:Math.max(0,size-b!),length:Math.min(size,b!)}:false;
  if(a>=size || (b!==null&&b<a)) return false;
  return {offset:a,length:Math.min(size-1,b??size-1)-a+1};
}
