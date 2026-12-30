import { NICHES, type NicheKey } from "./data.js";
import { iconSvg, type IconName } from "./icons.js";
import { escapeHtml as esc } from "./layout.js";
import { renderStageCanvas, renderNicheInner, NICHE_CLASS, NICHE_THEMES, PREVIEW_SCREEN_COUNTS, CLASSIC_EXTRA_SECTIONS } from "./templates.js";

const NAMES: Record<NicheKey,string> = {dj:"DJ Nova",dev:"rizky.dev",yt:"Sasa Vlog",sm:"dinda.id",gm:"KAIZENPLAY",apartment:"Nusa Residence"};
const MARKS: Record<NicheKey,IconName> = {dj:"headphones",dev:"code",yt:"video",sm:"instagram",gm:"gamepad",apartment:"building"};

type DeviceKind = "monitor"|"tablet"|"phone";
const DEVICES = [{key:"phone",label:"iPhone"},{key:"tablet",label:"Tablet"},{key:"monitor",label:"Monitor PC"}] as const;

function deviceFrame(key:NicheKey,kind:DeviceKind,active:boolean,lab:boolean):string {
  const label=DEVICES.find(d=>d.key===kind)!.label;
  return `<div class="ed-device ed-${kind}" data-device-frame="${kind}"${active?' data-focused':''}><div class="ed-screen">
    <div class="ed-screen-nav" aria-hidden="true"><i></i><i></i><i></i><span>swink.my.id / ${esc(NAMES[key])}</span></div>
    <div class="ed-phone-status" aria-hidden="true"><span>9:41</span><span>▴ · ◉</span></div>
    <div class="stage-window" data-stage-window="${kind}"${lab&&!active?' inert':''}>${renderStageCanvas(key,kind)}</div>
    <div class="ed-home-indicator" aria-hidden="true"></div>
  </div>${lab?`<button type="button" class="device-hit" data-device-choice="${kind}" aria-label="Sorot ${label}" aria-pressed="${active}"${active?' hidden':''}></button>`:""}</div>`;
}

export function renderDevicePreview(key:NicheKey, lab=false):string {
  const n=NICHES.find(x=>x.key===key)!;
  const kind:DeviceKind=lab?"monitor":"phone";
  return `<figure class="ed-exhibit classic-exhibit ${lab?"spotlight-exhibit":"single-exhibit"}" style="--ex-accent:${n.c1};--ex-secondary:${n.c2}" data-exhibit="${key}" data-device="${kind}" data-screen-count="7">
    <div class="device-choices" role="group" aria-label="Pilih perangkat pratinjau">${DEVICES.map(d=>`<button type="button" data-device-choice="${d.key}" aria-pressed="${d.key===kind}">${iconSvg(d.key)} ${d.label}</button>`).join("")}</div>
    <div class="device-choices screen-choices" role="group" aria-label="Jumlah layar demo">${PREVIEW_SCREEN_COUNTS.map(count=>`<button type="button" data-screen-choice="${count}" aria-pressed="${count===7}">${count} layar</button>`).join("")}</div>
    <template data-exhibit-deck>${renderStageCanvas(key,"phone",10)}</template>
    <div class="${lab?"ed-devices spotlight-stage":"single-device-stage"}">${lab?["monitor","tablet","phone"].map(d=>deviceFrame(key,d as DeviceKind,d===kind,true)).join(""):deviceFrame(key,kind,true,false)}</div>
    <figcaption><span><b>${esc(NAMES[key])}</b> · ${esc(n.name)} · <span data-device-label>${DEVICES.find(d=>d.key===kind)!.label}</span> · Demo desain</span><a href="/preview/${key}">Preview hasil publish ↗</a></figcaption>
  </figure>`;
}

export function renderPreviewTemplates():string {
  return NICHES.map(n=>`<template id="ed-template-${n.key}" data-stage-meta="${esc(JSON.stringify({slug:n.slug,name:n.name,stageRole:n.stageRole,description:n.description,contextNote:n.contextNote,highlights:n.highlights,c1:n.c1,c2:n.c2,creator:NAMES[n.key]}))}">${renderStageCanvas(n.key,"phone",10)}</template>`).join("");
}

export function renderStudioClassicTemplates():string {
  return NICHES.map(n=>`<template id="classic-studio-${n.key}" data-stage-class="${NICHE_CLASS[n.key]}" data-stage-style="${NICHE_THEMES[n.key]}" data-extra-sections="${esc(JSON.stringify(CLASSIC_EXTRA_SECTIONS[n.key]))}">${renderNicheInner(n.key,10)}</template>`).join("");
}

export function renderClassicHero():string {
  return `<section id="beranda" data-story-sec><div class="hero classic-hero">
    <div><span class="eyebrow">${iconSvg("spark")} swink.my.id · Arsitektur Panggung Kreator</span>
      <h1>Satu alamat bio. <span class="grad-text">Enam panggung kreator.</span></h1>
      <p class="sub">Swink mengganti daftar tombol seragam dengan halaman berbasis blok terstruktur, dari jadwal gig DJ, terminal repo developer, sampai jadwal live gaming. Rakit landing page sesuai identitasmu.</p>
      <div class="actions"><a class="btn" href="/studio">${iconSvg("sliders")} Rakit di Studio</a><a class="btn o" href="/preview/dj" id="heroFullPreview">${iconSvg("globe")} Lihat Preview</a><a class="btn o" href="/template">${iconSvg("layers")} 6 Panggung Niche</a></div>
      <p class="note">Demo bebas akun · Penerbitan untuk XRV &amp; XLV aktif.</p>
    </div>
    <div class="ed-exhibit-area" id="editorialPreview" aria-label="Pilih satu perangkat pratinjau"><div id="edExhibitHost">${renderDevicePreview("dj")}</div></div>
  </div>
  <div class="tabs classic-preview-tabs" aria-label="Pilih niche pratinjau">
    ${NICHES.map((n,i)=>`<button type="button" data-ed-niche="${n.key}" class="${i===0?"on":""}" aria-pressed="${i===0}" style="--c1:${n.c1};--c2:${n.c2}">${iconSvg(MARKS[n.key])} <b>${esc(n.name)}</b></button>`).join("")}
  </div>
  ${renderPreviewTemplates()}
  <noscript><p>Pratinjau lain: ${NICHES.map(n=>`<a href="/template/${n.slug}">${esc(n.name)}</a>`).join(" · ")}</p></noscript>
  <p id="edPreviewStatus" class="ed-sr" role="status" aria-live="polite">Pratinjau DJ ditampilkan pada iPhone.</p>
  </section>`;
}
