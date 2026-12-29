// Derived from packages/blocks/page.schema.json (single source of truth).

export type Niche = "dj" | "dev" | "yt" | "sm" | "gm" | "apartment";

export interface ImageCrop { x: number; y: number; zoom: number; }
export interface Profile {
  name: string;
  bio?: string;
  avatarAssetId?: string;
  coverAssetId?: string;
  avatarCrop?: ImageCrop;
  coverCrop?: ImageCrop;
  socials?: Record<string, string>;
}

export type SurfaceId = "pastel" | "clay" | "matte" | "abstract" | "doodle";
export type TemplateId = "free-portrait" | "free-stack" | "free-grid" | "xrv-pastel" | "xrv-clay" | "xrv-matte" | "xrv-abstract" | "xrv-doodle" | "xlv-atelier" | "xlv-mosaic" | "xlv-gallery" | "xlv-editorial" | "xlv-arcade" | "xrv-niche-dj" | "xrv-niche-dev" | "xrv-niche-yt" | "xrv-niche-sm" | "xrv-niche-gm" | "xrv-niche-apartment";
export interface Theme {
  template?: TemplateId;
  surface?: SurfaceId;
  layout?: "full" | "flow";
  buttonShape?: "rounded" | "pill" | "square";
  sectionShape?: "soft" | "square" | "round";
  preset: string;
  accent?: string;
  lite?: boolean;
  backgroundAssetId?: string;
  canvas?: "aurora" | "prism" | "borealis" | "sunset" | "silk";
  font?: "system" | "mono" | "serif" | "rounded";
}

export interface Seo {
  indexable?: boolean;
  metaDescription?: string;
}

export interface BlockStyle {
  border?: {
    color?: string;
    width?: 0 | 1 | 2 | 3 | 4;
    radius?: number;
  };
  glass?: boolean;
  finish?: "none" | "solid" | "soft" | "neon" | "minimal";
}

export type BlockLayout = "list" | "grid";

export interface LinkItem {
  style?: BlockStyle;
  label: string;
  url: string;
  featured?: boolean;
  rel?: "ugc" | "sponsored";
  showFrom?: string;
  showUntil?: string;
}

export interface LinksBlock {
  layout?: BlockLayout;
  style?: BlockStyle;
  id: string;
  type: "links";
  /** Legacy Studio documents included a title; retain compatibility. */
  title?: string;
  items: LinkItem[];
}

export interface GigScheduleItem {
  title: string;
  startDate: string;
  venue: string;
  city: string;
  ticketUrl?: string;
}

export interface GigScheduleBlock {
  style?: BlockStyle;
  id: string;
  type: "gig-schedule";
  items: GigScheduleItem[];
}

export interface MixtapeItem {
  title: string;
  platform: "soundcloud" | "spotify" | "youtube" | "mixcloud";
  url: string;
  minutes?: number;
}

export interface MixtapeBlock {
  style?: BlockStyle;
  id: string;
  type: "mixtape";
  items: MixtapeItem[];
}

export interface RepoItem {
  name: string;
  url: string;
  description?: string;
}

export interface RepoBlock {
  style?: BlockStyle;
  id: string;
  type: "repo";
  items: RepoItem[];
}

export interface CodeSnippetBlock {
  style?: BlockStyle;
  id: string;
  type: "code-snippet";
  language: string;
  code: string;
}

export interface VideoBlock {
  style?: BlockStyle;
  id: string;
  type: "video";
  /** Legacy identifier; new video embeds use a provider URL. */
  youtubeId?: string;
  url?: string;
  autoplay?: boolean;
  aspect?: "landscape" | "portrait";
  title?: string;
}

export interface LiveScheduleItem {
  title: string;
  startDate: string;
  platform: "twitch" | "youtube" | "tiktok" | "kick" | "discord";
  url?: string;
}

export interface LiveScheduleBlock {
  style?: BlockStyle;
  id: string;
  type: "live-schedule";
  items: LiveScheduleItem[];
}

