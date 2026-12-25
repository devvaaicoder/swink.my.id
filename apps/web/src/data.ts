export const ORIGIN = "https://swink.my.id";
export const AI_ORIGIN = "https://swink-ai.my.id";
export const PRO_ORIGIN = "https://swink-xrvlv.my.id";

export type NicheKey = "dj" | "dev" | "yt" | "sm" | "gm" | "apartment";

export interface NicheInfo {
  slug: string;
  key: NicheKey;
  name: string;
  shortName: string;
  emoji: string;
  c1: string;
  c2: string;
  stageRole: string;
  description: string;
  contextNote: string;
  highlights: string[];
}

export const NICHES: NicheInfo[] = [
  {
    slug: "dj",
    key: "dj",
    name: "DJ / Nightlife",
    shortName: "DJ",
    emoji: "🎧",
    c1: "#ff2fa3",
    c2: "#7c3aed",
    stageRole: "Panggung Klub & Lineup",
    description: "Panggung scrollytelling: lampu bergerak mengikuti scroll, lineup, jadwal gig, dan mixtape.",
    contextNote: "Fans datang dari flyer IG atau TikTok langsung melihat jadwal manggung malam ini, tombol tiket, mixtape, dan daftar guest list dalam satu panggung.",
    highlights: [
      "Scrollytelling panggung dengan sorot lampu mengikuti scroll",
      "Jadwal gig lengkap dengan venue, kota, dan tombol tiket",
      "Player mixtape SoundCloud, Spotify, YouTube, Mixcloud",
      "Request lagu via QRIS (Rencana)",
      "Form booking langsung untuk klub dan EO"
    ]
  },
  {
    slug: "developer",
    key: "dev",
    name: "Developer",
    shortName: "Dev",
    emoji: "⌨️",
    c1: "#10b981",
    c2: "#06b6d4",
    stageRole: "Terminal & Portofolio Kode",
    description: "Terminal interaktif, filter proyek open source, cuplikan kode multi-bahasa, dan newsletter.",
    contextNote: "Lebih dari sekadar link GitHub: pengunjung bisa mengetuk perintah terminal, memfilter repo berdasarkan bahasa, dan menyalin git clone langsung.",
    highlights: [
      "Terminal interaktif: ketuk perintah untuk melihat hasilnya",
      "Proyek open source dengan filter bahasa dan tombol salin git clone",
      "Cuplikan kode Rust, TypeScript, Go dengan tombol salin",
      "Tulisan teknis terbaru",
      "Newsletter dan tombol sponsor"
    ]
  },
  {
    slug: "youtube",
    key: "yt",
    name: "YouTube",
    shortName: "YouTube",
    emoji: "🎥",
    c1: "#ef4444",
    c2: "#f59e0b",
    stageRole: "Hub Channel & Membership",
    description: "Banner channel, daftar video yang bisa difilter, panduan mulai dari sini, membership, dan merch.",
    contextNote: "Penonton baru langsung diarahkan ke video terbaik sesuai minatnya lewat blok 'Mulai dari sini', bukan tersesat di daftar tautan panjang.",
    highlights: [
      "Video terbaru dan pengingat jadwal tayang",
      "Daftar video yang bisa difilter (Vlog, Review, Tutorial)",
      "Mulai dari sini: rekomendasi video sesuai minat penonton",
      "Tingkat membership dengan penjelasan manfaat",
      "Merch, kode diskon sponsor, dan kontak bisnis"
    ]
  },
  {
    slug: "tiktok-instagram",
    key: "sm",
    name: "TikTok / Instagram",
    shortName: "TikTok/IG",
    emoji: "✨",
    c1: "#f43f5e",
    c2: "#a855f7",
    stageRole: "Etalase Afiliasi & Media Kit",
    description: "Halaman kreator short video: sorotan, galeri konten, produk afiliasi, dan paket kerja sama.",
    contextNote: "Menggabungkan kebutuhan penonton (kode promo & produk favorit) dengan kebutuhan brand (media kit, tarif endorse, dan brief kerja sama).",
    highlights: [
      "Sorotan (highlight) yang memfilter galeri video",
      "Galeri konten vertikal 9:14 yang bisa dipilih",
      "Karusel produk afiliasi dan kode promo yang bisa disalin",
      "Media kit dan contoh tarif untuk brand",
      "Pilih jenis kerja sama lalu kirim brief"
    ]
  },
  {
    slug: "gaming",
    key: "gm",
    name: "Gaming / Streamer",
    shortName: "Gaming",
    emoji: "🎮",
    c1: "#06b6d4",
    c2: "#ec4899",
    stageRole: "Arena Live & Komunitas",
    description: "Tema neon pantai ala retro-Miami: hitung mundur live, jadwal mingguan, donasi dengan pratinjau alert, dan komunitas.",
    contextNote: "Komunitas langsung tahu kapan live berikutnya dimulai, game apa yang sedang dimainkan minggu ini, dan bisa mencoba pratinjau alert dukungan.",
    highlights: [
      "Hitung mundur ke live berikutnya, lengkap dengan pengingat",
      "Jadwal mingguan: ketuk hari untuk melihat sesinya",
      "Daftar game dengan filter Open world, Co-op, Balapan",
      "Donasi: pilih nominal dan lihat pratinjau alert di layar",
      "Gear dengan kode diskon, Discord, dan klip terbaik"
    ]
  },
  {
    slug: "apartment",
    key: "apartment",
    name: "Apartment / Property",
    shortName: "Apartment",
    emoji: "🏙️",
    c1: "#f3b63f",
    c2: "#0e5268",
    stageRole: "Katalog Unit & Booking",
    description: "Showcase unit bergaya marketplace: banner promo, fasilitas, tipe stay, dan pilihan durasi sewa.",
    contextNote: "Pengunjung melihat unit, fasilitas, promo, serta tarif 3/6/9/12/24 jam atau harian. Transit dipisahkan sebagai tipe unit tersendiri.",
    highlights: [
      "Banner slider promo musiman dan last-minute",
      "Katalog unit dengan galeri, fasilitas, kapasitas, dan lokasi",
      "Tarif fleksibel: 3, 6, 9, 12, 24 jam, dan harian",
      "Tipe Stay dan Transit terpisah",
      "CTA booking, WhatsApp, kalender ketersediaan, dan custom branding"
    ]
  }
];

