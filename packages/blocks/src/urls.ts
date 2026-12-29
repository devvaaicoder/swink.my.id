/** No network calls. Only construct navigation and official embed URLs from validated input. */
const MAX_URL = 500;
const YT_ID = /^[A-Za-z0-9_-]{11}$/;
const TT_ID = /^[0-9]{10,24}$/;
const HANDLE = /^[A-Za-z0-9_.-]{1,40}$/;

export function parseHttpsUrl(value: unknown): URL | null {
  if (typeof value !== "string" || value.length > MAX_URL || !/^https:\/\//i.test(value) || /[\x00-\x20\x7f\\]/.test(value)) return null;
  try {
    const u = new URL(value);
    return u.protocol === "https:" && u.hostname && !u.username && !u.password ? u : null;
  } catch { return null; }
}

/** Legacy IDs remain readable; newly uploaded media use a scoped R2 path. */
export function isSafeAssetId(value: unknown): value is string {
  return typeof value === "string" && /^(?:[A-Za-z0-9_-]{1,120}|[a-z0-9-]{1,24}\/[a-z0-9-]{1,64}\.(?:webp|png|jpg|pdf|mp3|m4a|mp4|webm|ogg))$/.test(value);
}

export function isTypedAssetId(value: unknown, kind: "image" | "audio" | "video" | "pdf", pngOnly = false): value is string {
  if (!isSafeAssetId(value)) return false;
  const extension = value.match(/\.([a-z0-9]+)$/)?.[1];
  if (pngOnly) return extension === "png";
  if (kind === "image") return !extension || ["png","jpg","webp"].includes(extension);
  return !!extension && ({audio:["mp3","m4a","ogg"],video:["mp4","webm"],pdf:["pdf"]}[kind]).includes(extension);
}

const PROVIDER = new Map<string, string>([
  ["ig", "instagram"], ["instagram", "instagram"], ["tt", "tiktok"], ["tiktok", "tiktok"],
  ["yt", "youtube"], ["youtube", "youtube"], ["x", "x"], ["twitter", "x"],
  ["sp", "spotify"], ["spotify", "spotify"], ["gh", "github"], ["github", "github"],
  ["line", "line"], ["wechat", "wechat"], ["wx", "wechat"],
  ["wa", "whatsapp"], ["whatsapp", "whatsapp"], ["threads", "threads"]
]);
const HOSTS: Record<string, readonly string[]> = {
  instagram: ["instagram.com", "www.instagram.com"], tiktok: ["tiktok.com", "www.tiktok.com", "vm.tiktok.com", "vt.tiktok.com"],
  youtube: ["youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be"], x: ["x.com", "www.x.com", "twitter.com", "www.twitter.com"],
  spotify: ["open.spotify.com", "spotify.com"], github: ["github.com", "www.github.com"],
  line: ["line.me", "lin.ee", "liff.line.me"], wechat: ["weixin.qq.com", "u.wechat.com", "work.weixin.qq.com"],
  whatsapp: ["wa.me", "api.whatsapp.com", "chat.whatsapp.com"], threads: ["threads.net", "www.threads.net", "threads.com", "www.threads.com"]
};
export function socialProvider(platform: string): string {
  return PROVIDER.get(platform.toLowerCase()) || platform.toLowerCase();
}
export function isWechatId(value: unknown): value is string {
  return typeof value === "string" && /^[A-Za-z][A-Za-z0-9_-]{5,19}$/.test(value);
}

/** URLs for brand-specific buttons must stay on that brand's recognized domain. Unknown labels are custom links. */
export function normalizeSocialUrl(platform: string, value: string): string | null {
  if (typeof value !== "string") return null;
  const key = socialProvider(platform);
  const v = value.trim();
  const hosts = Object.hasOwn(HOSTS, key) ? HOSTS[key] : undefined;
  if (!v || v.length > MAX_URL) return null;
  let candidate = v;
  if (!/^https:\/\//i.test(v) && v.includes("/")) candidate = `https://${v}`;
  const parsed = parseHttpsUrl(candidate);
  if (parsed) {
    if (hosts && (!hosts.includes(parsed.hostname) || parsed.port)) return null;
    return parsed.href;
  }
  const h = v.replace(/^@/, "");
  if (key === "whatsapp") {
    if (!/^\+?[1-9][0-9 ()-]{6,21}$/.test(v)) return null;
    const phone = v.replace(/\D/g, "");
    return phone.length >= 7 && phone.length <= 15 ? `https://wa.me/${phone}` : null;
  }
  // Official-account format only. A personal LINE ID and WeChat ID are not interchangeable with a URL.
  if (key === "line") return /^@[A-Za-z0-9_.-]{1,40}$/.test(v) ? `https://line.me/R/ti/p/${encodeURIComponent(v)}` : null;
  if (!HANDLE.test(h)) return null;
  switch (key) {
    case "instagram": return `https://www.instagram.com/${h}`;
    case "tiktok": return `https://www.tiktok.com/@${h}`;
    case "youtube": return `https://www.youtube.com/@${h}`;
    case "x": return `https://x.com/${h}`;
    case "threads": return `https://www.threads.com/@${h}`;
    case "github": return `https://github.com/${h}`;
    default: return null;
  }
}

export interface VideoEmbed {
  provider: "youtube" | "tiktok";
  id: string;
  href: string;
}

/** Exact trusted host and official video ID path. Short TikTok links cannot be resolved without a fetch. */
export function parseVideoEmbed(value: unknown): VideoEmbed | null {
  const u = parseHttpsUrl(value);
  if (!u || u.port) return null;
  const host = u.hostname.toLowerCase();
  if (typeof value !== "string" || !value.startsWith(`https://${host}/`)) return null;
  const path = u.pathname.replace(/\/$/, "");
  if (["youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be", "www.youtube-nocookie.com"].includes(host)) {
    if (host === "www.youtube-nocookie.com" && !path.startsWith("/embed/")) return null;
    const id = host === "youtu.be" ? path.slice(1) :
      path === "/watch" && u.searchParams.getAll("v").length === 1 ? u.searchParams.get("v") :
      path.match(/^\/(?:shorts|live|embed)\/([A-Za-z0-9_-]{11})$/)?.[1];
    if (id && YT_ID.test(id)) return { provider: "youtube", id, href: `https://www.youtube.com/watch?v=${id}` };
  }
  if (["tiktok.com", "www.tiktok.com", "m.tiktok.com"].includes(host)) {
    const id = path.match(/^\/@[A-Za-z0-9_.-]{1,40}\/video\/([0-9]{10,24})$/)?.[1] ||
      path.match(/^\/(?:player\/v1|embed\/v2)\/([0-9]{10,24})$/)?.[1];
    if (id && TT_ID.test(id)) return { provider: "tiktok", id, href: `https://www.tiktok.com/${path.startsWith("/@") ? path.slice(1) : "player/v1/" + id}` };
  }
  return null;
}

export function videoEmbedSrc(video: VideoEmbed, autoplay: boolean): string {
  if (video.provider === "youtube") {
    if (!YT_ID.test(video.id)) return "";
    // Keep native player controls, request inline muted autoplay; device policies still apply.
    return `https://www.youtube-nocookie.com/embed/${video.id}?autoplay=${autoplay ? 1 : 0}&mute=${autoplay ? 1 : 0}&playsinline=1`;
  }
  if (!TT_ID.test(video.id)) return "";
  return `https://www.tiktok.com/player/v1/${video.id}?autoplay=${autoplay ? 1 : 0}&muted=${autoplay ? 1 : 0}`;
}

// SoundCloud public track and playlist permalinks only. Never resolve unknown
// URLs server-side or accept private share tokens as part of a public page.
export function soundCloudPermalink(value: unknown): string | null {
  const u=parseHttpsUrl(value);
  if(!u||u.port||!["soundcloud.com","www.soundcloud.com"].includes(u.hostname)||u.searchParams.has("secret_token"))return null;
  const path=u.pathname.replace(/\/$/,"");
  const match=path.match(/^\/([a-z0-9_-]{1,100})\/(?:sets\/)?[a-z0-9_-]{1,150}$/i);
  if(!match||["discover","search","stream","you","charts","upload","settings","pages","terms-of-use"].includes(match[1]!.toLowerCase()))return null;
  return "https://soundcloud.com"+path;
}

export function soundCloudPlayer(value: unknown): { href:string; src:string; height:number } | null {
  const href=soundCloudPermalink(value);
  if(!href)return null;
  const height=new URL(href).pathname.split("/").length===4?360:166;
  const params=new URLSearchParams({url:href,auto_play:"false",show_comments:"false",show_artwork:"true",show_reposts:"false",show_teaser:"false",single_active:"true",visual:"false"});
  return {href,src:"https://w.soundcloud.com/player/?"+params.toString(),height};
}