export interface DonateBlock {
  style?: BlockStyle;
  id: string;
  type: "donate";
  label: string;
  method?: "qris" | "external";
  url?: string;
}

export interface SignupBlock {
  style?: BlockStyle;
  id: string;
  type: "signup";
  label: string;
  channel: "email" | "whatsapp";
}

export interface MediaKitBlock {
  style?: BlockStyle;
  id: string;
  type: "media-kit";
  contactLabel: string;
  contactUrl: string;
  pdfUrl?: string;
}

export type ApartmentDuration = "3 jam" | "6 jam" | "9 jam" | "12 jam" | "24 jam" | "harian";

export interface ApartmentCatalogBlock {
  style?: BlockStyle;
  id: string;
  type: "apartment-catalog";
  title?: string;
  subtitle?: string;
  banners?: Array<{ title: string; desc?: string; imageUrl?: string; ctaLabel?: string; ctaUrl?: string }>;
  units: Array<{
    name: string;
    location?: string;
    stayType: "stay" | "transit";
    capacity?: string;
    amenities?: string[];
    durations: Array<{ duration: ApartmentDuration; price: number; originalPrice?: number; promo?: string }>;
    bookingUrl?: string;
    photoAssetIds?: string[];
    videoAssetId?: string;
    pdfAssetId?: string;
  }>;
}

export type LandingVariant = "lp-hero" | "lp-faq" | "lp-pricing" | "lp-testi" | "lp-lead";

export interface LandingBlock {
  style?: BlockStyle;
  id: string;
  type: "landing";
  variant: LandingVariant;
  title?: string;
  items: Array<{ title: string; desc?: string }>;
}

export interface PhotoItem {
  assetId?: string;
  url?: string;
  alt?: string;
}

export interface PhotosBlock {
  id: string;
  type: "photos";
  title?: string;
  style?: BlockStyle;
  items: PhotoItem[];
}

export interface SectionItem {
  title: string;
  desc?: string;
  url?: string;
  assetId?: string;
  imageUrl?: string;
  imageMode?: "cover" | "inline";
  color?: string;
  col?: 2 | 3 | 4 | 6;
  row?: 1 | 2;
}

export interface SectionBlock {
  id: string;
  type: "section";
  title?: string;
  layout?: BlockLayout;
  design?: "bento" | "editorial" | "gallery" | "horizontal" | "cards" | "custom" | "stage-3d" | "countdown" | "flowchart" | "metrics";
  countdownAt?: string;
  style?: BlockStyle;
  items: SectionItem[];
}

export type MediaKind = "image" | "audio" | "video" | "pdf";
export type DjShowcaseVariant = "vinyl" | "cassette" | "deck" | "waveform" | "sleeve";
export interface MediaBlock {
  id: string; type: "media"; title?: string; style?: BlockStyle;
  items: Array<{kind: "audio" | "video" | "pdf"; assetId: string; title: string; posterAssetId?: string}>;
}
export interface DjShowcaseBlock {
  id: string; type: "dj-showcase"; title?: string; style?: BlockStyle;
  variant: DjShowcaseVariant; logoAssetId?: string;
  items: Array<{title: string; description?: string; audioAssetId?: string; videoAssetId?: string; pdfAssetId?: string; artworkAssetId?: string; url?: string}>;
}

export type Block =
  | MediaBlock
  | DjShowcaseBlock
  | LinksBlock
  | GigScheduleBlock
  | MixtapeBlock
  | RepoBlock
  | CodeSnippetBlock
  | VideoBlock
  | LiveScheduleBlock
  | DonateBlock
  | SignupBlock
  | MediaKitBlock
  | ApartmentCatalogBlock
  | LandingBlock
  | PhotosBlock
  | SectionBlock;

export interface PageDocument {
  version: 1;
  niche: Niche;
  profile: Profile;
  theme: Theme;
  seo?: Seo;
  blocks: Block[];
}