export interface PlanInfo {
  id: "free" | "xrv" | "xlv";
  name: string;
  badge: string;
  screenLabel: string;
  tagline: string;
  maxSections: number;
  c1: string;
  c2: string;
  featured?: boolean;
  benefits: string[];
  /** Harga bulanan yang ditagih sekarang (IDR). 0 = gratis. */
  price: number;
  /** Harga normal sebagai jangkar harga coret saat promo aktif. */
  originalPrice?: number;
  /** Label promo, mis. "Grand Opening". Kosongkan untuk mengakhiri promo. */
  promoLabel?: string;
  /** Batas waktu promo. Setelah lewat, kartu kembali memakai originalPrice. */
  promoUntil?: string;
}

/**
 * Harga dibentuk sekali di sini supaya pemisah ribuan tidak melenceng
 * antar kartu ("Rp49.000", bukan "Rp49,000").
 */
export function formatIdr(value: number): string {
  return `Rp${value.toLocaleString("id-ID")}`;
}

/**
 * Promo grand opening masih dihitung aktif bila `promoUntil` belum lewat.
 * Tanpa tanggal, promo dianggap aktif (dinyalakan manual oleh pemilik produk).
 */
export function promoActive(plan: PlanInfo, now: Date = new Date()): boolean {
  if (!plan.promoLabel || plan.originalPrice === undefined) return false;
  if (!plan.promoUntil) return true;
  const until = Date.parse(plan.promoUntil);
  return !Number.isNaN(until) && until > now.getTime();
}

/** Harga efektif: promo selama aktif, selain itu harga normal. */
export function effectivePrice(plan: PlanInfo, now: Date = new Date()): number {
  return promoActive(plan, now) ? plan.price : plan.originalPrice ?? plan.price;
}

export interface QrisPaymentConfig {
  enabled: boolean;
  merchantName: string;
  nmid: string;
  imageUrl: string;
  payload: string;
  displayLocation: string;
  note: string;
}

/**
 * PLACEHOLDER QRIS. Nomor merchant, NMID, dan gambar QR resmi belum ada —
 * isi tiga field di bawah lalu set `enabled: true` untuk mengaktifkan.
 */
export const QRIS_PAYMENT: QrisPaymentConfig = {
  enabled: true,
  merchantName: "TOKO TEMPE GAMBIRAN",
  nmid: "ID1024326574349",
  imageUrl: "/assets/qris-dana-statis.png",
  payload: "00020101021126570011ID.DANA.WWW011893600915367930631502096793063150303UMI51440014ID.CO.QRIS.WWW0215ID10243265743490303UMI5204549953033605802ID5919TOKO TEMPE GAMBIRAN6014Kota Tangerang61051511963043D67",
  displayLocation: "Indonesia",
  note: "QRIS statis. Pembayaran diverifikasi manual setelah bukti transfer diunggah."
};

