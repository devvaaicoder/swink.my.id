/**
 * Crisp duotone colored SVG icons (real graphical vector artwork, never font glyphs/emoji).
 */
export type IconName =
  | "menu"
  | "back"
  | "close"
  | "trash"
  | "cancel"
  | "home"
  | "layers"
  | "sliders"
  | "bolt"
  | "book"
  | "gem"
  | "rocket"
  | "instagram"
  | "camera"
  | "headphones"
  | "code"
  | "video"
  | "globe"
  | "building"
  | "gamepad"
  | "moon"
  | "sun"
  | "lock"
  | "shield"
  | "check"
  | "chevron"
  | "upload"
  | "download"
  | "image"
  | "payment"
  | "phone"
  | "tablet"
  | "monitor"
  | "spark"
  | "cursor"
  | "clock"
  | "link"
  | "external"
  | "mail"
  | "grip"
  | "plus"
  | "minus";

const lineIcon = (d: string) => `<svg class="ico" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="${d}" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const ICONS: Record<IconName, string> = {
  globe: lineIcon("M3 12h18M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 0c-4 4-4 14 0 18m0-18c4 4 4 14 0 18"),
  building: lineIcon("M4 21V6l8-3 8 3v15M2 21h20M8 8h2m4 0h2M8 12h2m4 0h2M10 21v-5h4v5"),
  gamepad: lineIcon("M7 8h10c3 0 4 3 4 6s-2 5-4 3l-3-3h-4l-3 3c-2 2-4 0-4-3s1-6 4-6Zm1 2v4m-2-2h4m6-1h.01m2 2h.01"),
  moon: lineIcon("M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z"),
  sun: lineIcon("M12 7a5 5 0 1 0 0 10 5 5 0 1 0 0-10Zm0-4v1m0 16v1M3 12h1m16 0h1M5.6 5.6l.7.7m11.4 11.4.7.7M5.6 18.4l.7-.7M17.7 6.3l.7-.7"),
  lock: lineIcon("M7 11V8a5 5 0 0 1 10 0v3M5 11h14v10H5Zm7 4v2"),
  shield: lineIcon("M12 3 3 7v5c0 5 5 8 9 10 4-2 9-5 9-10V7Zm-4 9 3 3 5-6"),
  check: lineIcon("M5 12l4 4 10-10"),
  chevron: lineIcon("m9 6 6 6-6 6"),
  upload: lineIcon("M12 16V4m-5 5 5-5 5 5M4 15v5h16v-5"),
  download: lineIcon("M12 4v12m-5-5 5 5 5-5M4 16v4h16v-4"),
  image: lineIcon("M3 4h18v16H3Zm3 13 5-5 4 4 3-2M15 8h.01"),
  payment: lineIcon("M3 6h18v13H3Zm0 4h18M6 15h3m3 0h2"),
  phone: lineIcon("M7 3h10v18H7Zm3 15h4"),
  tablet: lineIcon("M5 3h14v18H5Zm6 15h2"),
  monitor: lineIcon("M3 4h18v12H3Zm9 12v4m-5 0h10"),
  spark: lineIcon("M12 2l2.5 6.5L21 11l-6.5 2.5L12 20l-2.5-6.5L3 11l6.5-2.5Zm6 14 1 3 3 1-3 1-1 2-1-2-3-1 3-1Z"),
  cursor: lineIcon("M7 13V8a2 2 0 0 1 4 0v4-7a2 2 0 0 1 4 0v6-4a2 2 0 0 1 4 0v7c0 5-3 7-7 7H9l-5-7a2 2 0 0 1 3-2l2 2"),
  clock: lineIcon("M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 4v5l4 2"),
  link: lineIcon("m10 13 4-4M8 16l-2 2a4 4 0 0 1-5-5l5-5a4 4 0 0 1 5 0m2 8a4 4 0 0 0 5 0l5-5a4 4 0 0 0-5-5l-2 2"),
  external: lineIcon("M14 4h6v6m0-6-9 9m0-9H4v16h16v-7"),
  mail: lineIcon("M3 5h18v14H3Zm0 0 9 8 9-8"),
  grip: lineIcon("M8 5h.01M16 5h.01M8 12h.01M16 12h.01M8 19h.01M16 19h.01"),
  plus: lineIcon("M12 5v14M5 12h14"),
  minus: lineIcon("M5 12h14"),

  menu: lineIcon("M4 6h16M4 12h12M4 18h16"),
  back: lineIcon("m10 5-7 7 7 7M3 12h17"),
  close: lineIcon("M6 6l12 12M18 6 6 18"),
  trash: `<svg class="ico" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 7h14l-1.1 12.2a2 2 0 0 1-2 1.8H8.1a2 2 0 0 1-2-1.8L5 7Z" fill="#f43f5e" fill-opacity=".24" stroke="#fb7185" stroke-width="1.8" stroke-linejoin="round"/><path d="M3.5 7h17M9.2 7V5a1.8 1.8 0 0 1 1.8-1.8h2A1.8 1.8 0 0 1 14.8 5v2M10 11.5v5M14 11.5v5" stroke="#fda4af" stroke-width="1.8" stroke-linecap="round"/></svg>`,
  cancel: `<svg class="ico" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="9.5" fill="#f59e0b" fill-opacity=".2" stroke="#fbbf24" stroke-width="1.7"/><path d="M9.2 9.5H6.5V6.8M7 9.5a5.8 5.8 0 1 1-.6 4.8" stroke="#fde68a" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  home: `<svg class="ico" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 10.8L12 4l8 6.8V19a1.8 1.8 0 0 1-1.8 1.8H5.8A1.8 1.8 0 0 1 4 19v-8.2Z" fill="#ff3e8a" fill-opacity=".26" stroke="#ff7eb3" stroke-width="1.8" stroke-linejoin="round"/><path d="M9.5 20.8V14.5h5v6.3" stroke="#fbcfe8" stroke-width="1.8" stroke-linecap="round"/></svg>`,
  layers: `<svg class="ico" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 4L3.5 8.5L12 13l8.5-4.5L12 4Z" fill="#a855f7" fill-opacity=".35" stroke="#d8b4fe" stroke-width="1.7" stroke-linejoin="round"/><path d="M3.5 12.8L12 17.3l8.5-4.5M3.5 16.8L12 21.3l8.5-4.5" stroke="#67e8f9" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  sliders: `<svg class="ico" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" stroke="#38bdf8" stroke-width="1.7" stroke-linecap="round"/><circle cx="9" cy="7" r="2.4" fill="#22d3ee" stroke="#ecfeff" stroke-width="1.5"/><circle cx="15.5" cy="12" r="2.4" fill="#34d399" stroke="#ecfdf5" stroke-width="1.5"/><circle cx="10.5" cy="17" r="2.4" fill="#ff3e8a" stroke="#fdf2f8" stroke-width="1.5"/></svg>`,
  bolt: `<svg class="ico" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M13.2 3L5.5 13.2h5.8L10.3 21l8.2-10.2h-5.8L13.2 3Z" fill="#f59e0b" fill-opacity=".32" stroke="#fcd34d" stroke-width="1.8" stroke-linejoin="round"/></svg>`,
  book: `<svg class="ico" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H12v16.5H6.5A2.5 2.5 0 0 0 4 22V5.5Z" fill="#ec4899" fill-opacity=".28" stroke="#f9a8d4" stroke-width="1.7" stroke-linejoin="round"/><path d="M20 5.5A2.5 2.5 0 0 0 17.5 3H12v16.5h5.5A2.5 2.5 0 0 1 20 22V5.5Z" fill="#fb923c" fill-opacity=".28" stroke="#fdba74" stroke-width="1.7" stroke-linejoin="round"/></svg>`,
  gem: `<svg class="ico" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6.5 4h11L21 9.5 12 20.5 3 9.5 6.5 4Z" fill="#818cf8" fill-opacity=".3" stroke="#c7d2fe" stroke-width="1.7" stroke-linejoin="round"/><path d="M3 9.5h18M9 4l-1.5 5.5L12 20.5 16.5 9.5 15 4" stroke="#f472b6" stroke-width="1.4" stroke-linejoin="round"/></svg>`,
  rocket: `<svg class="ico" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M14.5 4.2c2.5-.3 5.2-.2 5.3-.2s.1 2.8-.2 5.3c-.4 3-2.5 5.6-5.2 7.2l-3.7-3.7c1.6-2.7 4.2-4.8 7.2-5.2" fill="#10b981" fill-opacity=".28" stroke="#6ee7b7" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M10.7 12.8L7.5 16l.5 2.8 2.8.5 3.2-3.2M6 18l-2 2" stroke="#38bdf8" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><circle cx="15.2" cy="8.8" r="1.4" fill="#fde047"/></svg>`,
  camera: `<svg class="ico" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="3" y="6.5" width="18" height="14" rx="3" fill="#38bdf8" fill-opacity=".24" stroke="#67e8f9" stroke-width="1.8"/><path d="M8 6.5l1.5-3h5l1.5 3" stroke="#67e8f9" stroke-width="1.8" stroke-linejoin="round"/><circle cx="12" cy="13.5" r="4" fill="#a855f7" fill-opacity=".3" stroke="#f9a8d4" stroke-width="1.7"/></svg>`,
  headphones: `<svg class="ico" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 14V11a8 8 0 1 1 16 0v3" stroke="#f9a8d4" stroke-width="2" stroke-linecap="round"/><rect x="3" y="12" width="5" height="8" rx="2" fill="#ec4899" fill-opacity=".3" stroke="#f9a8d4" stroke-width="1.8"/><rect x="16" y="12" width="5" height="8" rx="2" fill="#a855f7" fill-opacity=".3" stroke="#d8b4fe" stroke-width="1.8"/></svg>`,
  code: `<svg class="ico" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="2.5" y="4" width="19" height="16" rx="3" fill="#10b981" fill-opacity=".18" stroke="#6ee7b7" stroke-width="1.7"/><path d="m9 9-3 3 3 3m6-6 3 3-3 3m-2-8-2 10" stroke="#67e8f9" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  video: `<svg class="ico" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3" fill="#ff3e8a" fill-opacity=".24" stroke="#ff7eb3" stroke-width="1.8"/><path d="m10 9 5 3-5 3Z" fill="#fbcfe8" stroke="#fbcfe8" stroke-width="1.5" stroke-linejoin="round"/></svg>`,
  instagram: `<svg class="ico" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5.5" fill="#ff3e8a" fill-opacity=".22" stroke="#ff7eb3" stroke-width="1.8"/><circle cx="12" cy="12" r="4" fill="#8b5cf6" fill-opacity=".3" stroke="#f472b6" stroke-width="1.8"/><circle cx="17.2" cy="6.8" r="1.2" fill="#fde047"/></svg>`
};

export function iconSvg(name: IconName): string {
  return ICONS[name];
}
