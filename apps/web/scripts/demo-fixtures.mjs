import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { TEMPLATES, DJ_SHOWCASE_VARIANTS, validatePageDoc, renderPublicPage, enforcePlanOnDoc } from "../../../packages/blocks/.build/index.js";

const descriptions = {
  dj: ["Koleksi mix", "Agenda panggung", "Booking & press kit"],
  dev: ["Repositori pilihan", "Cuplikan kode", "Kolaborasi"],
  yt: ["Video pilihan", "Agenda tayang", "Kontak channel"],
  sm: ["Karya unggulan", "Media kit", "Kerja sama"],
  gm: ["Jadwal live", "Arena komunitas", "Portofolio"],
  apartment: ["Unit & fasilitas", "Ketersediaan", "Informasi booking"]
};
const section=(id,title,items,layout="grid")=>({id,type:"section",title,layout,items:items.map(([title,desc])=>({title,desc}))});
function fixture(niche, template, djVariant) {
  const [a,b,c]=descriptions[niche];
  const edition=Boolean(template.niche);
  const profileNames={dj:"DJ Nova",dev:"rizky.dev",yt:"Ruang Frame",sm:"Naya Studio",gm:"RakaGame",apartment:"Ruang & Rupa"};
  const nicheStories={
    dj:[["MIDNIGHT / VOL.03","Techno & house · demo mixtape"],["RESIDENCY","Jakarta · contoh jadwal panggung"]],
    dev:[["/projects/nimbus","Rust · TypeScript · contoh repositori"],["/notes","Build log dan catatan teknis"]],
    yt:[["Episode 08","Rute perjalanan dan cerita di balik video"],["Playlist","Serial mingguan & kolaborasi"]],
    sm:[["The everyday edit","Lookbook dan rekomendasi"],["Media kit","Kerja sama brand · kontak kreator"]],
    gm:[["SEASON 04","Jadwal stream dan match komunitas"],["GEAR","Setup dan kanal komunitas"]],
    apartment:[["The Residence","Unit harian dan transit"],["Fasilitas","Wi-Fi, dapur, parkir · contoh informasi"]]
  };
  const id=template.id;
  const count=template.plan==="xlv"?10:template.plan==="xrv"?7:3;
  const blocks=[
    {id:"demo-links",type:"links",layout:edition?["sm","gm"].includes(niche)?"grid":"list":id.endsWith("stack")?"list":"grid",items:[
      {label:"Jelajahi paket Swink",url:"https://swink.my.id/harga",featured:true},
      {label:"Lihat contoh lainnya",url:"https://swink.my.id/studio"}
    ]},
    section("demo-story",edition?a:"Kenali panggung ini",edition?nicheStories[niche]:[["Profil publik","Konten contoh, bukan profil pelanggan."],["Satu tautan","Satukan semua kanal yang kamu pilih."]],edition?"list":"grid"),
    niche==="dj"&&template.plan!=="free"?
      {id:"demo-dj",type:"dj-showcase",title:"Koleksi panggung",variant:djVariant||"vinyl",items:[{title:"Nama mixtape milikmu",description:"Tambahkan artwork dan file musik yang berhak kamu gunakan."}]}:
    niche==="apartment"&&template.plan!=="free"?
      {id:"demo-apartment",type:"apartment-catalog",title:"Contoh properti",units:[{name:"Unit contoh A",stayType:"stay",location:"Lokasi contoh",amenities:["Wi-Fi","Dapur"],durations:[{duration:"6 jam",price:100000},{duration:"harian",price:250000}]},{name:"Unit contoh B",stayType:"transit",location:"Lokasi contoh",amenities:["AC","Parkir"],durations:[{duration:"3 jam",price:75000}]}]}:
      edition&&niche==="dev"?{id:"demo-code",type:"code-snippet",language:"typescript",code:"export const hello = () => \"Hello, Swink!\";"}:edition&&niche==="gm"?{id:"demo-live",type:"live-schedule",items:[{title:"Arena komunitas",startDate:"2027-01-15T13:00:00Z",platform:"youtube"},{title:"Jadwal berikutnya",startDate:"2027-01-16T13:00:00Z",platform:"twitch"}]}:section("demo-niche",a,[["Konten pertama","Ganti contoh dengan karya atau informasi sendiri."],["Konten kedua","Susun urutan dan tombol secara langsung."]]),
    section("demo-agenda",b,[["Agenda pertama","Isi informasi dan tanggal yang sesuai."],["Agenda berikutnya","Tambahkan detail yang berguna bagi pengunjung."]]),
    section("demo-feature",c,[["Sorotan","Tampilkan detail yang ingin dikenal."],["Kontak","Lengkapi cara menghubungi."]]),
    section("demo-portfolio","Portofolio",[["Galeri / karya","Tempatkan foto atau tautan media resmi."],["Media player","Video demo tidak memuat media eksternal."]]),
    ...(count===10?[
      {id:"demo-hero",type:"landing",variant:"lp-hero",title:"Tampilkan penawaran",items:[{title:"Pesan utama",desc:"Tulis sesuai kebutuhan karya."}]},
      {id:"demo-pricing",type:"landing",variant:"lp-pricing",title:"Rincian paket",items:[{title:"Paket contoh",desc:"Isi harga dan manfaat layanan nyata."}]},
      {id:"demo-faq",type:"landing",variant:"lp-faq",title:"Pertanyaan umum",items:[{title:"Bagaimana menghubungi?",desc:"Tambahkan informasi yang sesuai."}]}
    ]:[]),
    section("demo-footer","Demo Swink",[["Hanya pratinjau","Tidak dapat diedit atau diterbitkan dari demo."],["Mulai dengan Swink","Pilih paket yang sesuai dengan kebutuhanmu."]])
  ];
  if(template.plan==="free") blocks.splice(2,blocks.length-3);
  return {
    version:1,niche,profile:{name:edition?profileNames[niche]:"Demo "+a,bio:"Pratinjau "+template.name+" · konten fiktif, hanya-baca."},
    theme:{preset:"demo-"+niche,template:id,...(template.surface?{surface:template.surface}:{})},
    seo:{indexable:false,metaDescription:"Demo tampilan Swink, bukan halaman kreator nyata."},
    blocks
  };
}
export function buildTemplateDemos(distDir, origin) {
  let count=0;
  function emit(niche,template,path,djVariant) {
    const doc=fixture(niche,template,djVariant);
    if(!validatePageDoc(doc)|| (template.plan!=="free"&&!enforcePlanOnDoc(doc,template.plan).ok)) throw Error("Invalid template demo: "+path);
    const target=join(distDir,path,"index.html");
    mkdirSync(dirname(target),{recursive:true});
    let html=renderPublicPage(doc,path,origin,{plan:template.plan,preview:"sample"});
    // Static frame artwork demonstrates the intended proportions without external requests or invented media.
    if(template.niche&&["yt","sm","gm","apartment"].includes(niche)){
      const portrait=niche==="sm";
      const title={yt:"Episode 08 · video preview",sm:"Daily edit · short video",gm:"Arena · live preview",apartment:"Virtual tour · unit preview"}[niche];
      html=html.replace('<h2>Portofolio</h2>','<h2>'+title+'</h2><div role="img" aria-label="Pratinjau frame '+(portrait?"portrait 9:16":"landscape 16:9")+'" style="aspect-ratio:'+(portrait?"9/16":"16/9")+';width:'+(portrait?"min(100%,300px)":"100%")+';margin-inline:auto;display:grid;place-items:center;background:color-mix(in srgb,var(--ta) 24%,var(--tb));border:1px solid var(--ta);border-radius:10px"><div style="text-align:center"><svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="m10 8 6 4-6 4z"/></svg><p>'+ (portrait?"9:16":"16:9") +' · Contoh frame</p></div></div>');
    }
    writeFileSync(target,html,"utf8");
    count++;
  }
  for(const template of TEMPLATES) {
    if(template.niche){
      const path="demo/"+template.id+"/"+template.niche;
      emit(template.niche,template,path);
      emit(template.niche,{...template,plan:"xlv"},path+"/xlv");
    }else for(const niche of Object.keys(descriptions)) emit(niche,template,"demo/"+template.id+"/"+niche);
  }
  const deck=TEMPLATES.find(t=>t.id==="xlv-atelier");
  for(const variant of DJ_SHOWCASE_VARIANTS) emit("dj",deck,"demo/dj/"+variant,variant);
  return count;
}