export const PLANS: PlanInfo[] = [
  {
    id: "free",
    name: "swink.free",
    badge: "Gratis · Rencana",
    screenLabel: "3 layar",
    tagline: "Mulai bangun panggung kreator 3 layar penuh tanpa biaya langganan.",
    maxSections: 3,
    price: 0,
    c1: "#22d3ee",
    c2: "#10b981",
    benefits: [
      "3 layar penuh (Profil+Links, Body Bento permanen, Niche/Projects + Footer Basic)",
      "3 template Basic Footer + branding swink.my.id + floating watermark",
      "Routing gratis 2 alamat: swink.my.id/namamu & namamu.swink.my.id",
      "Ganti foto profil (konversi WebP otomatis) + mode hemat otomatis",
      "Statistik klik harian dasar (Rencana)"
    ]
  },
  {
    id: "xrv",
    name: "swink.xrv",
    badge: "Zero-Coding Starter",
    screenLabel: "6+1 layar",
    tagline: "Panggung & landing page zero-coding pemula (akses setengah elemen: 2/5 blok landing page), kanvas drag 6×3, bebas watermark, dan domain sendiri.",
    maxSections: 7,
    price: 29000,
    originalPrice: 49000,
    promoLabel: "Grand Opening",
    c1: "#ff3e8a",
    c2: "#8b5cf6",
    featured: true,
    benefits: [
      "6+1 layar penuh (3 Custom Section + 1 Layar Footer khusus, tanpa watermark)",
      "Akses Zero-Coding Setengah (2/5 elemen): Landing Hero CTA Ganda & FAQ Akordeon",
      "Kanvas Bebas Drag & Rasio 6×3 + sampul modern + background gambar/kanvas",
      "Semua 7 template Footer (3 Basic + 4 Pro) + rincian statistik klik per tautan",
      "Domain sendiri 1 panggung (CNAME) + jalur Pro swink-xrvlv.my.id (Rencana)"
    ]
  },
  {
    id: "xlv",
    name: "swink.xlv",
    badge: "Zero-Coding Penuh (5/5)",
    screenLabel: "9+1 layar",
    tagline: "Pembuat website landing page tanpa coding penuh: 9 section + 1 Footer dengan seluruh 5/5 elemen konversi & kustomisasi visual lengkap.",
    maxSections: 10,
    price: 59000,
    originalPrice: 99000,
    promoLabel: "Grand Opening",
    c1: "#f59e0b",
    c2: "#ec4899",
    benefits: [
      "9+1 layar penuh (6 Custom Section bebas + 1 Layar Footer penuh) untuk landing page utuh",
      "Akses Zero-Coding Penuh (5/5 elemen): Hero CTA, FAQ + eksklusif Tabel Harga, Testimoni & Form Lead/Booking",
      "Semua fitur swink.xrv + ganti Tipografi Font, 5 Gaya Pembungkus (Kosong/Solid/Glass), dan Sudut Kartu",
      "Hingga 5 website / panggung berbeda dalam 1 akun (brand, produk, event, media kit — Rencana)",
      "Analitik klik 7 hari per blok + Custom OG Card per halaman + prioritas Pemandu AI swink-ai.my.id"
    ]
  }
];

export const FEATURES: Array<{
  title: string;
  status: "Ada di prototipe" | "Rencana";
  filterKey: "proto" | "plan";
  desc: string;
}> = [
  { title: "Blok modular per niche", status: "Ada di prototipe", filterKey: "proto", desc: "Jadwal gig, kode, video, donasi, katalog. Susun dan urutkan sesukamu dalam satu skema baku." },
  { title: "Cepat di browser IG dan TikTok", status: "Ada di prototipe", filterKey: "proto", desc: "Halaman dirender duluan di server, animasi ringan, mode hemat otomatis untuk HP murah." },
  { title: "Glassmorphism 2.0 + Mode Hemat", status: "Ada di prototipe", filterKey: "proto", desc: "Tampilan kaca penuh warna di perangkat kuat, otomatis ringan di HP terbatas atau hemat data." },
  { title: "Kanvas Kerangka Drag & Rasio + Markdown (xrv+)", status: "Ada di prototipe", filterKey: "proto", desc: "Atur urutan kotak lewat drag-and-drop, ubah rasio lebar/tinggi pada grid 6×3 terkunci agar tidak pernah eror, dan tulis isi kotak dengan format Markdown ringan." },
  { title: "Daftar fans milikmu", status: "Rencana", filterKey: "plan", desc: "Email atau WhatsApp fans tersimpan privat untukmu dan bisa diekspor, bukan terkunci di platform." },
  { title: "Tip dan request via QRIS", status: "Rencana", filterKey: "plan", desc: "Fans kirim tip, shoutout, atau request lagu langsung dari halaman kreator." },
  { title: "Jadwal tautan otomatis", status: "Rencana", filterKey: "plan", desc: "Tombol tiket atau promo tayang dan hilang sesuai tanggal, tanpa edit manual." },
  { title: "Statistik klik harian", status: "Rencana", filterKey: "plan", desc: "Lihat tautan mana yang paling sering diklik. Ringan, tanpa pelacakan lintas situs." },
  { title: "Domain sendiri", status: "Rencana", filterKey: "plan", desc: "Pakai nama.com atau alamat bawaan swink.my.id/namamu sesuai brand kamu." }
];
