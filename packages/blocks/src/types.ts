// Derived from packages/blocks/page.schema.json (single source of truth).

export type Niche = "dj" | "dev" | "yt" | "sm" | "gm" | "apartment";

export interface Profile {
  name: string;
  bio?: string;
  avatarAssetId?: string;
  coverAssetId?: string;
  socials?: Record<string, string>;
}

export interface Theme {
  preset: string;
  accent?: string;
  lite?: boolean;
}

export interface Seo {
  indexable?: boolean;
  metaDescription?: string;
}

export interface LinkItem {
  label: string;
  url: string;
  featured?: boolean;
  rel?: "ugc" | "sponsored";
  showFrom?: string;
  showUntil?: string;
}

export interface LinksBlock {
  id: string;
  type: "links";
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
  id: string;
  type: "repo";
  items: RepoItem[];
}

export interface CodeSnippetBlock {
  id: string;
  type: "code-snippet";
  language: string;
  code: string;
}

export interface VideoBlock {
  id: string;
  type: "video";
  youtubeId: string;
  title?: string;
}

export interface LiveScheduleItem {
  title: string;
  startDate: string;
  platform: "twitch" | "youtube" | "tiktok" | "kick" | "discord";
  url?: string;
}

export interface LiveScheduleBlock {
  id: string;
  type: "live-schedule";
  items: LiveScheduleItem[];
}

export interface DonateBlock {
  id: string;
  type: "donate";
  label: string;
  method?: "qris" | "external";
  url?: string;
}

export interface SignupBlock {
  id: string;
  type: "signup";
  label: string;
  channel: "email" | "whatsapp";
}

export interface MediaKitBlock {
  id: string;
  type: "media-kit";
  contactLabel: string;
  contactUrl: string;
  pdfUrl?: string;
}

export type ApartmentDuration = "3 jam" | "6 jam" | "9 jam" | "12 jam" | "24 jam" | "harian";

export interface ApartmentCatalogBlock {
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
  }>;
}

export type LandingVariant = "lp-hero" | "lp-faq" | "lp-pricing" | "lp-testi" | "lp-lead";

export interface LandingBlock {
  id: string;
  type: "landing";
  variant: LandingVariant;
  title?: string;
  items: Array<{ title: string; desc?: string }>;
}

export type Block =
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
  | LandingBlock;

export interface PageDocument {
  version: 1;
  niche: Niche;
  profile: Profile;
  theme: Theme;
  seo?: Seo;
  blocks: Block[];
}
