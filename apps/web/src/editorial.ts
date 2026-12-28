import { NICHES, type NicheKey } from "./data.js";
import { iconSvg, type IconName } from "./icons.js";
import { escapeHtml as esc } from "./layout.js";

type Exhibit = { name: string; handle: string; eyebrow: string; headline: string; caption: string; items: [string,string,string]; mark: IconName };
const EXHIBITS: Record<NicheKey, Exhibit> = {
  dj: {name:"DJ Nova",handle:"djnova",eyebrow:"SOUND / 01",headline:"Midnight frequencies.",caption:"Jadwal gig, mixtape & booking.",items:["Jadwal gig","Mixtape terbaru","Booking acara"],mark:"headphones"},
  dev:{name:"Rizky.dev",handle:"rizkydev",eyebrow:"BUILD / 02",headline:"Ideas into code.",caption:"Proyek, tulisan & open source.",items:["GitHub repositories","Catatan engineering","Kontak"],mark:"code"},
  yt:{name:"Ruang Frame",handle:"ruangframe",eyebrow:"WATCH / 03",headline:"Another perspective.",caption:"Video, seri & kolaborasi.",items:["Video terbaru","Playlist","Kolaborasi"],mark:"video"},
  sm:{name:"Naya Studio",handle:"nayastudio",eyebrow:"CREATE / 04",headline:"The everyday edit.",caption:"Konten, media kit & sosial.",items:["Instagram","TikTok","Media kit"],mark:"instagram"},
  gm:{name:"RakaGame",handle:"rakagame",eyebrow:"PLAY / 05",headline:"Beyond the lobby.",caption:"Jadwal stream, komunitas & gear.",items:["Live stream","Discord","Setup & gear"],mark:"gamepad"},
  apartment:{name:"Ruang & Rupa",handle:"ruangrupa",eyebrow:"STAY / 06",headline:"A place to belong.",caption:"Unit, fasilitas & reservasi.",items:["Lihat unit","Fasilitas","Hubungi pengelola"],mark:"building"}
};
function screen(n: typeof NICHES[number], kind:"monitor"|"tablet"|"phone") {
  const e=EXHIBITS[n.key];
  return `<div class="ed-device ed-${kind}" aria-hidden="true"><div class="ed-screen">
    <div class="ed-screen-nav"><i></i><i></i><i></i><span>swink.my.id/${esc(e.handle)}</span></div>
    <div class="ed-mini" data-mini-niche="${n.key}">
      <div class="ed-mini-art"><span>${esc(e.eyebrow)}</span><div class="ed-mini-symbol">${iconSvg(e.mark)}</div></div>
      <div class="ed-mini-content"><span class="ed-mini-kicker">@${esc(e.handle)}</span><b>${esc(e.name)}</b><em>${esc(e.headline)}</em><small>${esc(e.caption)}</small>
      <div class="ed-mini-links">${e.items.map((item)=>`<span>${esc(item)} <i>↗</i></span>`).join("")}</div></div>
    </div>
  </div></div>`;
}
function exhibit(n: typeof NICHES[number]) {
  const e=EXHIBITS[n.key];
  return `<figure class="ed-exhibit" style="--ex-accent:${n.c1};--ex-secondary:${n.c2}" data-exhibit="${n.key}">
    <div class="ed-devices">${screen(n,"monitor")}${screen(n,"tablet")}${screen(n,"phone")}</div>
    <figcaption><span><b>${esc(e.name)}</b> · Contoh desain ${esc(n.name)}</span><a href="/contoh/${n.key}">Lihat demo asli <span aria-hidden="true">↗</span></a></figcaption>
  </figure>`;
}

export function renderEditorialHero():string {
  return `<section id="beranda" class="editorial-hero" data-story-sec>
  <div class="ed-edition"><span>SWINK / CREATOR EDITION</span><span>06 NICHE · 01 ALAMAT</span></div>
  <div class="ed-hero-grid">
    <div class="ed-hero-copy"><p class="ed-kicker"><span></span> Panggung digital kreator Indonesia</p>
      <h1>Buat ruangmu <em>sendiri<span>.</span></em></h1>
      <p class="ed-deck">Bukan sekadar link di bio. Satu halaman untuk karya, jadwal, media, dan semua tautan pentingmu. Dirancang sesuai karakter kreatormu.</p>
      <div class="ed-actions"><a class="ed-primary" href="/studio">Coba demo gratis <span aria-hidden="true">↗</span></a><a class="ed-textlink" href="/template">Jelajahi template <span aria-hidden="true">→</span></a></div>
      <p class="ed-fineprint">Demo bebas akun · Penerbitan tersedia di XRV &amp; XLV aktif.</p>
    </div>
    <div class="ed-exhibit-area" id="editorialPreview" aria-label="Pratinjau template di monitor, tablet, dan HP">
       <div class="ed-exhibit-host" id="edExhibitHost">${exhibit(NICHES[0]!)}</div>
       ${NICHES.map(n=>`<template id="ed-template-${n.key}">${exhibit(n)}</template>`).join("")}
       <div class="ed-device-note" aria-hidden="true"><span>01 / MONITOR</span><span>02 / TABLET</span><span>03 / MOBILE</span></div>
    </div>
  </div>
  <div class="ed-index-head"><span>KOLEKSI / 01—06</span><a href="/template">Semua template ↗</a></div>
  <div class="ed-niche-list" aria-label="Pilih niche pratinjau">${NICHES.map((n,i)=>`<button type="button" data-ed-niche="${n.key}" aria-pressed="${i===0}" style="--niche-color:${n.c1}"><span class="ed-niche-no">0${i+1}</span><i>${iconSvg(EXHIBITS[n.key].mark)}</i><b>${esc(n.shortName)}</b><span class="ed-niche-arrow" aria-hidden="true">↗</span></button>`).join("")}</div>
  <noscript><p>Pratinjau lain: ${NICHES.map(n=>`<a href="/template/${n.slug}">${esc(n.name)}</a>`).join(" · ")}</p></noscript>
  <p id="edPreviewStatus" class="ed-sr" role="status" aria-live="polite">Pratinjau DJ ditampilkan pada tiga perangkat.</p>
</section>`;
}
