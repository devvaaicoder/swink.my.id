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
  | "video";

const ICONS: Record<IconName, string> = {
  menu: `<svg class="ico" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="3" y="5" width="18" height="3.2" rx="1.6" fill="#22d3ee" fill-opacity=".28" stroke="#67e8f9" stroke-width="1.7"/><rect x="3" y="10.4" width="13" height="3.2" rx="1.6" fill="#a855f7" fill-opacity=".35" stroke="#e879f9" stroke-width="1.7"/><rect x="3" y="15.8" width="18" height="3.2" rx="1.6" fill="#ff3e8a" fill-opacity=".3" stroke="#ff7eb3" stroke-width="1.7"/></svg>`,
  back: `<svg class="ico" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="9.5" fill="#38bdf8" fill-opacity=".18" stroke="#38bdf8" stroke-width="1.7"/><path d="M13.8 8.2L9.6 12l4.2 3.8M10 12h6.2" stroke="#bae6fd" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  close: `<svg class="ico" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="9.5" fill="#fb7185" fill-opacity=".2" stroke="#fb7185" stroke-width="1.7"/><path d="M9 9l6 6M15 9l-6 6" stroke="#ffe4e6" stroke-width="2" stroke-linecap="round"/></svg>`,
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
