import type { SurfaceId, TemplateId, DjShowcaseVariant, Niche } from "./types.js";
import type { PlanId } from "./plans.js";
export interface TemplateChoice { id: TemplateId; name: string; plan: PlanId; surface?: SurfaceId; niche?: Niche; }
export const TEMPLATES: readonly TemplateChoice[] = [
 {id:"free-portrait",name:"Portrait",plan:"free"},
 {id:"free-stack",name:"Stack",plan:"free"},
 {id:"free-grid",name:"Grid",plan:"free"},
 {id:"xrv-pastel",name:"Pastel",plan:"xrv",surface:"pastel"},
 {id:"xrv-clay",name:"Clay",plan:"xrv",surface:"clay"},
 {id:"xrv-matte",name:"Matte",plan:"xrv",surface:"matte"},
 {id:"xrv-abstract",name:"Abstract",plan:"xrv",surface:"abstract"},
 {id:"xrv-doodle",name:"Doodle",plan:"xrv",surface:"doodle"},
 {id:"xlv-atelier",name:"Atelier",plan:"xlv",surface:"clay"},
 {id:"xlv-mosaic",name:"Mosaic",plan:"xlv",surface:"abstract"},
 {id:"xlv-gallery",name:"Gallery",plan:"xlv",surface:"pastel"},
 {id:"xlv-editorial",name:"Editorial",plan:"xlv",surface:"matte"},
 {id:"xlv-arcade",name:"Arcade",plan:"xlv",surface:"doodle"},
 {id:"xrv-niche-dj",name:"Night Signal",plan:"xrv",surface:"abstract",niche:"dj"},
 {id:"xrv-niche-dev",name:"Terminal Folio",plan:"xrv",surface:"matte",niche:"dev"},
 {id:"xrv-niche-yt",name:"Cinema Desk",plan:"xrv",surface:"matte",niche:"yt"},
 {id:"xrv-niche-sm",name:"Social Lookbook",plan:"xrv",surface:"pastel",niche:"sm"},
 {id:"xrv-niche-gm",name:"Arena HUD",plan:"xrv",surface:"doodle",niche:"gm"},
 {id:"xrv-niche-apartment",name:"Residence Journal",plan:"xrv",surface:"clay",niche:"apartment"}
];
export const SURFACES: readonly SurfaceId[] = ["pastel","clay","matte","abstract","doodle"];
export const DJ_SHOWCASE_VARIANTS: readonly DjShowcaseVariant[] = ["vinyl","cassette","deck","waveform","sleeve"];
export function getTemplate(id: unknown): TemplateChoice | undefined { return TEMPLATES.find(t => t.id === id); }
