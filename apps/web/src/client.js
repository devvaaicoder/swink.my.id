(() => {
  const root = document.documentElement;
  root.classList.add("js");

  const esc = (s) =>
    String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  // Sidebar toggle + Phone hardware Back button (popstate) & Web Back button synchronization
  const sbToggle = document.getElementById("sbToggle");
  const sbClose = document.getElementById("sbClose");
  const sbBg = document.getElementById("sbBg");
  const isDesktop = () => matchMedia("(min-width: 980px)").matches;
  let drawerHistoryPushed = false;

  const setDrawer = (open, fromPop = false) => {
    if (isDesktop()) {
      document.body.classList.toggle("sb-collapsed", !open);
    } else {
      const wasOpen = document.body.classList.contains("sb-open");
      document.body.classList.toggle("sb-open", open);
      if (open && !wasOpen && !fromPop) {
        history.pushState({ swinkDrawer: true }, "");
        drawerHistoryPushed = true;
      } else if (!open && wasOpen && drawerHistoryPushed && !fromPop) {
        drawerHistoryPushed = false;
        history.back();
      }
    }
    if (sbToggle) sbToggle.setAttribute("aria-expanded", String(open));
  };
  if (sbToggle) {
    sbToggle.addEventListener("click", () => {
      if (isDesktop()) setDrawer(document.body.classList.contains("sb-collapsed"));
      else setDrawer(!document.body.classList.contains("sb-open"));
    });
  }
  if (sbClose) sbClose.addEventListener("click", () => setDrawer(false));
  if (sbBg) sbBg.addEventListener("click", () => setDrawer(false));
  document.querySelectorAll(".sidebar a").forEach((link) => link.addEventListener("click", () => {
    if (!isDesktop()) setDrawer(false);
  }));
  addEventListener("keydown", (e) => { if (e.key === "Escape" && !isDesktop()) setDrawer(false); });
  addEventListener("popstate", () => {
    if (!isDesktop() && document.body.classList.contains("sb-open")) {
      drawerHistoryPushed = false;
      setDrawer(false, true);
    }
  });

  // Web Back buttons synced with browser/phone history (defaults to "/" Beranda if no in-app history)
  document.addEventListener("click", (e) => {
    const backBtn = e.target.closest("[data-web-back]");
    if (backBtn) {
      e.preventDefault();
      const sameOriginRef = document.referrer && document.referrer.startsWith(location.origin);
      if (sameOriginRef && history.length > 1) history.back();
      else location.href = "/";
      return;
    }
    const resetBtn = e.target.closest("[data-reset-form]");
    if (resetBtn) {
      const box = document.getElementById(resetBtn.dataset.resetForm);
      if (box) {
        box.querySelectorAll("input,textarea").forEach((el) => { el.value = ""; });
        const ok = box.querySelector(".ok");
        if (ok) { ok.hidden = false; ok.style.color = "var(--mut)"; ok.textContent = "Formulir dibatalkan dan dikosongkan."; }
      }
    }
  });

  // Theme toggle (dark default -> light)
  const themeBtn = document.getElementById("themeBtn");
  const applyTheme = (mode) => {
    if (mode === "light") root.setAttribute("data-theme", "light");
    else root.removeAttribute("data-theme");
    if (themeBtn) {
      themeBtn.textContent = "🌗 Tema: " + (mode === "light" ? "Terang" : "Gelap (Stage)");
    }
  };
  let themeMode = localStorage.getItem("swink_theme") || "dark";
  applyTheme(themeMode);
  if (themeBtn) {
    themeBtn.addEventListener("click", () => {
      themeMode = themeMode === "dark" ? "light" : "dark";
      localStorage.setItem("swink_theme", themeMode);
      applyTheme(themeMode);
    });
  }

  // Lite mode toggle & genuinely constrained device auto-detection
  const lt = document.getElementById("lt");
  const lowEnd =
    (navigator.deviceMemory && navigator.deviceMemory <= 2) ||
    (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2) ||
    (navigator.connection && navigator.connection.saveData === true) ||
    matchMedia("(prefers-reduced-data:reduce)").matches;
  const savedLite = localStorage.getItem("swink_lite");
  const setLite = (v) => {
    root.classList.toggle("lite", v);
    if (lt) lt.textContent = "⚡ Mode hemat: " + (v ? "Aktif" : "Mati");
  };
  setLite(savedLite === null ? lowEnd : savedLite === "1");
  if (lt) {
    lt.addEventListener("click", () => {
      const next = !root.classList.contains("lite");
      localStorage.setItem("swink_lite", next ? "1" : "0");
      setLite(next);
    });
  }

  // Interactive phone mockup wiring (reusable for SSR & live switched stages)
  const DV = {
    whoami: "rizky.dev\nengineer open source, 8 tahun\nfokus: Rust, TypeScript, Go",
    projects: "nimbus/  gotenks-ui/  ws-notes/\n3 proyek publik, semuanya open source",
    stack: "bahasa  : Rust, TypeScript, Go\nfrontend: React, CSS statis\ninfra   : Linux, Docker",
    contact: "email  : halo@rizky.dev\nsponsor: swink.my.id/rizky (contoh)"
  };
  const CODE = {
    rust: 'fn main() {\n    let nama = "Rizky";\n    println!("halo, {nama}");\n}',
    ts: 'const sapa = (nama: string) =>\n  "halo, " + nama;\nconsole.log(sapa("Rizky"));',
    go: 'package main\nimport "fmt"\nfunc main() {\n    fmt.Println("halo, Rizky")\n}'
  };
  const SCH = {
    Sen: "Istirahat. Edit klip dan balas komunitas.",
    Sel: "20.00: Open world santai bareng chat",
    Rab: "19.30: Balapan malam, lawan penonton",
    Kam: "20.00: Seri utama, eksplorasi bebas",
    Jum: "21.00: Co-op, boleh ikut main",
    Sab: "18.00: Turnamen komunitas",
    Min: "16.00: Santai, request game dari chat"
  };
  const REC = {
    baru: "1. 24 jam keliling Bandung (12:40)\n2. Tur apartemen 20 m2 (9:15)\n3. Q&A: awal mula channel (14:02)",
    kuliner: "1. Street food Bandung (10:22)\n2. Kopi hidden gem (8:05)\n3. Kuliner 100 rb seharian (11:48)",
    kamera: "1. Review kamera vlog murah (9:15)\n2. Edit video di HP, pemula (11:02)\n3. Tips cahaya alami (7:55)"
  };
  const TIER = {
    fan: "Rp15 rb per bulan: lencana dan emoji khusus.",
    sup: "Rp49 rb per bulan: plus video lebih awal dan nama di kredit.",
    crew: "Rp99 rb per bulan: plus voting topik video dan tanya jawab bulanan."
  };

  const copyText = (btn, text) => {
    const orig = btn.textContent;
    const done = (msg) => {
      btn.textContent = msg;
      setTimeout(() => { btn.textContent = orig; }, 1500);
    };
    try {
      navigator.clipboard.writeText(text).then(() => done("Tersalin"), () => done("Salin manual"));
    } catch {
      done("Salin manual");
    }
  };

  function wirePhone(el) {
    const niche = el.dataset.niche;
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.target.classList.toggle("in", e.isIntersecting)),
      { root: el, threshold: niche === "dj" ? 0.4 : 0.25 }
    );
    el.querySelectorAll(".pan").forEach((p) => io.observe(p));

    if (niche === "dj") {
      const bm = el.querySelector("[data-beam]");
      if (bm) {
        const updateBeam = () => {
          const p = el.scrollTop / Math.max(1, el.scrollHeight - el.clientHeight);
          bm.style.setProperty("--h", String(320 - p * 140));
          bm.style.setProperty("--r", Math.sin(p * 9) * 28 + "deg");
        };
        let raf = 0;
        el.addEventListener("scroll", () => {
          if (!raf) raf = requestAnimationFrame(() => { raf = 0; updateBeam(); });
        }, { passive: true });
        updateBeam();
      }
    }

    if (niche === "gm") {
      const n = el.querySelector("[data-cd2]");
      if (n) {
        const tick = () => {
          if (!document.body.contains(n)) return;
          const now = new Date();
          const target = new Date(now);
          target.setHours(20, 0, 0, 0);
          if (target <= now) target.setDate(target.getDate() + 1);
          const d = Math.floor((target - now) / 1000);
          const pad = (x) => String(x).padStart(2, "0");
          n.textContent = `${pad(Math.floor(d / 3600))}:${pad(Math.floor((d % 3600) / 60))}:${pad(d % 60)}`;
        };
        tick();
        setInterval(tick, 1000);
      }
    }

    el.addEventListener("click", (e) => {
      const noop = e.target.closest("[data-noop]");
      if (noop) { e.preventDefault(); return; }
      const b = e.target.closest("[data-a]");
      if (!b) return;
      const a = b.dataset.a;
      const v = b.dataset.v;
      const setActive = (group, btn) => {
        group.querySelectorAll(".on").forEach((x) => x.classList.remove("on"));
        btn.classList.add("on");
      };

      if (a === "cmd") {
        const cur = el.querySelector("[data-cur]");
        const tb = el.querySelector("[data-tb]");
        if (cur && tb && DV[v]) {
          cur.insertAdjacentHTML("beforebegin", `<div><span class="p">$</span> ${esc(b.textContent)}</div><div>${esc(DV[v])}</div>`);
          tb.scrollTop = tb.scrollHeight;
        }
      } else if (a === "f") {
        setActive(b.parentNode, b);
        el.querySelectorAll("details.rp").forEach((r) => { r.hidden = !(v === "all" || r.dataset.t === v); });
      } else if (a === "tab") {
        setActive(b.parentNode, b);
        const cd = el.querySelector("[data-cd]");
        if (cd && CODE[v]) cd.textContent = CODE[v];
      } else if (a === "copyc") {
        const cd = el.querySelector("[data-cd]");
        if (cd) copyText(b, cd.textContent);
      } else if (a === "copy") {
        copyText(b, v || "");
      } else if (a === "sub") {
        const inp = el.querySelector("[data-em2]");
        const msg = el.querySelector("[data-nm]");
        if (inp && msg) msg.textContent = inp.value.trim() ? "Terima kasih. Ini baru demo, belum tersimpan." : "Isi email dulu.";
      } else if (a === "hl") {
        setActive(b.parentNode, b);
        el.querySelectorAll(".vt").forEach((t) => { t.hidden = !(v === "all" || t.dataset.c === v); });
      } else if (a === "vt") {
        const now = el.querySelector("[data-now]");
        if (now) now.textContent = "Dipilih: " + (b.dataset.t || "");
      } else if (a === "cc") {
        setActive(b.parentNode, b);
        el.dataset.cc = v || "";
        const cm = el.querySelector("[data-cm]");
        if (cm) cm.textContent = "";
      } else if (a === "send") {
        const cm = el.querySelector("[data-cm]");
        if (cm) cm.textContent = el.dataset.cc ? `Brief ${el.dataset.cc} siap dikirim. Ini baru demo.` : "Pilih jenis kerja sama dulu.";
      } else if (a === "day") {
        setActive(b.parentNode, b);
        const sch = el.querySelector("[data-sch]");
        if (sch && SCH[v]) sch.textContent = SCH[v];
      } else if (a === "amt") {
        setActive(b.parentNode, b);
        el.dataset.amt = v || "10000";
      } else if (a === "alert") {
        const dn = el.querySelector("[data-dn]");
        const dm = el.querySelector("[data-dm]");
        const al = el.querySelector("[data-al]");
        if (al) {
          const name = esc((dn && dn.value.trim()) || "Anonim");
          const msg = esc((dm && dm.value.trim()) || "");
          const rp = "Rp" + Number(el.dataset.amt || 10000).toLocaleString("id-ID");
          al.innerHTML = `<div class="alr"><b>${name}</b> mengirim ${rp}${msg ? "<br>" + msg : ""}</div>`;
        }
      } else if (a === "remind") {
        if (!b.dataset.o) b.dataset.o = b.textContent;
        const on = b.classList.toggle("on2");
        b.textContent = on ? "✓ Pengingat aktif (demo)" : b.dataset.o;
      } else if (a === "yf") {
        setActive(b.parentNode, b);
        el.querySelectorAll(".yv").forEach((r) => { r.hidden = !(v === "all" || r.dataset.c === v); });
      } else if (a === "rec") {
        setActive(b.parentNode, b);
        const rec = el.querySelector("[data-rec]");
        if (rec && REC[v]) rec.textContent = REC[v];
      } else if (a === "tier") {
        setActive(b.parentNode, b);
        const tm = el.querySelector("[data-tm]");
        if (tm && TIER[v]) tm.textContent = TIER[v];
      }
    });
  }

  document.querySelectorAll(".scr[data-niche]").forEach(wirePhone);

  // Homepage live stage switcher
  const stageTabs = document.querySelectorAll("[data-stage-tab]");
  const stageHost = document.getElementById("liveStageHost");
  if (stageTabs.length && stageHost) {
    let stagesCache = null;
    stageTabs.forEach((btn) => {
      btn.addEventListener("click", async () => {
        const key = btn.dataset.stageTab;
        stageTabs.forEach((t) => {
          const active = t === btn;
          t.classList.toggle("on", active);
          t.setAttribute("aria-selected", String(active));
        });
        if (!stagesCache) {
          const res = await fetch("/stages.json");
          stagesCache = await res.json();
        }
        const info = stagesCache[key];
        if (!info) return;
        stageHost.innerHTML = info.phoneHtml;
        const scr = stageHost.querySelector(".scr[data-niche]");
        if (scr) wirePhone(scr);
        document.getElementById("liveStageRole").textContent = info.stageRole;
        document.getElementById("liveStageTitle").textContent = info.name;
        document.getElementById("liveStageDesc").textContent = info.description;
        document.getElementById("liveStageCtx").textContent = info.contextNote;
        document.getElementById("liveStageList").innerHTML = info.highlights.map((h) => `<li>${esc(h)}</li>`).join("");
        document.getElementById("liveStageTpl").setAttribute("href", `/template/${info.slug}`);
        document.getElementById("liveStagePub").setAttribute("href", `/contoh/${key}`);
        const studioBtn = document.getElementById("liveStageStudio");
        if (studioBtn) studioBtn.setAttribute("href", `/studio?plan=xrv&niche=${key}`);
      });
    });
  }

  // Homepage Bento 10-Block Anatomy Inspector
  const blkPills = document.getElementById("blkPills");
  if (blkPills) {
    const BLOCKS = {
      "gig-schedule": {
        meta: "Dipakai DJ / Musisi · otomatis menghasilkan data Event untuk mesin pencari.",
        json: '{\n  "id": "gigs",\n  "type": "gig-schedule",\n  "items": [{ "title": "Neon Warehouse", "venue": "Warehouse 9", "city": "Jakarta" }]\n}'
      },
      mixtape: {
        meta: "Dipakai DJ / Produser · tautan SoundCloud, Spotify, YouTube, atau Mixcloud.",
        json: '{\n  "id": "mix",\n  "type": "mixtape",\n  "items": [{ "title": "Midnight Frequency Vol.3", "platform": "soundcloud", "minutes": 58 }]\n}'
      },
      repo: {
        meta: "Dipakai Developer · menampilkan daftar repositori open source dengan deskripsi singkat.",
        json: '{\n  "id": "repos",\n  "type": "repo",\n  "items": [{ "name": "nimbus", "url": "https://github.com/example/nimbus" }]\n}'
      },
      "code-snippet": {
        meta: "Dipakai Developer · cuplikan kode hingga 600 karakter, di-escape aman saat render.",
        json: '{\n  "id": "snippet",\n  "type": "code-snippet",\n  "language": "rust",\n  "code": "fn main() { println!(\\"halo, swink\\"); }"\n}'
      },
      video: {
        meta: "Dipakai YouTube · tautan video unggulan berdasarkan YouTube ID tanpa embed berat.",
        json: '{\n  "id": "latest-video",\n  "type": "video",\n  "youtubeId": "dQw4w9WgXcQ",\n  "title": "24 jam keliling Bandung"\n}'
      },
      "live-schedule": {
        meta: "Dipakai Gaming / Streamer · jadwal stream per platform (YouTube, Twitch, TikTok, Discord).",
        json: '{\n  "id": "schedule",\n  "type": "live-schedule",\n  "items": [{ "title": "Co-op malam Jumat", "platform": "discord" }]\n}'
      },
      donate: {
        meta: "Dipakai Gaming / DJ · dukungan stream atau tip via QRIS / tautan eksternal (Rencana).",
        json: '{\n  "id": "tip",\n  "type": "donate",\n  "label": "Dukung stream via QRIS",\n  "method": "qris"\n}'
      },
      signup: {
        meta: "Dipakai semua niche · kumpulkan kontak fans (email/WhatsApp) secara privat (Rencana).",
        json: '{\n  "id": "guest",\n  "type": "signup",\n  "label": "Masuk guest list",\n  "channel": "whatsapp"\n}'
      },
      "media-kit": {
        meta: "Dipakai TikTok/IG, YouTube, DJ · kontak kerja sama brand dan tautan PDF media kit.",
        json: '{\n  "id": "collab",\n  "type": "media-kit",\n  "contactLabel": "Kirim brief kerja sama",\n  "contactUrl": "https://example.com/collab"\n}'
      },
      links: {
        meta: "Dipakai semua niche · tautan utama dengan penanda featured, jadwal tayang, dan rel sponsored.",
        json: '{\n  "id": "socials",\n  "type": "links",\n  "items": [{ "label": "Produk favorit", "url": "https://example.com", "rel": "sponsored" }]\n}'
      }
    };
    blkPills.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-blk]");
      if (!btn) return;
      const key = btn.dataset.blk;
      const info = BLOCKS[key];
      if (!info) return;
      blkPills.querySelectorAll(".blk-pill").forEach((b) => b.classList.toggle("on", b === btn));
      document.getElementById("blkTitle").textContent = key;
      document.getElementById("blkMeta").textContent = info.meta;
      document.getElementById("blkJson").textContent = info.json;
    });
  }

  // Features page filter
  const featFilter = document.getElementById("featFilter");
  const featList = document.getElementById("featList");
  if (featFilter && featList) {
    featFilter.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-feat]");
      if (!btn) return;
      const f = btn.dataset.feat;
      featFilter.querySelectorAll("button").forEach((b) => b.classList.toggle("on", b === btn));
      featList.querySelectorAll("[data-fk]").forEach((row) => {
        row.hidden = !(f === "all" || row.dataset.fk === f);
      });
    });
  }

  // Studio interactive 6 full-screen body-section editor + plan enforcement (free / xrv / xlv)
  const stScr = document.getElementById("stScr");
  if (stScr) {
    const $ = (id) => document.getElementById(id);
    const th = {
      dj: "--tb:#0a0614;--ti:#fff;--ta:#ff2fa3;--tai:#fff;--tr:999px",
      dev: "--tb:#0d1117;--ti:#e6edf3;--ta:#3ddc97;--tai:#0d1117;--tr:6px;--tf:ui-monospace,monospace",
      yt: "--tb:#181214;--ti:#fff;--ta:#e62117;--tai:#fff;--tr:12px",
      sm: "--tb:linear-gradient(170deg,#30194f,#1c1642);--ti:#f7f3ff;--ta:#ff7aa5;--tai:#1b1540;--tr:999px",
      gm: "--tb:linear-gradient(180deg,#14072e 0%,#3a0f66 45%,#a3195b 100%);--ti:#fff7fb;--ta:#2be6ff;--tai:#08131f;--tr:10px"
    };
    const EM = { dj: "🎧", dev: "⌨️", yt: "🎥", sm: "✨", gm: "🎮" };
    const FONTS = {
      system: '"Plus Jakarta Sans",system-ui,-apple-system,sans-serif',
      mono: "ui-monospace,SFMono-Regular,Menlo,monospace",
      serif: 'Georgia,"Times New Roman",serif',
      rounded: '"Bricolage Grotesque",system-ui,sans-serif'
    };
    const NICHE_LINKS = {
      dj: ["Beli tiket malam ini", "Dengar Mixtape Vol.3", "Booking acara & EO"],
      dev: ["GitHub Repositories", "Baca Tulisan Teknis", "Sponsor Open Source"],
      yt: ["Subscribe YouTube", "Video Terbaru (12:40)", "Merch & Sponsor"],
      sm: ["TikTok & Reels Terbaru", "Kode Promo Produk", "Media Kit Brand"],
      gm: ["Tonton Live Stream", "Dukung via QRIS", "Gabung Discord"]
    };
    const NICHE_S3 = {
      dj: {
        title: "Lineup & Mixtape",
        items: [
          { b: "12 DES · Neon Warehouse", s: "Jakarta · 22.00 WIB · Tiket tersedia" },
          { b: "Midnight Frequency Vol.3", s: "58 menit · Techno & House · SoundCloud" },
          { b: "19 DES · Rooftop Sessions", s: "Bandung · 21.00 WIB · Guest list buka" }
        ]
      },
      dev: {
        title: "Projects Open Source",
        items: [
          { b: "nimbus (Rust · ★ 1,2 rb)", s: "Bundler monorepo cepat dengan zero-config." },
          { b: "gotenks-ui (React · ★ 840)", s: "Komponen UI ringan dan aksesibel." },
          { b: "crabline (CLI · ★ 95)", s: "Utility terminal untuk merapikan log." }
        ]
      },
      yt: {
        title: "Video & Playlist Pilihan",
        items: [
          { b: "24 Jam Keliling Bandung", s: "Vlog · 12:40 · 48 rb tayangan" },
          { b: "Review Kamera Vlog Murah", s: "Review · 09:15 · 31 rb tayangan" },
          { b: "Edit Video di HP Pemula", s: "Tutorial · 11:02 · 62 rb tayangan" }
        ]
      },
      sm: {
        title: "Galeri & Produk Afiliasi",
        items: [
          { b: "Earphone Nirkabel · Rp389 rb", s: "Kode promo DINDA10 · potongan 10%" },
          { b: "Tripod Mini Travel · Rp129 rb", s: "Dipakai di semua konten street food" },
          { b: "Paket Endorse & UGC Brand", s: "Mulai Rp800 rb · kirim brief di bawah" }
        ]
      },
      gm: {
        title: "Jadwal Live & Game",
        items: [
          { b: "Kam 20.00 · Open World Utama", s: "Eksplorasi bebas + ngobrol bareng chat" },
          { b: "Jum 21.00 · Co-op Komunitas", s: "Daftar slot mabar lewat server Discord" },
          { b: "Sab 18.00 · Turnamen Penonton", s: "Balapan malam + shoutout pemenang" }
        ]
      }
    };
    const RES = new Set(["admin", "api", "www", "app", "login", "swink", "support", "studio", "daftar", "masuk", "pengaturan", "template", "fitur", "artikel", "harga", "bayar"]);
    const PLAN_META = {
      free: { max: 3, customCount: 0, label: "3 layar", hint: "swink.free: 3 layar (Profil+Links, Body Bento permanen, Niche/Projects + Footer Basic) + floating watermark." },
      xrv: { max: 7, customCount: 3, label: "6+1 layar", hint: "swink.xrv: 6+1 layar penuh (3 Custom Section + 1 Footer khusus dari 7 template), sampul modern, BG kustom, bebas watermark." },
      xlv: { max: 10, customCount: 6, label: "9+1 layar", hint: "swink.xlv: 9+1 layar flagship (6 Custom Section + 1 Footer khusus), font, kotak kaca, sudut kartu, kendali komponen tanpa batas." }
    };

    const makeTilesFromNicheS3 = (nicheKey) =>
      (NICHE_S3[nicheKey] || NICHE_S3.dj).items.map((it, idx) => ({
        title: it.b,
        desc: it.s,
        color: idx === 0 ? "#ffffff" : idx === 1 ? "#5eead4" : "#ffd23f",
        img: "",
        col: idx === 0 ? 6 : 3,
        row: idx === 0 ? 2 : 1
      }));

    const makeDefaultCustomTiles = (title) => [
      { title, desc: "**Sorotan utama** dengan *Markdown* ringan.", color: "#ffffff", img: "", col: 4, row: 2 },
      { title: "Detail #1", desc: "Info singkat atau kode promo.", color: "#5eead4", img: "", col: 2, row: 1 },
      { title: "Detail #2", desc: "Tautan atau jadwal pendukung.", color: "#ffd23f", img: "", col: 2, row: 1 }
    ];

    const qs = new URLSearchParams(location.search);
    const urlPlan = qs.get("plan");
    const urlNiche = qs.get("niche");
    const initNiche = urlNiche && NICHE_LINKS[urlNiche] ? urlNiche : "dj";
    if ($("sk")) $("sk").value = initNiche;
    const makeS1Links = (nicheKey) =>
      (NICHE_LINKS[nicheKey] || NICHE_LINKS.dj).map((lbl) => ({ label: lbl, url: "https://swink.my.id", from: "", until: "" }));

    const SOCIAL_DEFS = [
      { key: "ig", label: "IG", placeholder: "instagram.com/kamu" },
      { key: "tt", label: "TT", placeholder: "tiktok.com/@kamu" },
      { key: "yt", label: "YT", placeholder: "youtube.com/@kamu" },
      { key: "x", label: "X", placeholder: "x.com/kamu" },
      { key: "sp", label: "SP", placeholder: "open.spotify.com/..." },
      { key: "gh", label: "GH", placeholder: "github.com/kamu" }
    ];

    const st = {
      plan: urlPlan === "xrv" || urlPlan === "xlv" ? urlPlan : "free",
      a: "",
      aKey: "",
      aPos: { x: 50, y: 50 },
      aZoom: 1,
      c: "",
      cKey: "",
      cPos: { x: 50, y: 50 },
      cZoom: 1,
      bgImg: "",
      accent: "",
      activeSlide: 0,
      s1Links: makeS1Links(initNiche),
      socials: { ig: "https://instagram.com/swink", tt: "https://tiktok.com/@swink", yt: "https://youtube.com/@swink", x: "", sp: "", gh: "" },
      seo: { indexable: true, desc: "" },
      s2Layout: "bento",
      s2Title: "Sorotan & Cerita",
      s2Body: "Kenali karya utama, pencapaian, dan alasan fans mengikuti panggung ini.",
      s2Tiles: [
        { title: "Karya Utama", desc: "**Sorotan utama** dengan *Markdown* ringan & `kode`.", color: "#ffffff", img: "", col: 4, row: 2 },
        { title: "100% Asli", desc: "Langsung dari kreator tanpa algoritma.", color: "#5eead4", img: "", col: 2, row: 1 },
        { title: "24/7 Aktif", desc: "Cepat dibuka di browser IG & TikTok.", color: "#ffd23f", img: "", col: 2, row: 1 }
      ],
      s3Title: (NICHE_S3[initNiche] || NICHE_S3.dj).title,
      s3Style: "bento",
      s3Tiles: makeTilesFromNicheS3(initNiche),
      customs: [
        { preset: "bento", title: "Jadwal & Agenda", tiles: makeDefaultCustomTiles("Jadwal & Agenda") },
        { preset: "editorial", title: "Merch & Rekomendasi", tiles: makeDefaultCustomTiles("Merch & Rekomendasi") },
        { preset: "horizontal", title: "Spotlight Media", tiles: makeDefaultCustomTiles("Spotlight Media") },
        { preset: "lp-hero", title: "Hero Penawaran Utama", tiles: [
          { title: "Bangun Website Tanpa Coding", desc: "Siap pakai dalam **5 menit** langsung dari ponsel atau desktop.", color: "#ffffff", img: "", col: 6, row: 2 },
          { title: "Mulai Sekarang", desc: "Daftar gratis tanpa kartu kredit.", color: "#5eead4", img: "", col: 3, row: 1 },
          { title: "Lihat Demo", desc: "Cek contoh landing page aktif.", color: "#ffd23f", img: "", col: 3, row: 1 }
        ] },
        { preset: "lp-pricing", title: "Paket & Harga Produk", tiles: [
          { title: "Paket Starter · Rp99 rb", desc: "Cocok untuk **mulai cepat** dengan fitur inti.", color: "#ffffff", img: "", col: 3, row: 1 },
          { title: "Paket Pro · Rp249 rb", desc: "**Paling laris** · dukungan penuh & domain sendiri.", color: "#5eead4", img: "", col: 3, row: 1 },
          { title: "Paket Bisnis · Rp499 rb", desc: "Untuk tim, multi-halaman, & konsultasi prioritas.", color: "#ffd23f", img: "", col: 6, row: 1 }
        ] },
        { preset: "lp-faq", title: "Pertanyaan Umum (FAQ)", tiles: [
          { title: "Apakah perlu bisa coding?", desc: "Tidak sama sekali. Semua elemen disusun langsung di Studio visual.", color: "#ffffff", img: "", col: 6, row: 1 },
          { title: "Berapa lama website aktif?", desc: "Langsung aktif otomatis begitu kamu klik tombol Terbitkan.", color: "#5eead4", img: "", col: 6, row: 1 },
          { title: "Bisa pakai domain sendiri?", desc: "Ya, cukup tambahkan 1 CNAME di pengaturan DNS domainmu.", color: "#ffd23f", img: "", col: 6, row: 1 }
        ] }
      ],
      s6Footer: "basic-cta",
      s6Title: "Tetap Terhubung"
    };

    const getTileBucket = (scope) => {
      if (scope === "s2") return st.s2Tiles;
      if (scope === "s3") return st.s3Tiles;
      if (scope.startsWith("c")) {
        const idx = Number(scope.slice(1));
        return st.customs[idx] ? st.customs[idx].tiles : null;
      }
      return null;
    };

    const SMART_SUGGEST = {
      dj: { flow: "full", s2: "bento", s3: "cards", bg: "aurora", glass: "neon", radius: "22px", footerPaid: "pro-qris", note: "Saran DJ: Layar Penuh + Aurora Mesh + Kaca Neon + Footer QRIS untuk panggung maksimal." },
      dev: { flow: "flow", s2: "editorial", s3: "horizontal", bg: "borealis", glass: "none", radius: "6px", footerPaid: "pro-spotlight", note: "Saran Developer: Mode Ringkas (Tidak Full) + Pembungkus Kosong (Minimalis) + Emerald Borealis." },
      yt: { flow: "flow", s2: "gallery", s3: "horizontal", bg: "sunset", glass: "solid", radius: "13px", footerPaid: "pro-kit", note: "Saran YouTube: Mode Ringkas + Pembungkus Solid Matte (Tanpa Glass) + Cinema Sunset + Media Kit." },
      sm: { flow: "full", s2: "bento", s3: "horizontal", bg: "silk", glass: "solid", radius: "22px", footerPaid: "pro-kit", note: "Saran TikTok/IG: Layar Penuh + Pembungkus Solid Matte + Velvet Rose Silk + Katalog Afiliasi." },
      gm: { flow: "full", s2: "editorial", s3: "horizontal", bg: "prism", glass: "solid", radius: "13px", footerPaid: "pro-qris", note: "Saran Gaming: Layar Penuh + Cyber Prism Horizon + Solid Matte + Footer QRIS & Discord." }
    };

    const HORIZ_NICHE = {
      dj: {
        badge: "Horizontal Flyer & Setlist",
        row2: `<div class="h-scroll"><div class="m-card"><b>🎧 Neon Warehouse · 12 DES</b><small>Main Stage 22.00 · Tiket Early Bird</small></div><div class="m-card"><b>🎵 Midnight Freq Vol.3</b><small>58 menit · Techno &amp; House Set</small></div></div>`,
        row3: `<div class="arch-flow"><span class="arch-node">Lineup</span>→<span class="arch-node">Mixtape</span>→<span class="arch-node">Tiket</span>→<span class="arch-node">Guest List</span></div>`
      },
      dev: {
        badge: "Horizontal Repo & Peta Arsitektur",
        row2: `<div class="h-scroll"><div class="m-card"><b>📦 nimbus · Rust Monorepo</b><small>★ 1,2 rb · Build 10x lebih cepat</small></div><div class="m-card"><b>⚛️ gotenks-ui · React 19</b><small>★ 840 · Komponen aksesibel</small></div></div>`,
        row3: `<div class="arch-flow"><span class="arch-node">Web</span>→<span class="arch-node">Edge</span>→<span class="arch-node">API</span>→<span class="arch-node">DB</span></div>`
      },
      yt: {
        badge: "Horizontal Video 16:9 Showcase",
        row2: `<div class="h-scroll"><div class="m-card"><b>▶ 24 Jam Keliling Bandung</b><small>12:40 · 48 rb tayangan · Vlog</small></div><div class="m-card"><b>▶ Review Kamera Murah</b><small>09:15 · 31 rb tayangan · Review</small></div></div>`,
        row3: `<div class="arch-flow"><span class="arch-node">Vlog</span>·<span class="arch-node">Review</span>·<span class="arch-node">Tutorial</span>·<span class="arch-node">Merch</span></div>`
      },
      sm: {
        badge: "Horizontal Lookbook & Afiliasi",
        row2: `<div class="h-scroll"><div class="m-card"><b>✨ Earphone Favorit · DINDA10</b><small>Rp389 rb · Diskon 10%</small></div><div class="m-card"><b>📷 Tripod Mini · DINDA10</b><small>Rp129 rb · Rekomendasi harian</small></div></div>`,
        row3: `<div class="arch-flow"><span class="arch-node">Reels</span>·<span class="arch-node">Promo</span>·<span class="arch-node">Media Kit</span>·<span class="arch-node">Brand</span></div>`
      },
      gm: {
        badge: "Horizontal Clip & Live Arena",
        row2: `<div class="h-scroll"><div class="m-card"><b>🎮 Open World Seri Utama</b><small>Live Kam 20.00 · YouTube</small></div><div class="m-card"><b>🏎️ Balapan Lawan Chat</b><small>Live Rab 19.30 · Discord</small></div></div>`,
        row3: `<div class="arch-flow"><span class="arch-node">Countdown</span>→<span class="arch-node">Live</span>→<span class="arch-node">QRIS</span>→<span class="arch-node">Discord</span></div>`
      }
    };

    // Safe inline Markdown renderer (escapes HTML first, zero raw HTML injection)
    const renderMiniMd = (raw) =>
      esc(raw)
        .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
        .replace(/\*([^*]+)\*/g, "<em>$1</em>")
        .replace(/`([^`]+)`/g, "<code>$1</code>")
        .replace(/\n/g, "<br>");

    const renderTile = (tile, extraClass, isPaid, tagText = "", extraStyle = "") => {
      const hasImg = isPaid && Boolean(tile.img);
      const style = `color:${esc(tile.color || "#ffffff")}${hasImg ? `;background-image:url('${tile.img}')` : ""}${extraStyle}`;
      return `<div class="m-card ${extraClass}${hasImg ? " has-img" : ""}" style="${style}">
        ${tagText ? `<span class="slide-tag" style="margin:0">${esc(tagText)}</span>` : ""}
        <div class="m-md"><b style="color:${esc(tile.color || "#ffffff")}">${esc(tile.title)}</b><small style="color:${esc(tile.color || "#ffffff")}">${renderMiniMd(tile.desc)}</small></div>
      </div>`;
    };

    const XRV_LP_PRESETS = new Set(["lp-hero", "lp-faq"]);
    const XLV_ONLY_LP_PRESETS = new Set(["lp-pricing", "lp-testi", "lp-lead"]);
    const XLV_LP_PRESETS = new Set([...XRV_LP_PRESETS, ...XLV_ONLY_LP_PRESETS]);

    const renderFlexibleTiles = (layout, tiles, nicheKey, isPaid, fallbackTitle, isXlv = false) => {
      const safeTiles = tiles.length ? tiles : [{ title: fallbackTitle, desc: "Tambahkan kotak di editor.", color: "#ffffff", img: "", col: 6, row: 2 }];
      const c1 = safeTiles[0];
      const c2 = safeTiles[1] || c1;
      const c3 = safeTiles[2] || c2;
      const canUseLp = (XRV_LP_PRESETS.has(layout) && isPaid) || (XLV_ONLY_LP_PRESETS.has(layout) && isXlv);
      if (canUseLp) {
        if (layout === "lp-hero") {
          return `<div class="lp-box">
            <span class="slide-tag" style="margin:0">✦ Zero-Coding Landing Hero (xlv)</span>
            <h4 class="lp-h">${esc(c1.title)}</h4>
            <p class="lp-p">${renderMiniMd(c1.desc)}</p>
            <div class="lp-cta-row">
              <a class="pb" href="#studio" data-noop style="margin:0;padding:10px 14px;font-size:13px">${esc(c2.title)}</a>
              <a class="pb o" href="#studio" data-noop style="margin:0;padding:10px 14px;font-size:13px">${esc(c3.title)}</a>
            </div>
            <div class="lp-trust"><span>⚡ Tanpa Coding</span><span>🔒 HTTPS Aktif</span><span>📱 Siap Mobile</span></div>
          </div>`;
        }
        if (layout === "lp-pricing") {
          return `<div class="lp-price-list">
            ${safeTiles
              .slice(0, 3)
              .map(
                (t, idx) => `<div class="m-card${idx === 1 ? " m-accent" : ""}">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
                    <b style="color:${esc(t.color || "#ffffff")}">${esc(t.title)}</b>
                    ${idx === 1 ? '<span class="slide-tag" style="margin:0">Populer</span>' : ""}
                  </div>
                  <small>${renderMiniMd(t.desc)}</small>
                </div>`
              )
              .join("")}
            <a class="pb" href="#studio" data-noop style="margin:2px 0 0;padding:9px;font-size:12.5px">Pilih Paket &amp; Pesan →</a>
          </div>`;
        }
        if (layout === "lp-faq") {
          return `<div class="lp-faq">
            ${safeTiles
              .map(
                (t, idx) => `<details class="m-card"${idx === 0 ? " open" : ""}>
                  <summary style="cursor:pointer;font-weight:700;font-size:12.5px;color:${esc(t.color || "#ffffff")}">${esc(t.title)}</summary>
                  <small style="margin-top:6px">${renderMiniMd(t.desc)}</small>
                </details>`
              )
              .join("")}
          </div>`;
        }
        if (layout === "lp-testi") {
          return `<div class="lp-price-list">
            ${safeTiles
              .map(
                (t, idx) => `<div class="m-card${idx === 0 ? " m-accent" : ""}">
                  <div style="color:#ffd23f;font-size:11px;margin-bottom:3px">★★★★★</div>
                  <small>“${renderMiniMd(t.desc)}”</small>
                  <b style="margin-top:5px;font-size:11.5px;color:${esc(t.color || "#ffffff")}">— ${esc(t.title)}</b>
                </div>`
              )
              .join("")}
          </div>`;
        }
        // lp-lead: Zero-Coding Lead / Booking Form
        return `<div class="lp-box">
          <div class="m-card m-accent"><b>${esc(c1.title)}</b><small>${renderMiniMd(c1.desc)}</small></div>
          <input class="in2" type="text" placeholder="Nama lengkap / Brand" readonly style="margin:0;padding:8px 10px;font-size:12px">
          <input class="in2" type="text" placeholder="Email atau WhatsApp aktif" readonly style="margin:0;padding:8px 10px;font-size:12px">
          <a class="pb" href="#studio" data-noop style="margin:0;padding:10px;font-size:12.5px">${esc(c2.title || "Kirim Permintaan")}</a>
        </div>`;
      }
      if (layout === "custom" && isPaid) {
        return `<div class="bf-custom">
          ${safeTiles
            .map((tile, idx) => {
              const c = Math.max(2, Math.min(6, Number(tile.col) || 3));
              const r = Math.max(1, Math.min(2, Number(tile.row) || 1));
              return renderTile(tile, idx === 0 ? "m-accent" : "", true, idx === 0 ? "Kanvas" : "", `;grid-column:span ${c};grid-row:span ${r}`);
            })
            .join("")}
        </div>`;
      }
      if (layout === "horizontal") {
        const hn = HORIZ_NICHE[nicheKey] || HORIZ_NICHE.dev;
        return `<div class="bf-horiz">
          ${renderTile(c1, "m-accent", isPaid, hn.badge)}
          ${hn.row2}
          <div class="m-card" style="justify-content:center"><b>${esc(c2.title)} · ${esc(c3.title)}</b>${hn.row3}</div>
        </div>`;
      }
      if (layout === "editorial") {
        return `<div class="bento-full bf-editorial">
          ${renderTile(c1, "m-accent t1", isPaid, "Editorial")}
          ${renderTile(c2, "t2", isPaid)}
          ${renderTile(c3, "t3", isPaid)}
          <div class="m-card t4"><div class="m-num">01</div><small>Presisi</small></div>
          <div class="m-card t5"><div class="m-num">02</div><small>Penuh</small></div>
        </div>`;
      }
      if (layout === "gallery") {
        return `<div class="bento-full bf-collage">
          ${renderTile(c2, "t1", isPaid)}
          ${renderTile(c1, "m-accent t2", isPaid, "Sorotan")}
          ${renderTile(c3, "t3", isPaid)}
          <div class="m-card t4"><b>Lanjut</b><small>Geser ke bawah →</small></div>
        </div>`;
      }
      if (layout === "cards") {
        return `<div class="m-gal">${safeTiles.map((t, i) => renderTile(t, i === 0 ? "m-accent" : "", isPaid)).join("")}</div>`;
      }
      // default: Bento Abstrak Full (4x2 + 2x1 + 2x1 + 2x1 + 4x1)
      return `<div class="bento-full bf-mosaic">
        ${renderTile(c1, "m-accent t1", isPaid, "Utama")}
        ${renderTile(c2, "t2", isPaid)}
        ${renderTile(c3, "t3", isPaid)}
        <div class="m-card t4"><div class="m-num">⚡</div><small>Ringan</small></div>
        <div class="m-card t5"><b>${esc(fallbackTitle)}</b><small>${safeTiles.length} kotak aktif · rasio penuh 1 layar.</small></div>
      </div>`;
    };

    const renderSection2 = (nicheKey, isPaid, isXlv) =>
      renderFlexibleTiles(st.s2Layout, st.s2Tiles, nicheKey, isPaid, st.s2Title, isXlv);

    const renderCustomPreset = (preset, title) => {
      const t = esc(title);
      switch (preset) {
        case "products":
          return `<div class="m-bento">
            <div class="m-card"><b>Kaos Edisi Rilis</b><small>Rp149 rb · Kode SWINK10</small></div>
            <div class="m-card"><b>Preset &amp; Kit</b><small>Rp89 rb · Unduh instan</small></div>
            <div class="m-card m-hero"><b>${t}</b><small>Klik produk untuk salin kode diskon atau buka toko resmi.</small></div>
          </div>`;
        case "media":
          return `<div class="m-gal">
            <div class="vid" style="margin:0">▶</div>
            <div class="m-card"><b>${t}</b><small>Cuplikan karya terbaru berdurasi singkat untuk pengunjung baru.</small></div>
          </div>`;
        case "social":
          return `<div class="m-gal">
            <div class="m-card"><b>“Panggungnya rapi dan langsung jelas.”</b><small>— Promotor Event, Jakarta</small></div>
            <div class="m-card"><b>“Lebih gampang cari jadwal dan link penting.”</b><small>— Pendukung Komunitas</small></div>
          </div>`;
        case "booking":
          return `<div class="m-gal">
            <div class="m-card"><b>${t}</b><small>Terbuka untuk kolaborasi, booking acara, dan dukungan langsung via QRIS (Rencana).</small></div>
            <a class="pb" href="#studio" data-noop style="margin:0">Kirim Brief / Booking</a>
          </div>`;
        default: // schedule
          return `<div class="m-gal">
            <div class="m-card"><b>12 DES · Sesi Utama</b><small>Jakarta · 20.00 WIB · Slot terbatas</small></div>
            <div class="m-card"><b>19 DES · Sesi Komunitas</b><small>Online Live · 21.00 WIB</small></div>
            <div class="m-card"><b>26 DES · Rilis Spesial</b><small>Pengumuman langsung di panggung ini</small></div>
          </div>`;
      }
    };

    const PRO_FOOTERS = new Set(["pro-kit", "pro-qris", "pro-split", "pro-spotlight"]);

    const renderFooterContent = (slug, isPaid, compact) => {
      const t = esc(st.s6Title);
      const activeKey = !isPaid && PRO_FOOTERS.has(st.s6Footer) ? "basic-cta" : st.s6Footer;
      let body = "";

      switch (activeKey) {
        case "basic-social":
          body = `<div style="text-align:center">
            <b style="font-size:13px">${t}</b>
            <div class="m-foot-links"><span>Instagram</span><span>TikTok</span><span>YouTube</span><span>WhatsApp</span></div>
          </div>`;
          break;
        case "basic-minimal":
          body = `<div style="text-align:center">
            <p class="s-sub" style="margin:0 0 6px">${t} · swink.my.id/${esc(slug || "namakamu")}</p>
            <div class="m-foot-links"><span>Beranda</span><span>Kontak</span><span>Bagikan</span></div>
          </div>`;
          break;
        case "pro-kit":
          body = `<div class="m-foot-grid">
            <div class="m-card"><b>${t} · Media Kit Brand</b><small>Profil audiens, rate card, dan panduan kolaborasi resmi.</small></div>
            <a class="pb" href="#studio" data-noop style="margin:0">Hubungi Manajemen</a>
            <a class="pb o" href="#studio" data-noop style="margin:0">Unduh Media Kit PDF</a>
          </div>`;
          break;
        case "pro-qris":
          body = `<div class="m-foot-grid">
            <div class="m-card"><b>${t} · Dukung via QRIS</b><small>Kirim tip, shoutout, atau request langsung dari halaman ini (Rencana).</small></div>
            <a class="pb" href="#studio" data-noop style="margin:0">Kirim Dukungan QRIS</a>
          </div>`;
          break;
        case "pro-split":
          body = `<div class="m-bento">
            <div class="m-card"><b>Kontak Cepat</b><small>Booking &amp; kolaborasi langsung.</small></div>
            <div class="m-card"><b>Komunitas</b><small>Discord, IG, dan update mingguan.</small></div>
            <div class="m-card m-hero"><b>${t}</b><small>Semua kanal resmi terverifikasi dalam satu panggung.</small></div>
          </div>`;
          break;
        case "pro-spotlight":
          body = `<div class="m-foot-grid">
            <div class="m-card"><b>✦ ${t}</b><small>Berlangganan update karya, jadwal eksklusif, dan rilis terbatas.</small></div>
            <a class="pb" href="#studio" data-noop style="margin:0">Daftar Newsletter Kreator</a>
            <div class="m-foot-links"><span>Instagram</span><span>TikTok</span><span>YouTube</span><span>Email</span></div>
          </div>`;
          break;
        default: // basic-cta
          body = `<div class="m-foot-grid">
            <div class="m-card"><b>${t}</b><small>${compact ? "Gabung daftar fans untuk info rilis terbaru." : "Gabung daftar fans untuk info jadwal, rilis, dan promo lebih awal."}</small></div>
            <a class="pb" href="#studio" data-noop style="margin:0;padding:${compact ? "9px" : "12px"}">Gabung Daftar Fans</a>
          </div>`;
          break;
      }

      const branding = isPaid
        ? `<div class="foot-brand-subtle">powered quietly by swink · ${esc(slug || "namakamu")}</div>`
        : `<a class="foot-brand-free" href="/daftar"><span>✦ Dibuat dengan <u>swink.my.id</u></span><span>Buat gratis →</span></a>`;

      return body + branding;
    };

    const syncPlanLocks = () => {
      const isXrv = st.plan === "xrv" || st.plan === "xlv";
      const isXlv = st.plan === "xlv";
      $("sbg").disabled = !isXrv;
      $("fc").disabled = !isXrv;
      $("fb").disabled = !isXrv;
      $("fcWrap").classList.toggle("locked", !isXrv);
      $("fbWrap").classList.toggle("locked", !isXrv);
      $("sfont").disabled = !isXlv;
      $("sglass").disabled = !isXlv;
      $("sradius").disabled = !isXlv;

      const setTag = (id, open, label) => {
        const el = $(id);
        if (!el) return;
        el.classList.toggle("open", open);
        el.textContent = open ? "aktif" : label;
      };
      setTag("lockCover", isXrv, "xrv+");
      setTag("lockBg", isXrv, "xrv+");
      setTag("lockCanvas", isXrv, "xrv+");
      setTag("lockFont", isXlv, "xlv");
      setTag("lockGlass", isXlv, "xlv");
      setTag("lockRadius", isXlv, "xlv");

      if (!isXrv) {
        $("sbg").value = "none";
        if (PRO_FOOTERS.has(st.s6Footer)) st.s6Footer = "basic-cta";
        if (st.s2Layout === "custom" || XLV_LP_PRESETS.has(st.s2Layout)) st.s2Layout = "bento";
        if (st.s3Style === "custom" || XLV_LP_PRESETS.has(st.s3Style)) st.s3Style = "bento";
      }
      if (!isXlv) {
        $("sfont").value = "system";
        $("sglass").value = "soft";
        $("sradius").value = "13px";
        if (XLV_ONLY_LP_PRESETS.has(st.s2Layout)) st.s2Layout = "bento";
        if (XLV_ONLY_LP_PRESETS.has(st.s3Style)) st.s3Style = "bento";
      }
      $("planBadge").textContent = `swink.${st.plan}`;
      $("planHint").textContent = PLAN_META[st.plan].hint;
      document.querySelectorAll("#planTabs [data-plan]").forEach((b) => {
        const active = b.dataset.plan === st.plan;
        b.classList.toggle("on", active);
        b.setAttribute("aria-selected", String(active));
      });
    };

    const customPresetOpts = (selected, isXrv, isXlv = false) =>
      [
        ["bento", "1. Bento Abstrak Full", false],
        ["editorial", "2. Editorial Magazine Full", false],
        ["gallery", "3. Diagonal Collage Full", false],
        ["horizontal", "4. Horizontal Full (Niche)", false],
        ["cards", "5. Daftar Kartu Penuh", false],
        ["custom", "6. Kanvas Bebas Drag & Rasio (xrv+)", !isXrv],
        ["lp-hero", "7. Landing Hero + CTA Ganda (xrv+)", !isXrv],
        ["lp-faq", "8. FAQ Akordeon Interaktif (xrv+)", !isXrv],
        ["lp-pricing", "9. Tabel Paket & Harga (xlv)", !isXlv],
        ["lp-testi", "10. Testimoni & Bukti Sosial (xlv)", !isXlv],
        ["lp-lead", "11. Formulir Lead & Booking (xlv)", !isXlv]
      ]
        .map(([val, lbl, dis]) => `<option value="${val}"${selected === val ? " selected" : ""}${dis ? " disabled" : ""}>${lbl}</option>`)
        .join("");

    const renderTileEditor = (scope, tiles, isXrv, editable = true) => `
      <div class="tile-grid">
        ${tiles
          .map(
            (tile, ti) => `<div class="tile-row" data-scope="${scope}" data-tile-idx="${ti}"${isXrv && editable ? ' draggable="true"' : ""}>
              <div class="tile-bar">
                <b style="font-size:11.5px;min-width:60px">${isXrv && editable ? "⠿ " : ""}Kotak ${ti + 1}</b>
                <input type="text" data-scope="${scope}" data-t-title="${ti}" value="${esc(tile.title)}" maxlength="28" style="flex:1;min-width:84px"${editable ? "" : " disabled"} aria-label="Judul Kotak ${ti + 1}">
                <input type="color" data-scope="${scope}" data-t-color="${ti}" value="${esc(tile.color)}"${editable ? "" : " disabled"} title="Warna teks Kotak ${ti + 1}">
                <label class="tile-img-btn${isXrv && editable ? "" : " locked"}" title="${isXrv ? "Unggah gambar latar kotak" : "Gambar di dalam kotak butuh swink.xrv+"}">🖼️ ${tile.img ? "Ganti" : "Gambar"}${isXrv ? "" : " (xrv+)"}<input type="file" accept="image/*" hidden data-scope="${scope}" data-t-img="${ti}"${isXrv && editable ? "" : " disabled"}></label>
                ${editable && tiles.length > 1 ? `<button type="button" class="act-btn btn-del ico-only" data-scope="${scope}" data-t-del="${ti}" title="Hapus kotak" aria-label="Hapus kotak"><svg class="ico" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 7h14l-1.1 12.2a2 2 0 0 1-2 1.8H8.1a2 2 0 0 1-2-1.8L5 7Z" fill="#f43f5e" fill-opacity=".28" stroke="#fb7185" stroke-width="1.8" stroke-linejoin="round"/><path d="M3.5 7h17M9.2 7V5a1.8 1.8 0 0 1 1.8-1.8h2A1.8 1.8 0 0 1 14.8 5v2M10 11.5v5M14 11.5v5" stroke="#fda4af" stroke-width="1.8" stroke-linecap="round"/></svg></button>` : ""}
              </div>
              <input type="text" data-scope="${scope}" data-t-desc="${ti}" value="${esc(tile.desc)}" maxlength="90"${editable ? "" : " disabled"} placeholder="Markdown: **tebal**, *miring*, \`kode\`" aria-label="Teks Kotak ${ti + 1}">
              ${isXrv && editable ? `<div class="ratio-bar"><span>Rasio:</span>
                <select data-scope="${scope}" data-t-col="${ti}" aria-label="Lebar Kotak ${ti + 1}">
                  <option value="2"${tile.col === 2 ? " selected" : ""}>Lebar 2/6</option>
                  <option value="3"${tile.col === 3 ? " selected" : ""}>Lebar 3/6</option>
                  <option value="4"${tile.col === 4 ? " selected" : ""}>Lebar 4/6</option>
                  <option value="6"${tile.col === 6 ? " selected" : ""}>Lebar 6/6</option>
                </select>
                <select data-scope="${scope}" data-t-row="${ti}" aria-label="Tinggi Kotak ${ti + 1}">
                  <option value="1"${tile.row === 1 ? " selected" : ""}>Tinggi 1 baris</option>
                  <option value="2"${tile.row === 2 ? " selected" : ""}>Tinggi 2 baris</option>
                </select>
              </div>` : ""}
            </div>`
          )
          .join("")}
        ${editable && tiles.length < 5 ? `<button type="button" class="cp" data-scope="${scope}" data-t-add="1" style="justify-self:start">+ Tambah kotak (${tiles.length}/5)</button>` : ""}
      </div>`;

    const renderSecControls = () => {
      const k = $("sk").value;
      const isXrv = st.plan === "xrv" || st.plan === "xlv";
      const isXlv = st.plan === "xlv";
      const meta = PLAN_META[st.plan];
      $("secCounter").textContent = `${meta.label} aktif`;
      const sug = SMART_SUGGEST[k] || SMART_SUGGEST.dj;
      if ($("suggestText")) $("suggestText").textContent = sug.note;

      const customCards = st.customs
        .map((c, idx) => {
          const slideNo = idx + 4;
          const unlocked = idx < meta.customCount;
          const reqLabel = idx < 3 ? "xrv+" : "xlv";
          return `<details class="slot-card${unlocked ? "" : " locked-slot"}">
            <summary class="slot-top" style="cursor:pointer;list-style:none"><b>▸ Layar ${slideNo} · Custom #${idx + 1} (${c.tiles.length} kotak) <span class="lock-tag${unlocked ? " open" : ""}">${unlocked ? "edit kotak" : reqLabel}</span></b><button type="button" class="slot-jump" data-jump="${slideNo - 1}">${unlocked ? "Lihat" : "Terkunci"}</button></summary>
            <div class="row2" style="margin-top:6px">
              <select data-c-preset="${idx}"${unlocked ? "" : " disabled"} aria-label="Preset Layar ${slideNo}">${customPresetOpts(c.preset, isXrv, isXlv)}</select>
              <input type="text" data-c-title="${idx}" value="${esc(c.title)}" maxlength="36"${unlocked ? "" : " disabled"} aria-label="Judul Layar ${slideNo}">
            </div>
            ${renderTileEditor(`c${idx}`, c.tiles, isXrv, unlocked)}
          </details>`;
        })
        .join("");

      const footerSlideIdx = isXrv ? meta.max - 1 : 2;
      $("secList").innerHTML = `
        <details class="slot-card">
          <summary class="slot-top" style="cursor:pointer;list-style:none"><b>▸ Layar 1 · Profil, Ikon Sosial &amp; Jadwal Tautan <span class="lock-tag open">permanen</span></b><button type="button" class="slot-jump" data-jump="0">Lihat</button></summary>
          <div class="tile-grid" style="margin-top:6px">
            ${st.s1Links
              .map(
                (lk, li) => `<div class="s1-link-card">
                  <div class="row2">
                    <input type="text" data-s1-link="${li}" value="${esc(lk.label)}" maxlength="36" placeholder="Judul tombol" aria-label="Tombol Link ${li + 1}">
                    <input type="url" data-s1-url="${li}" value="${esc(lk.url || "")}" maxlength="160" placeholder="https://..." aria-label="URL Link ${li + 1}">
                  </div>
                  <div class="sched-row">
                    <label>Mulai tayang<input type="date" data-s1-from="${li}" value="${esc(lk.from || "")}"></label>
                    <label>Selesai tayang<input type="date" data-s1-until="${li}" value="${esc(lk.until || "")}"></label>
                  </div>
                </div>`
              )
              .join("")}
            <div class="note" style="margin:4px 0 0">Ikon Sosial (tampil tepat di bawah bio Layar 1):</div>
            <div class="soc-grid">
              ${SOCIAL_DEFS.map((sd) => `<input type="text" data-soc="${sd.key}" value="${esc(st.socials[sd.key] || "")}" placeholder="${sd.label}: ${sd.placeholder}" aria-label="URL ${sd.label}">`).join("")}
            </div>
          </div>
        </details>
        <details class="slot-card" open>
          <summary class="slot-top" style="cursor:pointer;list-style:none"><b>▸ Layar 2 · Body Bento &amp; Kanvas (${st.s2Tiles.length} kotak) <span class="lock-tag open">permanen · 5 opsi</span></b><button type="button" class="slot-jump" data-jump="1">Lihat</button></summary>
          <div class="row2" style="margin-top:6px">
            <select data-bind="s2Layout" aria-label="Layout Section 2">${customPresetOpts(st.s2Layout, isXrv, isXlv)}</select>
            <input type="text" data-bind="s2Title" value="${esc(st.s2Title)}" maxlength="36" aria-label="Judul Section 2">
          </div>
          <p class="note" style="margin:4px 0 0">${isXrv ? "<b>Kanvas Terkunci (xrv+):</b> seret (drag ⠿) kotak untuk tukar urutan, atur rasio lebar/tinggi di grid 6×3, dan tulis isi memakai Markdown (<code>**tebal**</code>, <code>*miring*</code>, <code>`kode`</code>)." : "Edit teks &amp; warna kotak di bawah. Upgrade ke <b>swink.xrv / swink.xlv</b> untuk drag-and-drop, rasio bebas, dan gambar kotak."}</p>
          ${renderTileEditor("s2", st.s2Tiles, isXrv, true)}
        </details>
        <details class="slot-card">
          <summary class="slot-top" style="cursor:pointer;list-style:none"><b>▸ Layar 3 · Projects / Ekspresi Niche (${st.s3Tiles.length} kotak) <span class="lock-tag open">edit kotak</span></b><button type="button" class="slot-jump" data-jump="2">Lihat</button></summary>
          <div class="row2" style="margin-top:6px">
            <select data-bind="s3Style" aria-label="Layout Section 3">${customPresetOpts(st.s3Style, isXrv, isXlv)}</select>
            <input type="text" data-bind="s3Title" value="${esc(st.s3Title)}" maxlength="36" aria-label="Judul Section 3">
          </div>
          ${renderTileEditor("s3", st.s3Tiles, isXrv, true)}
        </details>
        ${customCards}
        <div class="slot-card">
          <div class="slot-top"><b>${isXrv ? `Layar ${meta.max} · Footer Panggung (7 opsi)` : "Footer di Layar 3 (3 Basic · 4 Pro xrv+)"} <span class="lock-tag open">${isXrv ? "7 opsi · branding halus" : "3 basic · branding swink"}</span></b><button type="button" class="slot-jump" data-jump="${footerSlideIdx}">Lihat</button></div>
          <div class="row2">
            <select data-bind="s6Footer" aria-label="Template Footer">
              <option value="basic-cta"${st.s6Footer === "basic-cta" ? " selected" : ""}>1. Basic: CTA Daftar Fans (Free)</option>
              <option value="basic-social"${st.s6Footer === "basic-social" ? " selected" : ""}>2. Basic: Baris Sosial (Free)</option>
              <option value="basic-minimal"${st.s6Footer === "basic-minimal" ? " selected" : ""}>3. Basic: Minimalist Sign-off (Free)</option>
              <option value="pro-kit"${st.s6Footer === "pro-kit" ? " selected" : ""}${isXrv ? "" : " disabled"}>4. Pro: Booking &amp; Media Kit (xrv+)</option>
              <option value="pro-qris"${st.s6Footer === "pro-qris" ? " selected" : ""}${isXrv ? "" : " disabled"}>5. Pro: Tip &amp; Request QRIS (xrv+)</option>
              <option value="pro-split"${st.s6Footer === "pro-split" ? " selected" : ""}${isXrv ? "" : " disabled"}>6. Pro: Editorial 2-Kolom (xrv+)</option>
              <option value="pro-spotlight"${st.s6Footer === "pro-spotlight" ? " selected" : ""}${isXrv ? "" : " disabled"}>7. Pro: Spotlight + Newsletter (xrv+)</option>
            </select>
            <input type="text" data-bind="s6Title" value="${esc(st.s6Title)}" maxlength="36" aria-label="Judul Footer">
          </div>
        </div>`;

      const dots = $("slideDots");
      if (dots) {
        dots.innerHTML = Array.from({ length: 10 }, (_, idx) => {
          const n = idx + 1;
          const locked = idx >= meta.max;
          return `<button type="button" class="slide-dot${idx === st.activeSlide ? " on" : ""}${locked ? " locked" : ""}" data-jump="${idx}" title="Layar ${n}${locked ? (n <= 7 ? " (butuh swink.xrv)" : " (butuh swink.xlv)") : ""}">${n}</button>`;
        }).join("");
      }
    };

    const renderStudio = () => {
      const k = $("sk").value;
      const s = $("su").value.toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 24);
      const isXrv = st.plan === "xrv" || st.plan === "xlv";
      const isXlv = st.plan === "xlv";
      const meta = PLAN_META[st.plan];
      const bgPreset = isXrv ? $("sbg").value : "none";
      const fontKey = isXlv ? $("sfont").value : "system";
      const glassKey = isXlv ? $("sglass").value : "soft";
      const radiusVal = isXlv ? $("sradius").value : "13px";

      const bgImgStyle = isXrv && st.bgImg ? `;background-image:url('${st.bgImg}');background-size:cover;background-position:center` : "";
      const fontStyle = `;--tf:${FONTS[fontKey] || FONTS.system};--cr:${radiusVal}`;
      const flowClass = $("slayout").value === "flow" ? "scr-flow" : "scr-snap";
      stScr.className = `scr ${flowClass} gl-${glassKey}` + (bgPreset !== "none" && !st.bgImg ? ` bg-${bgPreset}` : "");
      stScr.setAttribute("style", th[k] + (st.accent ? `;--ta:${st.accent}` : "") + fontStyle + bgImgStyle);

      const hasCoverImg = isXrv && Boolean(st.c);
      const coverBg = hasCoverImg
        ? `background-image:url('${st.c}');background-position:${st.cPos.x}% ${st.cPos.y}%;background-size:${Math.round(st.cZoom * 100)}%`
        : "background:linear-gradient(125deg,var(--ta),#6d28d9 60%,#0ea5e9)";
      const coverHtml = `<div class="cover-modern${hasCoverImg ? " drag-img" : ""}"${hasCoverImg ? ' data-pan="cover" title="Seret untuk atur posisi sampul"' : ""} style="${coverBg}"></div>`;
      const avatarHtml = st.a
        ? `<div class="av drag-img" data-pan="avatar" title="Seret untuk atur posisi foto profil"><img src="${st.a}" alt="Foto profil" style="object-position:${st.aPos.x}% ${st.aPos.y}%;transform:scale(${st.aZoom})"></div>`
        : `<div class="av">${EM[k]}</div>`;
      const cropBar = $("cropBar");
      if (cropBar) cropBar.hidden = !(st.a || hasCoverImg);
      const todayStr = new Date().toISOString().slice(0, 10);
      const socialHtml = SOCIAL_DEFS.filter((sd) => (st.socials[sd.key] || "").trim())
        .map((sd) => `<a class="soc-btn" href="#studio" data-noop title="${sd.label}">${sd.label}</a>`)
        .join("");
      const linksHtml = st.s1Links
        .map((lk, i) => {
          const outOfWindow = (lk.from && todayStr < lk.from) || (lk.until && todayStr > lk.until);
          const schedTag = lk.from || lk.until ? ` · ${outOfWindow ? "terjadwal" : "aktif"}` : "";
          return `<a class="pb${i > 1 ? " o" : ""}" style="${outOfWindow ? "opacity:0.48" : ""}" href="#studio" data-noop>${esc(lk.label)}${schedTag ? `<small style="opacity:0.78;font-weight:500">${schedTag}</small>` : ""}</a>`;
        })
        .join("");

      const s3DockedFooter = !isXrv ? `<div class="s3-foot-dock">${renderFooterContent(s, false, true)}</div>` : `<div class="hint" style="margin-top:6px;text-align:center">geser ke bawah ↓</div>`;
      const s3TilesToRender = isXrv ? st.s3Tiles : st.s3Tiles.slice(0, 2);

      const slides = [
        `<section class="slide slide-1" data-slide="0">${coverHtml}${avatarHtml}<h3>${esc($("sn").value || "Nama kamu")}</h3><div class="handle-pill">@${esc(s || "namakamu")}</div><p class="s-sub">${esc($("sb").value)}</p>${socialHtml ? `<div class="social-row">${socialHtml}</div>` : ""}<div style="width:100%;margin-top:4px">${linksHtml}</div><div class="hint" style="margin-top:auto">Layar 1/${meta.max} · geser ke bawah ↓</div></section>`,
        `<section class="slide" data-slide="1"><span class="slide-tag">Layar 2 · ${st.s2Layout === "horizontal" ? "Horizontal Full" : "Body Bento"}</span><h3>${esc(st.s2Title)}</h3>${renderSection2(k, isXrv, isXlv)}<div class="hint" style="margin-top:6px;text-align:center">geser ke bawah ↓</div></section>`,
        `<section class="slide" data-slide="2"><span class="slide-tag">Layar 3 · ${k === "dev" ? "Projects" : "Ekspresi Niche"}${isXrv ? "" : " + Footer"}</span><h3>${esc(st.s3Title)}</h3>${renderFlexibleTiles(isXrv ? st.s3Style : "cards", s3TilesToRender, k, isXrv, st.s3Title, isXlv)}${s3DockedFooter}</section>`
      ];

      if (isXrv) {
        for (let i = 0; i < meta.customCount; i++) {
          const c = st.customs[i];
          const slideIdx = 3 + i;
          slides.push(
            `<section class="slide" data-slide="${slideIdx}"><span class="slide-tag">Layar ${slideIdx + 1} · ${XLV_LP_PRESETS.has(c.preset) && isXlv ? "Zero-Coding Landing" : `Custom #${i + 1}`}</span><h3>${esc(c.title)}</h3>${renderFlexibleTiles(c.preset, c.tiles, k, true, c.title, isXlv)}<div class="hint" style="margin-top:6px;text-align:center">geser ke bawah ↓</div></section>`
          );
        }
        slides.push(
          `<section class="slide" data-slide="${meta.max - 1}"><span class="slide-tag">Layar ${meta.max} · Footer Panggung</span><h3>${esc(st.s6Title)}</h3>${renderFooterContent(s, true, false)}</section>`
        );
      }

      const wmHtml =
        st.plan === "free"
          ? `<a class="wm-float" href="/harga" title="Upgrade ke swink.xrv untuk menghapus watermark">✦ <b>swink.my.id</b></a>`
          : "";

      stScr.innerHTML = slides.join("") + wmHtml;

      const bad = s.length < 3 ? "Minimal 3 karakter." : RES.has(s) ? "Nama ini dicadangkan." : "";
      $("addr").innerHTML = bad
        ? `<span style="color:var(--pink)">${bad}</span>`
        : `swink.my.id/${s} · ${s}.swink.my.id${isXrv ? " · domain sendiri (Rencana)" : ""}`;

      syncShareAndSeo(s || "namakamu");
    };

    const makeQrSvg = (text) => {
      const N = 21;
      const g = Array.from({ length: N }, () => Array(N).fill(0));
      const finder = (r0, c0) => {
        for (let r = 0; r < 7; r++)
          for (let c = 0; c < 7; c++)
            g[r0 + r][c0 + c] = r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4) ? 1 : 0;
      };
      finder(0, 0);
      finder(0, N - 7);
      finder(N - 7, 0);
      for (let i = 8; i < N - 8; i++) g[6][i] = g[i][6] = i % 2 === 0 ? 1 : 0;
      let h = 2166136261;
      for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
      for (let r = 0; r < N; r++) {
        for (let c = 0; c < N; c++) {
          const inFinder = (r < 8 && c < 8) || (r < 8 && c >= N - 8) || (r >= N - 8 && c < 8) || r === 6 || c === 6;
          if (!inFinder) {
            h = Math.imul(h ^ (r * 31 + c * 17 + text.charCodeAt((r + c) % Math.max(1, text.length))), 2246822519);
            g[r][c] = (h >>> 31) & 1;
          }
        }
      }
      let rects = "";
      for (let r = 0; r < N; r++)
        for (let c = 0; c < N; c++)
          if (g[r][c]) rects += `<rect x="${c + 2}" y="${r + 2}" width="1" height="1"/>`;
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${N + 4} ${N + 4}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><g fill="#111">${rects}</g></svg>`;
    };

    const syncShareAndSeo = (slug) => {
      const fullUrl = `https://swink.my.id/${slug}`;
      const name = $("sn").value.trim() || "Nama Kamu";
      const desc = (st.seo.desc || $("sb").value.trim() || "Halaman panggung kreator di Swink.").slice(0, 155);
      if ($("ogUrl")) $("ogUrl").textContent = `swink.my.id/${slug}${st.seo.indexable ? "" : " · noindex"}`;
      if ($("ogTitle")) $("ogTitle").textContent = `${name} | Swink`;
      if ($("ogDesc")) $("ogDesc").textContent = desc;
      if ($("seoCount")) $("seoCount").textContent = String((st.seo.desc || "").length);
      if ($("shareUrl")) $("shareUrl").textContent = fullUrl;
      if ($("qrBox")) $("qrBox").innerHTML = makeQrSvg(fullUrl);
    };

    const jumpToSlide = (idx) => {
      const meta = PLAN_META[st.plan];
      if (idx >= meta.max) {
        const needed = idx < 7 ? "swink.xrv (6+1 layar)" : "swink.xlv (9+1 layar)";
        $("secMsg").textContent = `Layar ${idx + 1} terkunci di swink.${st.plan}. Pilih ${needed} di atas untuk membuka layar ini.`;
        return;
      }
      st.activeSlide = idx;
      $("secMsg").textContent = "";
      const target = stScr.querySelector(`[data-slide="${idx}"]`);
      if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
      document.querySelectorAll("#slideDots .slide-dot").forEach((d, i) => d.classList.toggle("on", i === idx));
    };

    const planTabs = $("planTabs");
    if (planTabs) {
      planTabs.addEventListener("click", (e) => {
        const b = e.target.closest("[data-plan]");
        if (!b) return;
        st.plan = b.dataset.plan;
        if (st.activeSlide >= PLAN_META[st.plan].max) st.activeSlide = 0;
        $("secMsg").textContent = "";
        syncPlanLocks();
        renderSecControls();
        renderStudio();
      });
    }

    $("sk").addEventListener("change", () => {
      const k = $("sk").value;
      st.s1Links = makeS1Links(k);
      st.s3Title = (NICHE_S3[k] || NICHE_S3.dj).title;
      st.s3Tiles = makeTilesFromNicheS3(k);
      renderSecControls();
      renderStudio();
    });

    const bindCustomChange = (e) => {
      const s1l = e.target.closest("[data-s1-link]");
      if (s1l) {
        const idx = Number(s1l.dataset.s1Link);
        if (st.s1Links[idx]) st.s1Links[idx].label = s1l.value;
        renderStudio();
        return;
      }
      const s1u = e.target.closest("[data-s1-url]");
      if (s1u) {
        const idx = Number(s1u.dataset.s1Url);
        if (st.s1Links[idx]) st.s1Links[idx].url = s1u.value;
        return;
      }
      const s1f = e.target.closest("[data-s1-from]");
      if (s1f) {
        const idx = Number(s1f.dataset.s1From);
        if (st.s1Links[idx]) st.s1Links[idx].from = s1f.value;
        renderStudio();
        return;
      }
      const s1t = e.target.closest("[data-s1-until]");
      if (s1t) {
        const idx = Number(s1t.dataset.s1Until);
        if (st.s1Links[idx]) st.s1Links[idx].until = s1t.value;
        renderStudio();
        return;
      }
      const soc = e.target.closest("[data-soc]");
      if (soc) {
        st.socials[soc.dataset.soc] = soc.value;
        renderStudio();
        return;
      }
      const ti = e.target.closest("[data-t-img]");
      if (ti && ti.files && ti.files[0]) {
        const bucket = getTileBucket(ti.dataset.scope || "s2");
        const idx = Number(ti.dataset.tImg);
        prepImage(ti.files[0], 900, (d) => {
          if (bucket && bucket[idx]) bucket[idx].img = d;
          renderSecControls();
          renderStudio();
        });
        return;
      }
      const tt = e.target.closest("[data-t-title]");
      if (tt) {
        const bucket = getTileBucket(tt.dataset.scope || "s2");
        const idx = Number(tt.dataset.tTitle);
        if (bucket && bucket[idx]) bucket[idx].title = tt.value;
        renderStudio();
        return;
      }
      const td = e.target.closest("[data-t-desc]");
      if (td) {
        const bucket = getTileBucket(td.dataset.scope || "s2");
        const idx = Number(td.dataset.tDesc);
        if (bucket && bucket[idx]) bucket[idx].desc = td.value;
        renderStudio();
        return;
      }
      const tc = e.target.closest("[data-t-color]");
      if (tc) {
        const bucket = getTileBucket(tc.dataset.scope || "s2");
        const idx = Number(tc.dataset.tColor);
        if (bucket && bucket[idx]) bucket[idx].color = tc.value;
        renderStudio();
        return;
      }
      const tcol = e.target.closest("[data-t-col]");
      if (tcol) {
        const scope = tcol.dataset.scope || "s2";
        const bucket = getTileBucket(scope);
        const idx = Number(tcol.dataset.tCol);
        if (bucket && bucket[idx]) bucket[idx].col = Number(tcol.value);
        if (st.plan !== "free") {
          if (scope === "s2") st.s2Layout = "custom";
          else if (scope === "s3") st.s3Style = "custom";
          else if (scope.startsWith("c") && st.customs[Number(scope.slice(1))]) st.customs[Number(scope.slice(1))].preset = "custom";
        }
        renderSecControls();
        renderStudio();
        return;
      }
      const trow = e.target.closest("[data-t-row]");
      if (trow) {
        const scope = trow.dataset.scope || "s2";
        const bucket = getTileBucket(scope);
        const idx = Number(trow.dataset.tRow);
        if (bucket && bucket[idx]) bucket[idx].row = Number(trow.value);
        if (st.plan !== "free") {
          if (scope === "s2") st.s2Layout = "custom";
          else if (scope === "s3") st.s3Style = "custom";
          else if (scope.startsWith("c") && st.customs[Number(scope.slice(1))]) st.customs[Number(scope.slice(1))].preset = "custom";
        }
        renderSecControls();
        renderStudio();
        return;
      }
      const cp = e.target.closest("[data-c-preset]");
      if (cp) {
        const idx = Number(cp.dataset.cPreset);
        if (st.customs[idx]) st.customs[idx].preset = cp.value;
        renderStudio();
        return;
      }
      const ct = e.target.closest("[data-c-title]");
      if (ct) {
        const idx = Number(ct.dataset.cTitle);
        if (st.customs[idx]) st.customs[idx].title = ct.value;
        renderStudio();
        return;
      }
      const el = e.target.closest("[data-bind]");
      if (!el) return;
      st[el.dataset.bind] = el.value;
      renderStudio();
    };
    $("secList").addEventListener("input", bindCustomChange);
    $("secList").addEventListener("change", bindCustomChange);
    $("secList").addEventListener("click", (e) => {
      const addBtn = e.target.closest("[data-t-add]");
      if (addBtn) {
        const bucket = getTileBucket(addBtn.dataset.scope || "s2");
        if (bucket && bucket.length < 5) {
          bucket.push({ title: `Kotak ${bucket.length + 1}`, desc: "Tulis teks atau **Markdown**.", color: "#ffffff", img: "", col: 3, row: 1 });
          renderSecControls();
          renderStudio();
        }
        return;
      }
      const delBtn = e.target.closest("[data-t-del]");
      if (delBtn) {
        const bucket = getTileBucket(delBtn.dataset.scope || "s2");
        if (bucket && bucket.length > 1) {
          bucket.splice(Number(delBtn.dataset.tDel), 1);
          renderSecControls();
          renderStudio();
        }
        return;
      }
      const j = e.target.closest("[data-jump]");
      if (j) {
        e.preventDefault();
        jumpToSlide(Number(j.dataset.jump));
      }
    });

    // Constrained drag-and-drop tile reordering across EVERY screen for xrv/xlv
    let dragFrom = -1;
    let dragScope = "";
    $("secList").addEventListener("dragstart", (e) => {
      const row = e.target.closest(".tile-row[draggable='true']");
      if (!row) return;
      dragFrom = Number(row.dataset.tileIdx);
      dragScope = row.dataset.scope || "s2";
      row.classList.add("dragging");
      if (e.dataTransfer) e.dataTransfer.effectAllowed = "move";
    });
    $("secList").addEventListener("dragover", (e) => {
      const row = e.target.closest(".tile-row[draggable='true']");
      if (!row || dragFrom < 0 || row.dataset.scope !== dragScope) return;
      e.preventDefault();
      row.classList.add("drag-over");
    });
    $("secList").addEventListener("dragleave", (e) => {
      const row = e.target.closest(".tile-row");
      if (row) row.classList.remove("drag-over");
    });
    $("secList").addEventListener("drop", (e) => {
      const row = e.target.closest(".tile-row[draggable='true']");
      if (!row || dragFrom < 0 || row.dataset.scope !== dragScope) return;
      e.preventDefault();
      const dragTo = Number(row.dataset.tileIdx);
      const bucket = getTileBucket(dragScope);
      if (bucket && dragTo !== dragFrom && bucket[dragFrom] && bucket[dragTo]) {
        const [moved] = bucket.splice(dragFrom, 1);
        bucket.splice(dragTo, 0, moved);
        renderSecControls();
        renderStudio();
      }
      dragFrom = -1;
      dragScope = "";
    });
    $("secList").addEventListener("dragend", () => {
      dragFrom = -1;
      dragScope = "";
      $("secList").querySelectorAll(".dragging,.drag-over").forEach((el) => el.classList.remove("dragging", "drag-over"));
    });

    const applySuggestBtn = $("applySuggestBtn");
    if (applySuggestBtn) {
      applySuggestBtn.addEventListener("click", () => {
        const k = $("sk").value;
        const sug = SMART_SUGGEST[k] || SMART_SUGGEST.dj;
        const isXrv = st.plan === "xrv" || st.plan === "xlv";
        const isXlv = st.plan === "xlv";
        $("slayout").value = sug.flow || "full";
        st.s2Layout = sug.s2;
        st.s3Style = sug.s3;
        if (isXrv) {
          $("sbg").value = sug.bg;
          st.s6Footer = sug.footerPaid;
        }
        if (isXlv) {
          $("sglass").value = sug.glass;
          $("sradius").value = sug.radius;
        }
        renderSecControls();
        renderStudio();
        $("secMsg").textContent = `Saran layout ${k.toUpperCase()} diterapkan sesuai batas paket swink.${st.plan}.`;
      });
    }
    const slideDots = $("slideDots");
    if (slideDots) {
      slideDots.addEventListener("click", (e) => {
        const j = e.target.closest("[data-jump]");
        if (j) jumpToSlide(Number(j.dataset.jump));
      });
    }

    const swatches = $("swatches");
    if (swatches) {
      swatches.addEventListener("click", (e) => {
        const sw = e.target.closest("[data-accent]");
        if (!sw) return;
        swatches.querySelectorAll(".swatch").forEach((x) => x.classList.toggle("on", x === sw));
        st.accent = sw.dataset.accent || "";
        renderStudio();
      });
    }

    const prepImage = (file, max, cb) => {
      const note = (m) => { $("upn").textContent = m; };
      if (!file) return;
      if (!/^image\//.test(file.type)) { note("Pilih file gambar."); return; }
      if (file.size > 5 * 1048576) { note("Ukuran melebihi 5 MB."); return; }
      const u = URL.createObjectURL(file);
      const im = new Image();
      im.onerror = () => note("Gambar tidak bisa dibaca.");
      im.onload = () => {
        const r = Math.min(1, max / Math.max(im.width, im.height));
        const c = document.createElement("canvas");
        c.width = Math.round(im.width * r);
        c.height = Math.round(im.height * r);
        c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
        URL.revokeObjectURL(u);
        const d = c.toDataURL("image/webp", 0.82);
        cb(d);
        note(`Siap: ${c.width}×${c.height} px, sekitar ${Math.round((d.length * 0.75) / 1024)} KB (WebP). Belum diunggah, ini baru demo.`);
      };
      im.src = u;
    };

    const uploadMediaReal = async (kind, dataUrl) => {
      if (location.protocol !== "https:") return;
      const slug = $("su").value.toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 24) || "stage";
      try {
        const res = await fetch("/api/media/upload", {
          method: "POST",
          credentials: "include",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ slug, kind, dataUrl })
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok && data.ok && data.key) {
          if (kind === "avatar") st.aKey = data.key;
          if (kind === "cover") st.cKey = data.key;
          $("upn").textContent = `Tersimpan permanen di server media: ${data.key} (${Math.round((data.bytes || 0) / 1024)} KB).`;
        }
      } catch {}
    };

    $("fa").addEventListener("change", (e) => prepImage(e.target.files[0], 512, (d) => { st.a = d; st.aPos = { x: 50, y: 50 }; st.aZoom = 1; $("azoom").value = "1"; renderStudio(); uploadMediaReal("avatar", d); }));
    $("fc").addEventListener("change", (e) => prepImage(e.target.files[0], 1200, (d) => { st.c = d; st.cPos = { x: 50, y: 50 }; st.cZoom = 1; $("czoom").value = "1"; renderStudio(); uploadMediaReal("cover", d); }));
    $("fb").addEventListener("change", (e) => prepImage(e.target.files[0], 1200, (d) => { st.bgImg = d; $("sbg").value = "none"; renderStudio(); }));
    $("azoom").addEventListener("input", () => { st.aZoom = Number($("azoom").value); renderStudio(); });
    $("czoom").addEventListener("input", () => { st.cZoom = Number($("czoom").value); renderStudio(); });
    $("cropReset").addEventListener("click", () => {
      st.aPos = { x: 50, y: 50 }; st.aZoom = 1; $("azoom").value = "1";
      st.cPos = { x: 50, y: 50 }; st.cZoom = 1; $("czoom").value = "1";
      renderStudio();
    });

    // Twitter-style pointer drag-to-reposition for Avatar & Cover directly on the phone preview
    let panState = null;
    const clamp = (v) => Math.max(0, Math.min(100, Math.round(v)));
    stScr.addEventListener("pointerdown", (e) => {
      const target = e.target.closest("[data-pan]");
      if (!target) return;
      e.preventDefault();
      const kind = target.dataset.pan;
      const pos = kind === "cover" ? st.cPos : st.aPos;
      panState = { target, kind, startX: e.clientX, startY: e.clientY, origX: pos.x, origY: pos.y };
      target.classList.add("grabbing");
      if (target.setPointerCapture) target.setPointerCapture(e.pointerId);
    });
    stScr.addEventListener("pointermove", (e) => {
      if (!panState) return;
      const dx = (e.clientX - panState.startX) * 0.45;
      const dy = (e.clientY - panState.startY) * 0.45;
      const nx = clamp(panState.origX - dx);
      const ny = clamp(panState.origY - dy);
      if (panState.kind === "cover") {
        st.cPos = { x: nx, y: ny };
        panState.target.style.backgroundPosition = `${nx}% ${ny}%`;
      } else {
        st.aPos = { x: nx, y: ny };
        const img = panState.target.querySelector("img");
        if (img) img.style.objectPosition = `${nx}% ${ny}%`;
      }
    });
    const endPan = () => {
      if (!panState) return;
      panState.target.classList.remove("grabbing");
      panState = null;
    };
    stScr.addEventListener("pointerup", endPan);
    stScr.addEventListener("pointercancel", endPan);
    ["sn", "sb", "su", "slayout", "sbg", "sfont", "sglass", "sradius"].forEach((id) => $(id).addEventListener("input", renderStudio));

    syncPlanLocks();
    renderSecControls();
    renderStudio();

    // Studio Cancel, Clear Media, and Full Reset actions
    const resetStudioToNiche = (msg) => {
      const k = $("sk").value;
      $("sn").value = "Nama Kamu";
      $("su").value = "namakamu";
      $("sb").value = "Tulis satu kalimat tentangmu";
      st.a = ""; st.c = ""; st.bgImg = "";
      st.aPos = { x: 50, y: 50 }; st.aZoom = 1;
      st.cPos = { x: 50, y: 50 }; st.cZoom = 1;
      st.s1Links = makeS1Links(k);
      st.s3Title = (NICHE_S3[k] || NICHE_S3.dj).title;
      st.s3Tiles = makeTilesFromNicheS3(k);
      st.seo = { indexable: true, desc: "" };
      if ($("seoIndex")) $("seoIndex").checked = true;
      if ($("seoDesc")) $("seoDesc").value = "";
      renderSecControls();
      renderStudio();
      $("secMsg").textContent = msg;
    };
    if ($("studioCancelBtn")) {
      $("studioCancelBtn").addEventListener("click", () => resetStudioToNiche("Perubahan dibatalkan, kembali ke draf awal niche."));
    }
    if ($("clearMediaBtn")) {
      $("clearMediaBtn").addEventListener("click", () => {
        st.a = ""; st.c = ""; st.bgImg = "";
        st.aPos = { x: 50, y: 50 }; st.aZoom = 1;
        st.cPos = { x: 50, y: 50 }; st.cZoom = 1;
        renderStudio();
        $("upn").textContent = "Foto profil, sampul, dan background gambar dihapus.";
      });
    }
    if ($("studioResetBtn")) {
      $("studioResetBtn").addEventListener("click", () => {
        $("sk").value = "dj";
        $("slayout").value = "full";
        $("sbg").value = "none";
        resetStudioToNiche("Studio direset penuh ke pengaturan bawaan.");
      });
    }

    // SEO, Share/QR, Linktree Importer, and page.schema.json v1 Export/Import
    if ($("seoIndex")) {
      $("seoIndex").addEventListener("change", () => {
        st.seo.indexable = $("seoIndex").checked;
        renderStudio();
      });
    }
    if ($("seoDesc")) {
      $("seoDesc").addEventListener("input", () => {
        st.seo.desc = $("seoDesc").value;
        renderStudio();
      });
    }
    if ($("copyUrlBtn")) {
      $("copyUrlBtn").addEventListener("click", () => {
        const url = $("shareUrl").textContent;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(url).then(() => { $("shareNote").textContent = `Tersalin: ${url}`; });
        } else {
          $("shareNote").textContent = `Salin manual: ${url}`;
        }
      });
    }
    if ($("dlQrBtn")) {
      $("dlQrBtn").addEventListener("click", () => {
        const slug = $("su").value.toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 24) || "namakamu";
        const svg = makeQrSvg(`https://swink.my.id/${slug}`);
        const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = `swink-${slug}-qr.svg`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
        $("shareNote").textContent = `QR SVG diunduh: swink-${slug}-qr.svg`;
      });
    }
    if ($("ltImportBtn")) {
      $("ltImportBtn").addEventListener("click", () => {
        const raw = ($("ltInput").value || "").trim();
        if (!raw) { $("ltNote").textContent = "Tempel minimal satu baris tautan dulu."; return; }
        const lines = raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
        const imported = [];
        for (const line of lines) {
          if (/^https?:\/\/linktr\.ee\/([a-z0-9._-]+)/i.test(line)) {
            const handle = line.match(/linktr\.ee\/([a-z0-9._-]+)/i)[1];
            imported.push({ label: `Linktree @${handle}`, url: line, from: "", until: "" });
            continue;
          }
          const parts = line.split("|").map((p) => p.trim());
          if (parts.length >= 2 && /^https?:\/\//i.test(parts[1])) {
            imported.push({ label: parts[0].slice(0, 36), url: parts[1], from: "", until: "" });
          } else if (/^https?:\/\//i.test(line)) {
            const host = line.replace(/^https?:\/\/(www\.)?/i, "").split("/")[0];
            imported.push({ label: host.slice(0, 36), url: line, from: "", until: "" });
          } else {
            imported.push({ label: line.slice(0, 36), url: "https://swink.my.id", from: "", until: "" });
          }
        }
        if (imported.length) {
          st.s1Links = imported.slice(0, 5);
          renderSecControls();
          renderStudio();
          $("ltNote").textContent = `${st.s1Links.length} tautan diimpor ke Layar 1. Tarik otomatis penuh dari URL Linktree aktif saat backend API siap.`;
        }
      });
    }
    const buildPageDocV1 = () => {
      const isXrv = st.plan === "xrv" || st.plan === "xlv";
      const isXlv = st.plan === "xlv";
      const cleanSocials = {};
      Object.entries(st.socials || {}).forEach(([k, v]) => {
        const u = String(v || "").trim();
        if (u.startsWith("https://")) cleanSocials[k] = u;
      });
      const blocks = [
        {
          id: "links-main",
          type: "links",
          items: st.s1Links.map((lk, idx) => {
            const item = {
              label: (lk.label || "Tautan").slice(0, 40),
              url: /^https:\/\//i.test(lk.url || "") ? lk.url : "https://swink.my.id",
              featured: idx < 2
            };
            if (lk.from) item.showFrom = `${lk.from}T00:00:00Z`;
            if (lk.until) item.showUntil = `${lk.until}T23:59:59Z`;
            return item;
          })
        }
      ];
      if (isXrv) {
        const maxCustom = PLAN_META[st.plan].customCount;
        st.customs.slice(0, maxCustom).forEach((c, i) => {
          const allowLp = (XRV_LP_PRESETS.has(c.preset) && isXrv) || (XLV_ONLY_LP_PRESETS.has(c.preset) && isXlv);
          if (allowLp) {
            blocks.push({
              id: `lp-${i + 1}`,
              type: "landing",
              variant: c.preset,
              title: c.title,
              items: c.tiles.map((t) => ({ title: t.title, desc: t.desc }))
            });
          }
        });
      }
      return {
        version: 1,
        niche: $("sk").value,
        profile: {
          name: ($("sn").value.trim() || "Nama Kamu").slice(0, 40),
          bio: $("sb").value.trim().slice(0, 155),
          ...(st.aKey ? { avatarAssetId: st.aKey } : {}),
          ...(st.cKey && isXrv ? { coverAssetId: st.cKey } : {}),
          ...(Object.keys(cleanSocials).length ? { socials: cleanSocials } : {})
        },
        theme: {
          preset: `${$("sk").value}-default`,
          accent: /^#[0-9a-fA-F]{6}$/.test(st.accent || "") ? st.accent : "#ff2fa3"
        },
        seo: {
          indexable: Boolean(st.seo.indexable),
          metaDescription: (st.seo.desc.trim() || $("sb").value.trim()).slice(0, 155)
        },
        blocks
      };
    };

    // Check active session silently & wire zero-touch auto-publish button
    const authStatus = $("authStatus");
    if (authStatus && location.protocol === "https:") {
      fetch("/auth/me", { credentials: "include" })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data && data.authenticated && data.user) {
            authStatus.innerHTML = `Masuk sebagai <b>${esc(data.user.email)}</b> (<code>swink.${esc(data.user.plan || "free")}</code>) · Siap terbitkan otomatis.`;
          }
        })
        .catch(() => {});
    }
    if ($("publishBtn")) {
      $("publishBtn").addEventListener("click", async () => {
        const slug = $("su").value.toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 24);
        if (slug.length < 3 || RES.has(slug)) {
          $("secMsg").textContent = "Pilih alamat panggung valid (3–24 karakter, bukan nama cadangan) dulu.";
          return;
        }
        $("secMsg").textContent = `Menerbitkan swink.my.id/${slug}...`;
        try {
          const res = await fetch(`/api/pages/${slug}/publish`, {
            method: "POST",
            credentials: "include",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ doc: buildPageDocV1() })
          });
          const data = await res.json().catch(() => ({}));
          if (res.status === 401) {
            $("secMsg").innerHTML = `Login Google dulu untuk menerbitkan halaman: <a href="/auth/google" style="color:var(--cyan);font-weight:700">Lanjutkan dengan Google →</a>`;
            return;
          }
          if (!res.ok) {
            $("secMsg").textContent = `Gagal terbit (${res.status}): ${data.error || "backend API belum aktif di Render"}`;
            return;
          }
          $("secMsg").innerHTML = `🎉 Aktif! <a href="https://swink.my.id/${esc(slug)}" target="_blank" rel="noopener" style="color:var(--aq);font-weight:700">https://swink.my.id/${esc(slug)}</a>`;
          const liveBanner = $("liveShareBanner");
          if (liveBanner) {
            const liveUrl = `https://swink.my.id/${slug}`;
            liveBanner.hidden = false;
            $("liveBannerUrl").textContent = `${liveUrl} · https://${slug}.swink.my.id`;
            $("liveOpenBtn").setAttribute("href", liveUrl);
          }
        } catch {
          $("secMsg").textContent = "Server API backend belum terhubung (pastikan service swink-api di Render sudah Live).";
        }
      });
    }

    // One-Tap 5-Layout Quick Setup Wizard (gallery uploads without image URLs + instant publish)
    const ONE_TAP_PRESETS = {
      "neon-stage": { niche: "dj", flow: "full", bg: "aurora", glass: "neon", s2: "bento", s3: "horizontal", accent: "#ff2fa3" },
      "swiss-min": { niche: "dev", flow: "flow", bg: "borealis", glass: "none", s2: "editorial", s3: "horizontal", accent: "#3ddc97" },
      "matte-creator": { niche: "yt", flow: "flow", bg: "sunset", glass: "solid", s2: "gallery", s3: "horizontal", accent: "#ff4b3e" },
      "lookbook-pro": { niche: "sm", flow: "full", bg: "silk", glass: "solid", s2: "bento", s3: "horizontal", accent: "#ff7aa5" },
      "landing-zero": { niche: "gm", flow: "full", bg: "prism", glass: "solid", s2: "lp-hero", s3: "lp-faq", accent: "#2be6ff" }
    };
    const otGrid = $("oneTapGrid");
    if (otGrid) {
      otGrid.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-ot]");
        if (!btn) return;
        const p = ONE_TAP_PRESETS[btn.dataset.ot];
        if (!p) return;
        otGrid.querySelectorAll(".ot-btn").forEach((b) => b.classList.toggle("on", b === btn));
        $("sk").value = p.niche;
        $("slayout").value = p.flow;
        st.accent = p.accent;
        const isXrv = st.plan === "xrv" || st.plan === "xlv";
        const isXlv = st.plan === "xlv";
        if (isXrv) $("sbg").value = p.bg;
        if (isXlv) $("sglass").value = p.glass;
        st.s2Layout = p.s2 === "lp-hero" && !isXrv ? "bento" : p.s2;
        st.s3Style = p.s3 === "lp-faq" && !isXrv ? "horizontal" : p.s3;
        st.s1Links = makeS1Links(p.niche);
        st.s3Title = (NICHE_S3[p.niche] || NICHE_S3.dj).title;
        st.s3Tiles = makeTilesFromNicheS3(p.niche);
        renderSecControls();
        renderStudio();
        $("secMsg").textContent = `Layout One-Tap "${btn.querySelector("b").textContent}" diterapkan.`;
      });
    }
    if ($("otAv")) $("otAv").addEventListener("change", (e) => prepImage(e.target.files[0], 512, (d) => { st.a = d; st.aPos = { x: 50, y: 50 }; st.aZoom = 1; renderStudio(); uploadMediaReal("avatar", d); }));
    if ($("otCov")) $("otCov").addEventListener("change", (e) => prepImage(e.target.files[0], 1200, (d) => { st.c = d; st.cPos = { x: 50, y: 50 }; st.cZoom = 1; renderStudio(); uploadMediaReal("cover", d); }));
    if ($("otBanner")) $("otBanner").addEventListener("change", (e) => prepImage(e.target.files[0], 900, (d) => { if (st.s2Tiles[0]) st.s2Tiles[0].img = d; renderSecControls(); renderStudio(); uploadMediaReal("tile", d); }));
    const syncOtInputs = () => {
      if ($("otIg") && $("otIg").value.trim()) st.socials.ig = $("otIg").value.trim();
      if ($("otTt") && $("otTt").value.trim()) st.socials.tt = $("otTt").value.trim();
      if ($("otYt") && $("otYt").value.trim()) st.socials.yt = $("otYt").value.trim();
      if ($("otCta") && $("otCta").value.trim() && st.s1Links[0]) st.s1Links[0].label = $("otCta").value.trim();
      renderStudio();
    };
    ["otIg", "otTt", "otYt", "otCta"].forEach((id) => { if ($(id)) $(id).addEventListener("input", syncOtInputs); });
    if ($("otPublishBtn")) $("otPublishBtn").addEventListener("click", () => { syncOtInputs(); if ($("publishBtn")) $("publishBtn").click(); });
    if ($("liveCopyBtn")) {
      $("liveCopyBtn").addEventListener("click", () => {
        const href = $("liveOpenBtn")?.getAttribute("href") || "https://swink.my.id";
        if (navigator.clipboard?.writeText) navigator.clipboard.writeText(href).then(() => { $("liveCopyBtn").textContent = "Tersalin!"; setTimeout(() => { $("liveCopyBtn").textContent = "Salin Link"; }, 1400); });
      });
    }

    if ($("refreshStatsBtn")) {
      $("refreshStatsBtn").addEventListener("click", async () => {
        const slug = $("su").value.toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 24);
        if (slug.length < 3) { $("statsNote").textContent = "Isi alamat halaman (min 3 karakter) dulu."; return; }
        $("statsTotal").textContent = "Memuat...";
        try {
          const res = await fetch(`/api/stats/${slug}`);
          const data = await res.json();
          if (!res.ok || !data.ok) {
            $("statsTotal").textContent = "0 klik (belum terbit)";
            return;
          }
          $("statsTotal").textContent = `${data.total7d} klik`;
          $("statsNote").textContent = data.breakdownLocked
            ? "Paket swink.free menampilkan total klik 7 hari. Upgrade ke swink.xrv / swink.xlv untuk rincian per tautan & domain sendiri."
            : `Rincian aktif (${(data.byBlock || []).length} blok tercatat 7 hari terakhir).`;
        } catch {
          $("statsTotal").textContent = "Tidak tersedia lokal";
        }
      });
    }

    if ($("expJsonBtn")) {
      $("expJsonBtn").addEventListener("click", () => {
        const slug = $("su").value.toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 24) || "namakamu";
        const doc = buildPageDocV1();
        const blob = new Blob([JSON.stringify(doc, null, 2)], { type: "application/json;charset=utf-8" });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = `swink-${slug}.json`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
        $("jsonNote").textContent = `Diekspor: swink-${slug}.json (page.schema.json v1).`;
      });
    }
    if ($("impJsonFile")) {
      $("impJsonFile").addEventListener("change", (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          try {
            const parsed = JSON.parse(String(reader.result || ""));
            if (parsed.version !== 1 || !parsed.profile) throw new Error("Format bukan page.schema.json v1");
            if (parsed.niche && NICHE_LINKS[parsed.niche]) $("sk").value = parsed.niche;
            if (parsed.profile.displayName) $("sn").value = parsed.profile.displayName;
            if (typeof parsed.profile.bio === "string") $("sb").value = parsed.profile.bio;
            if (parsed.seo) {
              st.seo.indexable = parsed.seo.indexable !== false;
              st.seo.desc = parsed.seo.description || "";
              if ($("seoIndex")) $("seoIndex").checked = st.seo.indexable;
              if ($("seoDesc")) $("seoDesc").value = st.seo.desc;
            }
            const linksBlock = Array.isArray(parsed.blocks) ? parsed.blocks.find((b) => b.type === "links") : null;
            if (linksBlock && linksBlock.data && Array.isArray(linksBlock.data.items) && linksBlock.data.items.length) {
              st.s1Links = linksBlock.data.items.slice(0, 5).map((it) => ({
                label: String(it.label || "Tautan").slice(0, 36),
                url: String(it.url || "https://swink.my.id"),
                from: typeof it.showFrom === "string" ? it.showFrom.slice(0, 10) : "",
                until: typeof it.showUntil === "string" ? it.showUntil.slice(0, 10) : ""
              }));
            }
            renderSecControls();
            renderStudio();
            $("jsonNote").textContent = `Berhasil memuat ${file.name} ke Studio.`;
          } catch (err) {
            $("jsonNote").textContent = `Gagal muat JSON: ${err.message}`;
          }
        };
        reader.readAsText(file);
      });
    }

    // Interactive AI Pemandu (guided Q&A + explicit user-approved apply)
    const aiGoals = $("aiGoals");
    const aiApplyBtn = $("aiApplyBtn");
    if (aiGoals && aiApplyBtn) {
      const GUIDES = {
        dj: {
          title: "Panduan Panggung DJ / Nightlife",
          bio: "Techno & house · Jadwal gig, mixtape, dan booking acara di bawah.",
          s2Title: "Profil & Energi Panggung",
          steps: [
            "Layar 1: Profil + 3 tombol utama (Tiket malam ini, Mixtape, Booking).",
            "Layar 2 (Bento Permanen): Ringkas genre, kota asal, dan pencapaian gig.",
            "Layar 3: Lineup & Mixtape (lanjut ke Custom Schedule + Footer Booking di swink.xrv+)."
          ]
        },
        dev: {
          title: "Panduan Panggung Developer",
          bio: "Engineer open source · Repo utama, tulisan teknis, dan sponsor.",
          s2Title: "Fokus Engineering",
          steps: [
            "Layar 1: Profil + link GitHub, Blog, dan Sponsor.",
            "Layar 2 (Bento Permanen): Pilih Editorial Split untuk sorot stack & tulisan.",
            "Layar 3: Projects Open Source (lanjut ke Custom Media + Footer Fans di swink.xrv+)."
          ]
        },
        yt: {
          title: "Panduan Panggung YouTube",
          bio: "Video baru tiap minggu · Tonton unggulan, merch resmi, dan kontak sponsor.",
          s2Title: "Mulai dari Sini",
          steps: [
            "Layar 1: Profil + tombol Subscribe, Video Terbaru, dan Merch.",
            "Layar 2 (Bento Permanen): Arahkan penonton baru mengenal isi channel.",
            "Layar 3: Video & Playlist (tambah Produk Merch + Footer Media Kit di swink.xrv+)."
          ]
        },
        sm: {
          title: "Panduan Panggung TikTok / Instagram",
          bio: "Review harian, rekomendasi produk favorit, dan kerja sama brand.",
          s2Title: "Kenapa Ikuti Akun Ini",
          steps: [
            "Layar 1: Profil + tombol TikTok, Kode Promo, dan Media Kit.",
            "Layar 2 (Bento Permanen): Tampilkan angka sorotan & kategori konten.",
            "Layar 3: Galeri & Afiliasi (tambah Custom Booking + Footer Media Kit di swink.xrv+)."
          ]
        },
        gm: {
          title: "Panduan Panggung Gaming / Streamer",
          bio: "Live tiap malam · Cek jadwal stream, dukungan QRIS, dan gabung Discord.",
          s2Title: "Arena & Komunitas",
          steps: [
            "Layar 1: Profil + tombol Live Stream, QRIS, dan Discord.",
            "Layar 2 (Bento Permanen): Highlight game utama dan aturan komunitas.",
            "Layar 3: Jadwal Live & Game (tambah Merch Gear + Footer Fans di swink.xrv+)."
          ]
        }
      };
      let currentGoal = "dj";
      const renderGuide = (goal) => {
        currentGoal = goal;
        const g = GUIDES[goal] || GUIDES.dj;
        $("aiTitle").textContent = g.title;
        $("aiSteps").innerHTML = g.steps.map((s) => `<li>${esc(s)}</li>`).join("");
        aiGoals.querySelectorAll("[data-goal]").forEach((b) => b.classList.toggle("on", b.dataset.goal === goal));
      };
      aiGoals.addEventListener("click", (e) => {
        const b = e.target.closest("[data-goal]");
        if (b) renderGuide(b.dataset.goal);
      });
      aiApplyBtn.addEventListener("click", () => {
        const g = GUIDES[currentGoal];
        if (!g) return;
        $("sk").value = currentGoal;
        $("sb").value = g.bio;
        st.s2Title = g.s2Title;
        st.s3Title = (NICHE_S3[currentGoal] || NICHE_S3.dj).title;
        renderSecControls();
        renderStudio();
        $("secMsg").textContent = `Struktur panduan ${g.title} diterapkan ke pratinjau Studio.`;
      });
      renderGuide("dj");
    }
  }

  // Early access form (/daftar)
  const go = document.getElementById("go");
  const handleInput = document.getElementById("handle");
  const handlePreview = document.getElementById("handlePreview");
  if (handleInput && handlePreview) {
    handleInput.addEventListener("input", () => {
      const clean = handleInput.value.toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 24);
      handlePreview.textContent = clean.length < 3 ? "Minimal 3 karakter (a-z, 0-9, -)" : `swink.my.id/${clean}`;
    });
  }
  const googleBtn = document.getElementById("googleBtn");
  if (googleBtn) {
    googleBtn.addEventListener("click", () => {
      if (location.protocol === "https:") {
        location.href = "/auth/google";
        return;
      }
      const note = document.getElementById("googleNote");
      if (note) {
        note.style.color = "var(--cyan)";
        note.textContent = "Login Google aktif langsung di https://swink.my.id/auth/google setelah backend Render live.";
      }
    });
  }
  if (go) {
    go.addEventListener("click", () => {
      const v = document.getElementById("em").value.trim();
      const o = document.getElementById("ok");
      o.hidden = false;
      if (!v) {
        o.style.color = "var(--pink)";
        o.textContent = "Isi email atau nomor WhatsApp dulu.";
        return;
      }
      o.style.color = "var(--aq)";
      o.textContent = "Tercatat secara lokal. Ini baru demo, belum terhubung ke server.";
    });
  }

  // Abuse report form (/lapor)
  const repSend = document.getElementById("repSend");
  const repSlug = document.getElementById("repSlug");
  if (repSlug) {
    const pre = new URLSearchParams(location.search).get("slug");
    if (pre) repSlug.value = pre.slice(0, 64);
  }
  if (repSend) {
    repSend.addEventListener("click", () => {
      const slugVal = (repSlug ? repSlug.value : "").trim();
      const out = document.getElementById("repOk");
      out.hidden = false;
      if (!slugVal) {
        out.style.color = "var(--pink)";
        out.textContent = "Isi slug atau alamat halaman yang dilaporkan.";
        return;
      }
      out.style.color = "var(--aq)";
      out.textContent = `Laporan untuk "${slugVal}" dicatat lokal (endpoint moderasi server sedang disiapkan).`;
    });
  }

  // Interactive Architecture Fluctuation Flowchart (/panduan#hosting-gratis)
  const fcRoot = document.getElementById("archFlowchart");
  if (fcRoot) {
    const SCENARIOS = {
      viral: {
        latency: "~12 ms · Cache HIT (95%+)",
        title: "Trafik Viral / Normal (Cache HIT · ~12 ms)",
        summary: "Saat link bio mendadak viral (ribuan klik/menit), permintaan dijawab langsung oleh Cache Server Tepi tanpa menyentuh database maupun API backend. Hosting tetap stabil, cepat di HP 4G, dan biaya tetap nol.",
        nodes: ["client", "dns", "edge"],
        edges: ["1", "2"]
      },
      miss: {
        latency: "~45 ms · Cache MISS → Render SSR",
        title: "Kunjungan Pertama / Setelah Update (Cache MISS · ~45 ms)",
        summary: "Server Tepi mengambil dokumen JSON halaman dari Database, merender HTML SSR bersih (< 100 KB), lalu menyimpannya ke Edge Cache (TTL 1 jam). Pengunjung berikutnya langsung mendapat jalur Cache HIT.",
        nodes: ["client", "dns", "edge", "db"],
        edges: ["1", "2", "3"]
      },
      publish: {
        latency: "< 800 ms · Auto-Publish Zero-Touch",
        title: "Kreator Klik Terbitkan di Studio (Write Path · HMAC)",
        summary: "Studio mengirim dokumen JSON ke API Backend untuk cek sesi Google & batas paket (free/xrv/xlv). Backend menandatangani payload (HMAC-SHA256) ke Server Tepi, menyimpan ke Database, dan menghapus cache lama agar halaman langsung live.",
        nodes: ["client", "api", "edge", "db"],
        edges: ["1", "3", "4"]
      },
      cname: {
        latency: "~18 ms · Custom Domain HTTPS",
        title: "Domain Sendiri via CNAME (namamu.com)",
        summary: "Pengunjung mengetik namamu.com → DNS mengarahkan CNAME ke cname.swink.my.id → Server Tepi mencocokkan hostname aktif di tabel custom_domains → merender landing page kreator dengan HTTPS otomatis tanpa sewa server.",
        nodes: ["client", "dns", "edge", "db"],
        edges: ["1", "2", "3"]
      }
    };
    const NODE_INFO = {
      client: "Node 1 (Pengunjung / Kreator): Browser IG/TikTok, HP kelas bawah, atau desktop. Menerima HTML ringan tanpa skrip pelacak iklan.",
      dns: "Node 2 (DNS & SSL Otomatis): Menangani swink.my.id/{slug}, redirect 301 {slug}.swink.my.id, dan verifikasi CNAME domain pribadi dengan HTTPS otomatis.",
      edge: "Node 3 (Server Tepi & Cache): Merender halaman publik dari skema JSON, menyuntik header keamanan (HSTS/CSP), dan menahan lonjakan trafik viral lewat cache tepi.",
      db: "Node 4 (Database & Penyimpanan Media): Menyimpan dokumen halaman JSON, statistik klik agregat 7 hari, daftar fans privat, custom_domains, serta gambar WebP kreator.",
      api: "Node 5 (API Backend & Auth): Menangani Login Google OAuth, sesi HMAC, verifikasi batas paket (free/xrv/xlv), rate limit 30 req/menit, dan Pemandu AI di swink-ai.my.id."
    };

    const applyScenario = (key) => {
      const sc = SCENARIOS[key] || SCENARIOS.viral;
      document.getElementById("flowLatency").textContent = sc.latency;
      document.getElementById("flowTitle").textContent = sc.title;
      document.getElementById("flowSummary").textContent = sc.summary;
      fcRoot.querySelectorAll("[data-flow]").forEach((b) => b.classList.toggle("on", b.dataset.flow === key));
      fcRoot.querySelectorAll("[data-node]").forEach((n) => n.classList.toggle("on", sc.nodes.includes(n.dataset.node)));
      fcRoot.querySelectorAll("[data-edge]").forEach((a) => a.classList.toggle("on", sc.edges.includes(a.dataset.edge)));
    };
    fcRoot.addEventListener("click", (e) => {
      const tab = e.target.closest("[data-flow]");
      if (tab) { applyScenario(tab.dataset.flow); return; }
      const node = e.target.closest("[data-node]");
      if (node) {
        fcRoot.querySelectorAll("[data-node]").forEach((n) => n.classList.toggle("selected", n === node));
        document.getElementById("flowNodeDetail").textContent = NODE_INFO[node.dataset.node] || "";
      }
    });
    applyScenario("viral");
  }

  // Real-time Creator Dashboard (/dashboard)
  const dashRoot = document.getElementById("dashboardRoot");
  if (dashRoot) {
    const loadDashboard = async () => {
      const badge = document.getElementById("dashPlanBadge");
      const userLine = document.getElementById("dashUserLine");
      const loginBtn = document.getElementById("dashLoginBtn");
      const studioBtn = document.getElementById("dashStudioBtn");
      const logoutBtn = document.getElementById("dashLogoutBtn");
      const panels = document.getElementById("dashPanels");
      const billMode = document.getElementById("dashBillingMode");
      const billBadge = document.getElementById("billBadge");
      try {
        const res = await fetch("/api/dashboard", { credentials: "include" });
        if (res.status === 401) {
          badge.textContent = "Belum Login";
          userLine.textContent = "Masuk dengan akun Google untuk mengelola panggung terbit, statistik klik, fans CSV, domain, dan paket secara real-time.";
          loginBtn.hidden = false;
          return;
        }
        const data = await res.json();
        if (!data.ok) throw new Error(data.error || "gagal memuat");
        const plan = data.plan || "free";
        const mode = (data.billing_mode || "sandbox").toUpperCase();
        badge.textContent = `swink.${plan}`;
        billMode.textContent = `Billing: ${mode}`;
        if (billBadge) billBadge.textContent = `Mode ${mode}`;
        userLine.innerHTML = `Masuk sebagai <b>${esc(data.user.email)}</b> · Paket aktif: <code>swink.${esc(plan)}</code>`;
        studioBtn.hidden = false;
        logoutBtn.hidden = false;
        panels.hidden = false;

        const list = document.getElementById("dashPagesList");
        const pages = data.pages || [];
        list.innerHTML = pages.length
          ? pages
              .map(
                (p) => `<div class="metric-row" style="flex-wrap:wrap;gap:10px;padding:12px;border-radius:14px;border:1px solid var(--line)">
                  <div><b><a href="https://swink.my.id/${esc(p.slug)}" target="_blank" rel="noopener" style="color:var(--cyan)">swink.my.id/${esc(p.slug)}</a></b><small style="display:block;color:var(--mut)">Niche: ${esc(p.niche)} · ${Number(p.clicks7d || 0)} klik (7 hari) · ${Number(p.fansCount || 0)} fans</small></div>
                  <div class="act-bar" style="margin:0">
                    <a class="act-btn" href="/api/fans/${esc(p.slug)}/export.csv">⬇ CSV Fans</a>
                    <button type="button" class="act-btn btn-del" data-del-slug="${esc(p.slug)}">Hapus</button>
                  </div>
                </div>`
              )
              .join("")
          : `<p class="note" style="margin:0">Belum ada panggung yang diterbitkan. Buka <a href="/studio" style="color:var(--cyan)">Studio Editor</a> lalu klik <b>Terbitkan ke swink.my.id</b>.</p>`;

        const dList = document.getElementById("dashDomainsList");
        const doms = data.domains || [];
        dList.innerHTML = doms
          .map((d) => `<div class="metric-row"><b>${esc(d.hostname)} → /${esc(d.slug)}</b><span class="st${d.status === "active" ? " ok" : ""}">${esc(d.status)}</span></div>`)
          .join("");
      } catch (err) {
        badge.textContent = "Offline / Lokal";
        userLine.textContent = "Dashboard real-time terhubung di https://swink.my.id/dashboard setelah Login Google.";
        loginBtn.hidden = false;
      }
    };
    loadDashboard();

    document.getElementById("dashLogoutBtn")?.addEventListener("click", async () => {
      await fetch("/auth/logout", { method: "POST", credentials: "include" });
      location.reload();
    });

    document.getElementById("dashPagesList")?.addEventListener("click", async (e) => {
      const btn = e.target.closest("[data-del-slug]");
      if (!btn) return;
      const slug = btn.dataset.delSlug;
      const res = await fetch(`/api/pages/${encodeURIComponent(slug)}`, { method: "DELETE", credentials: "include" });
      if (res.ok) loadDashboard();
    });

    document.getElementById("verifyDomBtn")?.addEventListener("click", async () => {
      const slug = (document.getElementById("domSlug")?.value || "").trim().toLowerCase();
      const hostname = (document.getElementById("domHost")?.value || "").trim().toLowerCase();
      const out = document.getElementById("domResult");
      out.textContent = "Memeriksa DNS CNAME secara live...";
      const res = await fetch("/api/domains/verify", {
        method: "POST",
        credentials: "include",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ slug, hostname })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        out.textContent = `Gagal (${res.status}): ${data.error || "periksa paket xrv/xlv dan nama domain"}`;
        return;
      }
      out.textContent = data.status === "active"
        ? `✅ Domain ${data.hostname} AKTIF (CNAME terverifikasi)!`
        : `⏳ Status: pending_dns. CNAME terbaca: ${(data.observedCnames || []).join(", ") || "belum ada"}. Arahkan ke ${data.cnameTarget}.`;
      loadDashboard();
    });

    dashRoot.addEventListener("click", async (e) => {
      const up = e.target.closest("[data-upgrade]");
      if (!up) return;
      const plan = up.dataset.upgrade;
      const out = document.getElementById("billResult");
      out.textContent = `Memproses swink.${plan}...`;
      const res = await fetch("/api/billing/checkout", {
        method: "POST",
        credentials: "include",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ plan })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.checkout_url) {
        location.href = data.checkout_url;
        return;
      }
      if (res.ok && data.ok) {
        out.textContent = `✅ Berhasil (${data.mode}): paket aktif kini swink.${data.plan} (ref: ${data.ref || "-"}).`;
        loadDashboard();
      } else {
        out.textContent = `Gagal: ${data.error || res.status}`;
      }
    });
  }

  // Honest Cookie Consent Popup (UU PDP / GDPR-aligned)
  const ckBanner = document.getElementById("cookieBanner");
  const getConsent = () => {
    const m = document.cookie.match(/(?:^|;\s*)swink_consent=(all|essential)(?:;|$)/);
    return m ? m[1] : "";
  };
  const setConsent = (val) => {
    document.cookie = `swink_consent=${val}; path=/; max-age=31536000; SameSite=Lax`;
    if (val === "essential") {
      document.cookie = "swink_seen_story=; path=/; max-age=0; SameSite=Lax";
    }
    if (ckBanner) ckBanner.hidden = true;
  };
  if (ckBanner && !getConsent()) {
    ckBanner.hidden = false;
  }
  const ckAcceptBtn = document.getElementById("ckAcceptBtn");
  const ckRejectBtn = document.getElementById("ckRejectBtn");
  const ckSettingsBtn = document.getElementById("cookieSettingsBtn");
  if (ckAcceptBtn) ckAcceptBtn.addEventListener("click", () => setConsent("all"));
  if (ckRejectBtn) ckRejectBtn.addEventListener("click", () => setConsent("essential"));
  if (ckSettingsBtn) ckSettingsBtn.addEventListener("click", () => { if (ckBanner) ckBanner.hidden = false; });

  // First-visit-only cookie Scrollytelling + Stop-Motion Motiongraph Engine (multi-device)
  const hasStoryCookie = () => /(?:^|;\s*)swink_seen_story=1(?:;|$)/.test(document.cookie);
  const setStoryCookie = () => {
    if (getConsent() === "essential") return;
    document.cookie = "swink_seen_story=1; path=/; max-age=31536000; SameSite=Lax";
  };
  const storySecs = [...document.querySelectorAll("[data-story-sec]")];
  const smStories = [...document.querySelectorAll(".sm-story")];

  // Interactive stop-motion frame switching (ALWAYS works on 1st and 2nd+ visits)
  const activateSmFrame = (storyEl, idx) => {
    storyEl.querySelectorAll(".sm-frame").forEach((img, i) => img.classList.toggle("on", i === idx));
    storyEl.querySelectorAll("[data-sm-idx]").forEach((b, i) => b.classList.toggle("on", i === idx));
    storyEl.querySelectorAll("[data-sm-step]").forEach((s, i) => s.classList.toggle("on", i === idx));
  };
  smStories.forEach((storyEl) => {
    storyEl.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-sm-idx]");
      if (btn) { activateSmFrame(storyEl, Number(btn.dataset.smIdx)); return; }
      const step = e.target.closest("[data-sm-step]");
      if (step) activateSmFrame(storyEl, Number(step.dataset.smStep));
    });
  });

  if (storySecs.length) {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches || root.classList.contains("lite");
    if (hasStoryCookie() || reduced) {
      root.classList.add("story-seen");
    } else {
      root.classList.add("story-active");
      let seenCount = 0;
      const secIo = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting && !entry.target.classList.contains("story-in")) {
              entry.target.classList.add("story-in");
              seenCount++;
              if (seenCount >= Math.max(2, storySecs.length - 1)) setStoryCookie();
            }
          });
        },
        { threshold: 0.12, rootMargin: "0px 0px -6% 0px" }
      );
      storySecs.forEach((sec) => secIo.observe(sec));
      storySecs[0].classList.add("story-in");

      // Scroll-driven stop-motion frame flip (desktop & mobile) on first visit only
      const stepIo = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            const storyEl = entry.target.closest(".sm-story");
            if (storyEl) activateSmFrame(storyEl, Number(entry.target.dataset.smStep));
          });
        },
        { threshold: 0.55, rootMargin: "-15% 0px -25% 0px" }
      );
      smStories.forEach((stEl) => stEl.querySelectorAll("[data-sm-step]").forEach((s) => stepIo.observe(s)));

      // Mark seen when leaving after scrolling past 30% of the page
      addEventListener("pagehide", () => {
        if (scrollY > Math.max(240, document.documentElement.scrollHeight * 0.25)) setStoryCookie();
      });
    }
  }

  const replayStoryBtn = document.getElementById("replayStoryBtn");
  if (replayStoryBtn) {
    replayStoryBtn.addEventListener("click", () => {
      document.cookie = "swink_seen_story=; path=/; max-age=0; SameSite=Lax";
      if (location.pathname === "/") {
        window.scrollTo({ top: 0, behavior: "instant" });
        location.reload();
      } else {
        location.href = "/";
      }
    });
  }

  // Article reading progress & TOC scrollspy
  const ar = document.getElementById("artikel");
  if (ar) {
    const rp = document.createElement("div");
    rp.id = "rp";
    document.body.appendChild(rp);
    let rq = 0;
    const upRp = () => {
      rq = 0;
      const r = ar.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight)));
      rp.style.opacity = r.top < 0 && r.bottom > 0 ? "1" : "0";
      rp.style.transform = `scaleX(${p})`;
    };
    addEventListener("scroll", () => { if (!rq) rq = requestAnimationFrame(upRp); }, { passive: true });
    const tl = [...document.querySelectorAll(".toc a")];
    const tio = new IntersectionObserver(
      (es) => es.forEach((e) => {
        if (e.isIntersecting) tl.forEach((a) => a.classList.toggle("on", a.getAttribute("href") === "#" + e.target.id));
      }),
      { rootMargin: "-20% 0px -70% 0px" }
    );
    document.querySelectorAll(".prose h3").forEach((h) => tio.observe(h));
  }

  // Payment modal ("Pilih paket" on /harga) and QRIS plan chooser (/bayar)
  const payModal = document.getElementById("payModal");
  const setPayPlan = (plan) => {
    document.querySelectorAll("[data-pay-plan]").forEach((btn) =>
      btn.setAttribute("aria-pressed", String(btn.dataset.payPlan === plan))
    );
    document.querySelectorAll("[data-pay-detail]").forEach((el) => {
      el.hidden = el.dataset.payDetail !== plan;
    });
  };
  const closePayModal = () => {
    if (!payModal || payModal.hidden) return;
    payModal.hidden = true;
    document.body.style.overflow = "";
  };
  const openPayModal = () => {
    if (!payModal) return;
    payModal.hidden = false;
    document.body.style.overflow = "hidden";
    const focusable = payModal.querySelector("[data-pay-goto]") || payModal.querySelector("button");
    if (focusable) focusable.focus();
  };
  document.addEventListener("click", (e) => {
    const t = e.target instanceof Element ? e.target : null;
    if (!t) return;
    const openBtn = t.closest("[data-pay-open]");
    if (openBtn) {
      if (payModal) openPayModal();
      else location.href = "/bayar";
      return;
    }
    if (t.closest("[data-pay-close]") || (payModal && t === payModal)) {
      closePayModal();
      return;
    }
    const gotoBtn = t.closest("[data-pay-goto]");
    if (gotoBtn) {
      const plan = gotoBtn.dataset.payGoto || "xrv";
      closePayModal();
      setPayPlan(plan);
      location.href = `/bayar#${encodeURIComponent(plan)}`;
      return;
    }
    const planBtn = t.closest("[data-pay-plan]");
    if (planBtn) setPayPlan(planBtn.dataset.payPlan);
  });
  addEventListener("keydown", (e) => {
    if (e.key === "Escape") closePayModal();
  });
  document.querySelectorAll("[data-payment-form]").forEach((form) => {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const result = form.querySelector("[data-payment-result]");
      const submit = form.querySelector("button[type=submit]");
      if (result) result.textContent = "Mengunggah bukti...";
      if (submit) submit.disabled = true;
      try {
        const file = form.querySelector('input[name="proof"]')?.files?.[0];
        if (!file || file.size > 5 * 1024 * 1024) throw new Error("Bukti wajib JPG, PNG, WEBP, atau PDF maksimal 5 MB.");
        const res = await fetch("/api/payments", { method: "POST", body: new FormData(form) });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Pengiriman gagal.");
        localStorage.setItem("swink_payment", JSON.stringify({ id: data.payment_id, token: data.access_token }));
        if (result) result.innerHTML = `Bukti diterima. Status: menunggu konfirmasi manual.<br>ID transaksi: <code>${esc(data.payment_id)}</code>`;
        form.reset();
      } catch (err) {
        if (result) result.textContent = err instanceof Error ? err.message : "Pengiriman gagal.";
      } finally { if (submit) submit.disabled = false; }
    });
  });
  if (/^\/bayar\/?$/.test(location.pathname)) {
    if (/^#(xrv|xlv)$/.test(location.hash)) setPayPlan(location.hash.slice(1));
    addEventListener("hashchange", () => {
      if (/^#(xrv|xlv)$/.test(location.hash)) setPayPlan(location.hash.slice(1));
    });
  }
})();
