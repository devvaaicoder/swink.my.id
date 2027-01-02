(() => {
  const root = document.documentElement;
  root.classList.add("js");

  const esc = (s) =>
    String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  // Responsive sidebar: desktop remains non-modal; mobile gets a real focus-contained drawer.
  const sbToggle = document.getElementById("sbToggle");
  const sbClose = document.getElementById("sbClose");
  const sbBg = document.getElementById("sbBg");
  const sidebar = document.getElementById("sidebar");
  const desktopQuery = matchMedia("(min-width: 980px)");
  const isDesktop = () => desktopQuery.matches;
  const drawerOpen = () => !isDesktop() && document.body.classList.contains("sb-open");
  const focusable = () => Array.from(sidebar?.querySelectorAll("a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex='-1'])") || []).filter(el=>!el.hidden);
  const drawerState = () => history.state?.swinkDrawer === true;
  const stripDrawerState = () => {
    if(!drawerState())return;
    const state={...(history.state || {})};delete state.swinkDrawer;history.replaceState(state,"");
  };
  let desktopCollapsed=false, historyClosing=false;
  const syncDrawerA11y=()=>{
    const modal=drawerOpen(), visible=isDesktop()?!desktopCollapsed:modal;
    if(sidebar){
      sidebar.inert=!visible;
      sidebar.setAttribute("aria-hidden",String(!visible));
      if(modal){sidebar.setAttribute("role","dialog");sidebar.setAttribute("aria-modal","true");}
      else{sidebar.removeAttribute("role");sidebar.removeAttribute("aria-modal");}
    }
    for(const el of document.querySelectorAll(".top-bar,.content,#cookieBanner"))el.inert=modal;
    sbToggle?.setAttribute("aria-expanded",String(visible));
    sbToggle?.setAttribute("aria-label",visible?"Tutup menu navigasi":"Buka menu navigasi");
  };
  const setDrawer=(open,reason="user")=>{
    if(isDesktop()){
      desktopCollapsed=!open;document.body.classList.toggle("sb-collapsed",!open);
      syncDrawerA11y();
      if(reason==="user")(open?sbClose:sbToggle)?.focus();
      return;
    }
    const previous=drawerOpen();
    if(open===previous)return;
    if(open){
      if(reason==="user"&&!drawerState()){history.pushState({...(history.state||{}),swinkDrawer:true},"");}
      document.body.classList.add("sb-open");
      syncDrawerA11y();sbClose?.focus();
    }else{
      document.body.classList.remove("sb-open");syncDrawerA11y();
      if(reason!=="navigation")sbToggle?.focus();
      if(reason==="user"&&drawerState()){historyClosing=true;history.back();}
      else if(reason==="navigation")stripDrawerState();
    }
  };
  sbToggle?.addEventListener("click",()=>{if(historyClosing)return;setDrawer(isDesktop()?desktopCollapsed:!drawerOpen());});
  sbClose?.addEventListener("click",()=>setDrawer(false));
  sbBg?.addEventListener("click",()=>setDrawer(false));
  sidebar?.addEventListener("click",e=>{
    const link=e.target.closest("a[href]");
    if(link&&!isDesktop()&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey&&e.button===0){
      // Replace only the synthetic drawer entry, not the original page, so Back
      // returns from the destination to the previous page in one press.
      if(drawerState()&&link.target!=="_blank"&&link.origin===location.origin){e.preventDefault();setDrawer(false,"navigation");location.replace(link.href);}
      else setDrawer(false,"navigation");
    }
  });
  addEventListener("keydown",e=>{
    if(e.key==="Escape"&&drawerOpen()){e.preventDefault();setDrawer(false);return;}
    if(e.key==="Tab"&&drawerOpen()){
      const list=focusable(),first=list[0],last=list[list.length-1];
      if(!first)return;
      if(e.shiftKey&&(document.activeElement===first||!sidebar.contains(document.activeElement))){e.preventDefault();last.focus();}
      else if(!e.shiftKey&&(document.activeElement===last||!sidebar.contains(document.activeElement))){e.preventDefault();first.focus();}
    }
  });
  addEventListener("popstate",()=>{
    historyClosing=false;
    if(!isDesktop())setDrawer(drawerState(),"popstate");
    else stripDrawerState();
  });
  const onResize=()=>{
    if(isDesktop()){
      document.body.classList.remove("sb-open");stripDrawerState();
      document.body.classList.toggle("sb-collapsed",desktopCollapsed);
    }else{
      document.body.classList.remove("sb-collapsed");
      // Crossing a breakpoint does not leave a pseudo-history entry or an invisible active modal.
      document.body.classList.remove("sb-open");stripDrawerState();
      if(sidebar?.contains(document.activeElement))sbToggle?.focus();
    }
    syncDrawerA11y();
  };
  desktopQuery.addEventListener?.("change",onResize);
  if(!desktopQuery.addEventListener)desktopQuery.addListener?.(onResize);
  syncDrawerA11y();
  if(!isDesktop()&&drawerState())setDrawer(true,"popstate");

  // Web Back buttons synced with browser/phone history (defaults to "/" Beranda if no in-app history)
  document.addEventListener("click", (e) => {
    const backBtn = e.target.closest("[data-web-back]");
    if (backBtn) {
      e.preventDefault();
      if(drawerOpen()){setDrawer(false);return;}
      let sameOriginRef=false;try{sameOriginRef=!!document.referrer&&new URL(document.referrer).origin===location.origin;}catch{}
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

  const uiIcon=(path)=>`<svg class="ico" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="${path}" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const uiIcons={check:"M5 12l4 4 10-10",upload:"M12 16V4m-5 5 5-5 5 5M4 15v5h16v-5",download:"M12 4v12m-5-5 5 5 5-5M4 16v4h16v-4",image:"M3 4h18v16H3Zm3 13 5-5 4 4 3-2M15 8h.01",chevron:"m9 6 6 6-6 6",grip:"M8 5h.01M16 5h.01M8 12h.01M16 12h.01M8 19h.01M16 19h.01",lock:"M7 11V8a5 5 0 0 1 10 0v3M5 11h14v10H5Zm7 4v2",bolt:"M13 3 5 14h6l-1 7 9-12h-7Z",phone:"M7 3h10v18H7Zm3 15h4",play:"m9 5 12 7-12 7Z"};
  // Theme toggle (dark default -> light)
  const themeBtn = document.getElementById("themeBtn");
  const applyTheme = (mode) => {
    if (mode === "light") root.setAttribute("data-theme", "light");
    else root.removeAttribute("data-theme");
    if (themeBtn) {
      themeBtn.querySelector("span").textContent = "Tema: " + (mode === "light" ? "Terang" : "Gelap (Stage)");themeBtn.setAttribute("aria-pressed",String(mode==="light"));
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
    if (lt) {lt.querySelector("span").textContent = "Mode hemat: " + (v ? "Aktif" : "Mati");lt.setAttribute("aria-pressed",String(Boolean(v)));}
  };
  setLite(savedLite === null ? lowEnd : savedLite === "1");
  if (lt) {
    lt.addEventListener("click", () => {
      const next = !root.classList.contains("lite");
      localStorage.setItem("swink_lite", next ? "1" : "0");
      setLite(next);
    });
  }

  // Marketing design decks share the original niche stages; exact publish preview remains separate.
  const edHost = document.getElementById("edExhibitHost");
  const stageHost = document.getElementById("liveStageHost");
  const edButtons = [...document.querySelectorAll("[data-ed-niche]")];
  const stageTabs = [...document.querySelectorAll("[data-stage-tab]")];
  const status = document.getElementById("edPreviewStatus");
  const screenWidths={monitor:1024,tablet:768,phone:390};
  const deviceLabels={monitor:"Monitor PC",tablet:"Tablet",phone:"iPhone"};
  function sizeStage(w){
    const width=screenWidths[w.dataset.stageWindow];
    if(width&&w.clientWidth>0)w.style.setProperty("--stage-scale",Math.min(1,w.clientWidth/width));
  }
  const stageResize=typeof ResizeObserver==="function"?new ResizeObserver(entries=>entries.forEach(e=>sizeStage(e.target))):null;
  function setDevice(figure,kind){
    if(!screenWidths[kind])return;
    figure.dataset.device=kind;
    if(figure.classList.contains("spotlight-exhibit")){
      figure.querySelectorAll("[data-device-frame]").forEach(frame=>{
        const active=frame.dataset.deviceFrame===kind;
        frame.toggleAttribute("data-focused",active);
        frame.querySelector("[data-stage-window]").inert=!active;
        frame.querySelector(".device-hit").hidden=active;
      });
    }else{
      const frame=figure.querySelector("[data-device-frame]"),w=figure.querySelector("[data-stage-window]");
      frame.className="ed-device ed-"+kind;frame.dataset.deviceFrame=kind;
      w.dataset.stageWindow=kind;
      const canvas=w.querySelector(".stage-canvas");
      canvas.classList.remove("stage-monitor","stage-tablet","stage-phone");canvas.classList.add("stage-"+kind);sizeStage(w);
    }
    figure.querySelectorAll("[data-device-choice]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.deviceChoice===kind)));
    figure.querySelector("[data-device-label]").textContent=deviceLabels[kind];
  }
  const previewPath=(key,count)=>"/preview/"+key+(count===7?"":"/"+count);
  // Source is a read-only, curated ten-screen deck. Keep the profile and footer
  // intact and select only distinct middle screens; never repeat or pad content.
  const deckSlides=(source,count)=>{
    const slides=[...source.children].filter(el=>el.classList.contains("slide"));
    return [...slides.slice(0,count-1),slides.at(-1)].filter(Boolean);
  };
  function mountStageDeck(figure){
    const count=Number(figure.dataset.screenCount);
    const source=figure.querySelector("[data-exhibit-deck]").content.firstElementChild;
    figure.querySelectorAll("[data-stage-window]").forEach(w=>{
      const canvas=source.cloneNode(true);
      canvas.classList.remove("stage-phone","stage-monitor","stage-tablet");canvas.classList.add("stage-"+w.dataset.stageWindow);
      const selected=deckSlides(canvas,count);
      canvas.replaceChildren(...selected);
      selected.forEach((slide,i)=>slide.dataset.slide=String(i));
      canvas.dataset.screenCount=String(count);
      w.replaceChildren(canvas);wirePhone(canvas);sizeStage(w);
    });
    const href=previewPath(figure.dataset.exhibit,count);
    figure.querySelector("figcaption a").href=href;
    if(edHost?.contains(figure)){
      const link=document.getElementById("heroFullPreview");if(link)link.href=href;
      if(status)status.textContent="Pratinjau "+count+" layar pada "+deviceLabels[figure.dataset.device]+".";
    }
    if(stageHost?.contains(figure)){
      const link=document.getElementById("liveStagePub");if(link)link.href=href;
    }
    tickPreviewClocks();
  }
  function setScreenCount(figure,count){
    if(![3,7,10].includes(count)||count===Number(figure.dataset.screenCount))return;
    figure.dataset.screenCount=String(count);
    figure.querySelectorAll("[data-screen-choice]").forEach(b=>b.setAttribute("aria-pressed",String(Number(b.dataset.screenChoice)===count)));
    mountStageDeck(figure);
  }
  function wireStage(container){
    if(!container)return;
    container.querySelectorAll("[data-stage-window]").forEach(w=>{sizeStage(w);stageResize?.observe(w);});
    container.querySelectorAll(".single-exhibit,.spotlight-exhibit").forEach(figure=>{
      figure.addEventListener("click",e=>{
        const screen=e.target.closest("[data-screen-choice]");if(screen){setScreenCount(figure,Number(screen.dataset.screenChoice));return;}
        const b=e.target.closest("[data-device-choice]");if(!b)return;
        setDevice(figure,b.dataset.deviceChoice);
        if(b.classList.contains("device-hit"))figure.querySelector('.device-choices [data-device-choice="'+b.dataset.deviceChoice+'"]').focus({preventScroll:true});
      });
    });
    container.querySelectorAll(".scr[data-niche]").forEach(wirePhone);
  }
  function selectExhibit(key,hero){
    const template=document.getElementById("ed-template-"+key);
    const host=hero?edHost:stageHost;
    if(!template||!host)return;
    const info=JSON.parse(template.dataset.stageMeta);
    const figure=host.querySelector(".single-exhibit,.spotlight-exhibit");
    if(figure.dataset.exhibit===key)return;
    figure.dataset.exhibit=key;
    figure.style.setProperty("--ex-accent",info.c1);figure.style.setProperty("--ex-secondary",info.c2);
    figure.querySelector("[data-exhibit-deck]").content.replaceChildren(template.content.firstElementChild.cloneNode(true));
    mountStageDeck(figure);
    figure.querySelectorAll(".ed-screen-nav span").forEach(el=>el.textContent="swink.my.id / "+info.creator);
    const caption=figure.querySelector("figcaption");caption.firstElementChild.replaceChildren(Object.assign(document.createElement("b"),{textContent:info.creator}),document.createTextNode(" · "+info.name+" · "),Object.assign(document.createElement("span"),{textContent:deviceLabels[figure.dataset.device]}),document.createTextNode(" · Demo desain"));caption.firstElementChild.querySelector("span").setAttribute("data-device-label","");
    caption.querySelector("a").href=previewPath(key,Number(figure.dataset.screenCount));
    (hero?edButtons:stageTabs).forEach(b=>{const active=(b.dataset.edNiche||b.dataset.stageTab)===key;b.classList.toggle("on",active);b.setAttribute(hero?"aria-pressed":"aria-selected",String(active));});
    if(hero){
      if(status)status.textContent="Pratinjau "+info.name+" ditampilkan pada "+deviceLabels[figure.dataset.device]+".";
      const heroLink=document.getElementById("heroFullPreview");if(heroLink)heroLink.href=previewPath(key,Number(figure.dataset.screenCount));
    }else{
      document.getElementById("liveStageRole").textContent=info.stageRole;
      document.getElementById("liveStageTitle").textContent=info.name;
      document.getElementById("liveStageDesc").textContent=info.description;
      document.getElementById("liveStageCtx").textContent=info.contextNote;
      document.getElementById("liveStageList").innerHTML=info.highlights.map(h=>`<li>${esc(h)}</li>`).join("");
      document.getElementById("liveStageTpl").href="/template/"+info.slug;
      document.getElementById("liveStagePub").href=previewPath(key,Number(figure.dataset.screenCount));
      document.getElementById("liveStageStudio").href="/studio?plan=xrv&niche="+key;
    }
  }
  for(const buttons of [edButtons,stageTabs]){
    const hero=buttons===edButtons;
    buttons.forEach((button,index)=>{
      const key=b=>b.dataset.edNiche||b.dataset.stageTab;
      button.addEventListener("click",()=>selectExhibit(key(button),hero));
      button.addEventListener("keydown",event=>{
        if(!["ArrowRight","ArrowLeft","Home","End"].includes(event.key))return;
        event.preventDefault();
        const next=event.key==="Home"?0:event.key==="End"?buttons.length-1:(index+(event.key==="ArrowRight"?1:-1)+buttons.length)%buttons.length;
        buttons[next].focus();selectExhibit(key(buttons[next]),hero);
      });
    });
  }
  if(!stageResize)window.addEventListener("resize",()=>document.querySelectorAll("[data-stage-window]").forEach(sizeStage),{passive:true});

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

  const wiredStages=new WeakSet();
  function wirePhone(el) {
    if(wiredStages.has(el))return;wiredStages.add(el);
    const niche = el.dataset.niche;
    const panels=el.querySelectorAll(".pan");
    if(panels.length&&typeof IntersectionObserver==="function"){
      const io = new IntersectionObserver(
        (entries) => entries.forEach((e) => e.target.classList.toggle("in", e.isIntersecting)),
        { root: el, threshold: niche === "dj" ? 0.4 : 0.25 }
      );
      panels.forEach(p=>io.observe(p));
    } else panels.forEach(p=>p.classList.add("in"));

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


    el.addEventListener("click", (e) => {
      if(e.target.closest("[data-preview-mixtape]")){
        const slide=el.querySelector(".dj-visual")?.closest(".slide");
        if(slide)el.scrollTo({top:slide.getBoundingClientRect().top-el.getBoundingClientRect().top+el.scrollTop,behavior:"smooth"});
        return;
      }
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
        b.textContent = on ? "Pengingat aktif (demo)" : b.dataset.o;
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

  // One shared clock for every connected preview; detached templates cannot leak intervals.
  function tickPreviewClocks(){
    const now=new Date(), parts=new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Jakarta",hour:"2-digit",minute:"2-digit",second:"2-digit",hourCycle:"h23"}).formatToParts(now);
    const get=t=>Number(parts.find(p=>p.type===t)?.value||0);
    const seconds=(20*3600-get("hour")*3600-get("minute")*60-get("second")+86400)%86400;
    const pad=v=>String(v).padStart(2,"0");
    const value=`${pad(Math.floor(seconds/3600))}:${pad(Math.floor(seconds%3600/60))}:${pad(seconds%60)}`;
    document.querySelectorAll("[data-cd2]").forEach(el=>{el.textContent=value;});
    document.querySelectorAll("[data-st-countdown]").forEach(el=>{const sec=Math.max(0,Math.ceil((Date.parse(el.dataset.stCountdown)-Date.now())/1000));if(Number.isFinite(sec))el.textContent=sec? (Math.floor(sec/86400)?Math.floor(sec/86400)+" hari ":"")+[Math.floor(sec/3600)%24,Math.floor(sec/60)%60,sec%60].map(pad).join(":"):"Waktu acara tiba";});
  }
  wireStage(document);
  if(edHost||document.querySelector("[data-classic-preview]")||document.getElementById("studioDemo")){
    tickPreviewClocks();setInterval(tickPreviewClocks,1000);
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
      gm: "--tb:linear-gradient(180deg,#14072e 0%,#3a0f66 45%,#a3195b 100%);--ti:#fff7fb;--ta:#2be6ff;--tai:#08131f;--tr:10px",
      apartment: "--tb:linear-gradient(180deg,#102e34,#0a1920);--ti:#f8fafc;--ta:#f3b63f;--tai:#102e34;--tr:13px"
    };
    const ICON_PATHS = {
      dj: '<path d="M4 14v-3a8 8 0 0 1 16 0v3"/><rect x="3" y="12" width="5" height="8" rx="2"/><rect x="16" y="12" width="5" height="8" rx="2"/>',
      dev: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="m9 9-3 3 3 3m6-6 3 3-3 3m-2-8-2 10"/>',
      yt: '<rect x="3" y="5" width="18" height="14" rx="4"/><path d="m10 8 6 4-6 4Z" fill="currentColor"/>',
      sm: '<path d="m12 3 2.5 6.5 6.5 2.5-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5Z"/>',
      gm: '<rect x="3" y="8" width="18" height="11" rx="4"/><path d="M7 13h4m-2-2v4m7-2h.1m2 2h.1"/>',
      apartment: '<path d="M3 21h18M6 21V5h12v16M9 8h1m4 0h1M9 12h1m4 0h1M9 16h1m4 0h1"/>',
      ig: '<rect x="4" y="4" width="16" height="16" rx="5"/><circle cx="12" cy="12" r="3.5"/><path d="M17 7h.01"/>',
      tt: '<path d="M14 4v11a4 4 0 1 1-4-4m4-7c0 4 2 6 6 6"/>',
      x: '<path d="m5 4 14 16M19 4 5 20"/>',
      sp: '<circle cx="12" cy="12" r="9"/><path d="M7 9c4-1 7-.5 10 1M8 13c3-.6 5-.2 8 1M9 16c2-.3 4 0 6 .7"/>',
      gh: '<path d="M9 20v-3c-3 1-4-2-5-2m16 5v-3c0-2-1-3-2-3 3-.5 4-2 4-5 0-2-1-3-2-4 0-1 0-2-.5-3-2 0-3 1-4 2-2-.5-5-.5-7 0-1-1-2-2-4-2C4 3 4 4 4 5 3 6 2 7 2 9c0 3 1 4.5 4 5-1 0-2 1-2 3"/>',
      wa: '<path d="M4 20l1.5-4A8 8 0 1 1 9 20Z"/><path d="m9 8 2 3-1 1 3 3 1-1 3 2c-1 3-6 0-8-2s-3-5 0-6"/>',
      line: '<path d="M20 12c0 5-5 8-10 8l1-3C6 17 3 14 3 10a8.5 7 0 0 1 17 0Z"/><path d="M7 11h3m2 0h5"/>',
      threads: '<path d="M18 7C16 3 7 3 5 9c-2 8 7 13 12 8 4-4-1-9-6-6-4 3 3 6 5 1 1-3-2-5-4-5"/>',
      wechat: '<path d="M15 11c0-4-4-7-8-5s-4 7 0 9l-1 2 4-1"/><path d="M21 16c0-4-5-6-8-3s0 6 4 6l3 1-.5-2Z"/><path d="M7 9h.1m3 0h.1m6 6h.1m3 0h.1"/>'
    };
    const studioIcon = (key) => `<svg class="ico studio-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON_PATHS[key] || ICON_PATHS.sm}</svg>`;
    const EM = Object.fromEntries(["dj","dev","yt","sm","gm","apartment"].map(k => [k, studioIcon(k)]));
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
      gm: ["Tonton Live Stream", "Dukung kreator", "Gabung Discord"],
      apartment: ["Lihat Katalog Unit", "Cek Ketersediaan", "Booking & Kontak"]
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
      },
      apartment: { title: "Pilihan Unit & Fasilitas", items: [
        { b: "Studio Modern", s: "Akses mudah · lengkap dengan dapur" },
        { b: "Unit Keluarga", s: "Ruang nyaman · cek ketersediaan" },
        { b: "Booking langsung", s: "Hubungi pengelola untuk jadwal survei" }
      ] }
    };
    const RES = new Set(["admin", "api", "www", "app", "login", "swink", "support", "studio", "daftar", "masuk", "pengaturan", "template", "fitur", "artikel", "harga", "bayar", "preview", "panduan", "dashboard", "media", "privasi", "ketentuan", "lapor", "blog", "sitemap", "robots", "cname", "health", "dev", "contoh"]);
    const PLAN_META = {
      free: { max: 3, customCount: 0, label: "3 layar", hint: "swink.free: 1 halaman publik, 3 layar dasar, watermark Swink. Tanpa unggah media atau AI Builder." },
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
    const urlPlan = qs.get("plan"); // selects only the public marketing demo
    const urlNiche = qs.get("niche");
    const initNiche = urlNiche && NICHE_LINKS[urlNiche] ? urlNiche : "dj";
    if ($("sk")) $("sk").value = initNiche;
    const makeS1Links = (nicheKey) =>
      (NICHE_LINKS[nicheKey] || NICHE_LINKS.dj).map((lbl) => ({ label: lbl, url: "", from: "", until: "" }));

    const SOCIAL_DEFS = [
      { key: "ig", label: "Instagram", placeholder: "instagram.com/kamu" },
      { key: "tt", label: "TikTok", placeholder: "tiktok.com/@kamu" },
      { key: "yt", label: "YouTube", placeholder: "youtube.com/@kamu" },
      { key: "x", label: "X", placeholder: "x.com/kamu" },
      { key: "sp", label: "Spotify", placeholder: "open.spotify.com/..." },
      { key: "gh", label: "GitHub", placeholder: "github.com/kamu" },
      { key: "wa", label: "WhatsApp", placeholder: "628123456789 atau wa.me/..." },
      { key: "line", label: "LINE", placeholder: "@id atau tautan LINE resmi" },
      { key: "threads", label: "Threads", placeholder: "@kamu" },
      { key: "wechat", label: "WeChat", placeholder: "ID atau tautan resmi" }
    ];

    // Matches the trusted provider/path rules in the server validator; all data is rechecked there.
    const httpsUrl = raw => {
      const value=String(raw||"").trim();
      if(value.length>500||!/^https:\/\//i.test(value)||/[\x00-\x20\x7f\\]/.test(value))return null;
      try {const u=new URL(value);return u.protocol==="https:"&&!u.username&&!u.password?u.href:null;}catch{return null;}
    };
    const socialHosts={ig:["instagram.com","www.instagram.com"],tt:["tiktok.com","www.tiktok.com","vm.tiktok.com","vt.tiktok.com"],yt:["youtube.com","www.youtube.com","m.youtube.com","youtu.be"],x:["x.com","www.x.com","twitter.com","www.twitter.com"],sp:["open.spotify.com","spotify.com"],gh:["github.com","www.github.com"],wa:["wa.me","api.whatsapp.com","chat.whatsapp.com"],line:["line.me","lin.ee","liff.line.me"],threads:["threads.net","www.threads.net","threads.com","www.threads.com"],wechat:["weixin.qq.com","u.wechat.com","work.weixin.qq.com"]};
    const socialUrl = (key,raw) => {
      const v=String(raw||"").trim();if(!v||v.length>500)return null;
      const url=httpsUrl(!/^https:\/\//i.test(v)&&v.includes("/")?"https://"+v:v);
      if(url){const u=new URL(url);return socialHosts[key]?.includes(u.hostname)&&!u.port?url:null;}
      const h=v.replace(/^@/,"");
      if(key==="wa") {const phone=v.replace(/\D/g,"");return /^\+?[1-9][0-9 ()-]{6,21}$/.test(v)&&phone.length>=7&&phone.length<=15?"https://wa.me/"+phone:null;}
      if(key==="line") return /^@[A-Za-z0-9_.-]{1,40}$/.test(v)?"https://line.me/R/ti/p/"+encodeURIComponent(v):null;
      if(key==="wechat")return /^[A-Za-z][A-Za-z0-9_-]{5,19}$/.test(v)?v:null;
      if(!/^[A-Za-z0-9_.-]{1,40}$/.test(h))return null;
      const prefixes={ig:"https://www.instagram.com/",tt:"https://www.tiktok.com/@",yt:"https://www.youtube.com/@",x:"https://x.com/",gh:"https://github.com/",threads:"https://www.threads.com/@"};
      return prefixes[key]?prefixes[key]+h:null;
    };
    const videoUrl = raw => {
      const url=httpsUrl(raw);if(!url)return null; const u=new URL(url),h=u.hostname,path=u.pathname.replace(/\/$/,"");if(u.port)return null;
      if(["youtube.com","www.youtube.com","m.youtube.com","youtu.be","www.youtube-nocookie.com"].includes(h)){
        if(h==="www.youtube-nocookie.com"&&!path.startsWith("/embed/"))return null;
        const id=h==="youtu.be"?path.slice(1):path==="/watch"&&u.searchParams.getAll("v").length===1?u.searchParams.get("v"):path.match(/^\/(?:shorts|live|embed)\/([A-Za-z0-9_-]{11})$/)?.[1];
        return id&&/^[A-Za-z0-9_-]{11}$/.test(id)?url:null;
      }
      if(["tiktok.com","www.tiktok.com","m.tiktok.com"].includes(h)) {
        const id=path.match(/^\/@[A-Za-z0-9_.-]{1,40}\/video\/([0-9]{10,24})$/)?.[1]||path.match(/^\/(?:player\/v1|embed\/v2)\/([0-9]{10,24})$/)?.[1];
        if(id)return url;
      }
      return null;
    };
    const finishOptions = target => st.plan==="xlv"&&!target.startsWith("link") ? `<label>Efek kaca section<select data-finish-target="${target}"><option value="">Ikuti tema utama</option>${["none","solid","soft","neon","minimal"].map((v,i)=>`<option value="${v}"${st.finishes[target]===v?" selected":""}>${["Kosong","Solid matte","Glass halus","Glass neon","Garis minimal"][i]}</option>`).join("")}</select></label>`:"";
    const borderControls = (target) => {
      const b=st.borders[target]||{};
      return `<div class="studio-border-row"><label>Warna border<input type="color" data-border="${target}" data-border-key="color" value="${esc(b.color || "#a855f7")}"></label><label>Tebal<input type="number" min="0" max="4" data-border="${target}" data-border-key="width" value="${b.width ?? 1}"></label>${st.plan==="xlv"?`<label>Radius<input type="number" min="0" max="32" data-border="${target}" data-border-key="radius" value="${b.radius ?? 13}"></label>`:""}</div>${finishOptions(target)}`;
    };
    const borderStyle = target => {
      const b=st.borders[target]; if(!b)return "";
      const c=/^#[0-9a-fA-F]{6}$/.test(b.color||"")?b.color:null;
      const w=Number.isInteger(b.width)&&b.width>=0&&b.width<=4?b.width:null;
      const r=st.plan==="xlv"&&Number.isInteger(b.radius)&&b.radius>=0&&b.radius<=32?b.radius:null;
      return [c&&"border-color:"+c,w!==null&&"border-style:solid;border-width:"+w+"px",r!==null&&"border-radius:"+r+"px"].filter(Boolean).join(";");
    };
    const GLASS_FINISHES=["none","solid","soft","neon","minimal"];
    const SECTION_DESIGNS=["bento","editorial","gallery","horizontal","cards","custom","stage-3d","countdown","flowchart","metrics"];
    const effectiveFinish = target => {const value=st.finishes[target]||$("sglass").value;return GLASS_FINISHES.includes(value)?value:"soft";};
    const finishAttr = target => st.plan==="xlv"&&st.glassExplicit ? ` data-finish="${effectiveFinish(target)}"`:"";
    const docStyle = target => {
      const b=st.borders[target]||{}, border={};
      if(/^#[0-9a-fA-F]{6}$/.test(b.color||""))border.color=b.color;
      if(Number.isInteger(b.width)&&b.width>=0&&b.width<=4)border.width=b.width;
      if(st.plan==="xlv"){
        const radius=b.radius??parseInt($("sradius").value,10);
        if(Number.isInteger(radius)&&radius>=0&&radius<=32)border.radius=radius;
      }
      const style={};
      if(Object.keys(border).length)style.border=border;
      if(st.plan==="xlv"){style.glass=!["none","solid"].includes(effectiveFinish(target));if(st.glassExplicit&&!target.startsWith("link-"))style.finish=effectiveFinish(target);}
      return Object.keys(style).length?{style}:{};
    };

    const st = {
      plan: "free", // never derived from preview/query string
      linkLayout: "list",
      template: "", surface: "", layoutExplicit: true, sectionVisualExplicit:true, buttonShape:"", sectionShape:"", djLogo: null, nicheFiles: [], unitPhotos: [], units: [], gigs: [], durations: [],
      videoSlot: 0,
      photoSlot: 1,
      video: "",
      autoplay: true, videoAspect: "",
      gallery: [],
      countdowns: {}, finishes: {}, glassExplicit: true,
      borders: {},
      bgKey: "",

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
      socials: {},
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

    let authorized = false;
    let streamEnabled=false;
    let paidExpiry = Infinity;
    let expiryTimer;
    let wizardStep = 0;
    let uploadPending = 0;
    const canEdit = () => authorized && Date.now()<paidExpiry && ["free","xrv","xlv"].includes(st.plan) && !$("studioEditor").hidden;
    const requireEditor = () => {
      if (canEdit()) return true;
      $("authStatus").textContent = "Masuk dengan akun aktif untuk mengedit.";
      return false;
    };
    const wizardHelpText = ["Pilih niche dan layout awal.", "Isi identitas, foto dan tampilan panggung.", "Atur tombol dan akun sosial.", "Tambahkan konten, video, foto dan border.", "Tinjau tampilan sebelum diterbitkan.", "Terbitkan hanya setelah verifikasi paket oleh server."];
    const showWizardStep = (index) => {
      wizardStep = Math.max(0, Math.min(5, index));
      document.querySelectorAll("[data-wizard-panel]").forEach(el => { el.hidden = Number(el.dataset.wizardPanel) !== wizardStep; });
      document.querySelectorAll("[data-wizard-step]").forEach(el => el.setAttribute("aria-current", Number(el.dataset.wizardStep) === wizardStep ? "step" : "false"));
      $("wizardBack").disabled = wizardStep === 0;
      $("wizardNext").hidden = wizardStep === 5;
      $("publishBtn").hidden = wizardStep !== 5;
      $("wizardHelp").textContent = wizardHelpText[wizardStep];
    };
    const TEMPLATE_COLLECTION = {
      free:[["free-portrait","Portrait","pastel","full","list"],["free-stack","Stack","matte","full","list"],["free-grid","Grid","abstract","full","grid"]],
      xrv:[["xrv-pastel","Pastel","pastel","flow","list"],["xrv-clay","Clay","clay","flow","grid"],["xrv-matte","Matte","matte","flow","list"],["xrv-abstract","Abstract","abstract","full","grid"],["xrv-doodle","Doodle","doodle","full","grid"]],
      xlv:[["xlv-atelier","Atelier","clay","full","grid"],["xlv-mosaic","Mosaic","abstract","full","grid"],["xlv-gallery","Gallery","pastel","full","grid"],["xlv-editorial","Editorial","matte","flow","list"],["xlv-arcade","Arcade","doodle","full","grid"]]
    };
    const NICHE_EDITION = {
      dj:["xrv-niche-dj","Night Signal","abstract","flow","list"],
      dev:["xrv-niche-dev","Terminal Folio","matte","flow","list"],
      yt:["xrv-niche-yt","Cinema Desk","matte","flow","list"],
      sm:["xrv-niche-sm","Social Lookbook","pastel","flow","grid"],
      gm:["xrv-niche-gm","Arena HUD","doodle","flow","grid"],
      apartment:["xrv-niche-apartment","Residence Journal","clay","flow","list"]
    };
    const templatesFor=(plan,k)=>plan==="free"?TEMPLATE_COLLECTION.free:[NICHE_EDITION[k],...TEMPLATE_COLLECTION.xrv,...(plan==="xlv"?TEMPLATE_COLLECTION.xlv:[])].filter(Boolean);
    const demoOptions=(plan,k)=>plan==="free"?TEMPLATE_COLLECTION.free:[["classic-niche","Template klasik","original","full","list"],...templatesFor(plan,k)];
    const editionTheme=k=>th[k]+({dj:";--tb:#100b13;--ti:#fff4f8;--ta:#ff529d;--tai:#24101e",dev:";--tb:#0a1515;--ti:#e2f3e9;--ta:#74e2b0;--tai:#071c13",yt:";--tb:#191218;--ti:#fff2ee;--ta:#ff6459;--tai:#190b0a",sm:";--tb:#f4dccd;--ti:#381c33;--ta:#9d3b65;--tai:#fff",gm:";--tb:#0b1724;--ti:#edfaff;--ta:#44eaff;--tai:#0b1724",apartment:";--tb:#e7dcca;--ti:#293e34;--ta:#385948;--tai:#fff"})[k];
    const frameAspect=(raw,explicit="")=>explicit || (/tiktok\.com|youtube\.com\/shorts\//i.test(raw)?"portrait":"landscape");
    const frameMock=(aspect,label)=>`<div class="studio-video-frame ${aspect}">${studioIcon("yt")}<b>${label}</b><small>${aspect==="portrait"?"9:16":"16:9"} · Frame pratinjau</small></div>`;
    const templateButtons=(rows,active,attribute,k)=>rows.map(([id,label,surface,flow,links])=>`<button type="button" class="ot-btn${id===active?" on":""}" data-${attribute}="${id}" aria-pressed="${id===active}"><span class="template-thumb surface-${surface} template-${id} thumb-${links}"><img src="/assets/niche-${k}.svg" alt="" width="140" height="60"><i></i><i></i><i></i></span><b>${label}</b><small>${surface} · ${flow==="full"?"Layar penuh":"Ringkas"} · ${links==="grid"?"Grid":"List"}</small></button>`).join("");
    let demoPlan=urlPlan==="free"?"free":urlPlan==="xlv"?"xlv":"xrv";
    let demoTemplate=demoOptions(demoPlan,initNiche)[0][0];
    let demoDjVariant="vinyl";
    const djVariants=["vinyl","cassette","deck","waveform","sleeve"];
    $("demoNiche").value = initNiche;
    const renderDemo = () => {
      const k = $("demoNiche").value;
      const n = demoPlan === "xlv" ? 10 : demoPlan === "free" ? 3 : 7;
      const options=demoOptions(demoPlan,k);
      const tpl=options.find(t=>t[0]===demoTemplate)||options[0];demoTemplate=tpl[0];
      $("demoLayouts").innerHTML=templateButtons(options,tpl[0],"demo-template",k);
      const source=$("classic-studio-"+k);
      const classic=tpl[0]==="classic-niche";
      const demoScr=$("demoScr");
      demoScr.className=classic?source.dataset.stageClass+" studio-classic-preview":"scr scr-snap template-"+tpl[0]+(tpl[0].startsWith("xrv-niche-")?"":" surface-"+tpl[2]);
      demoScr.classList.remove("scr-flow");demoScr.classList.add("scr-snap");
      demoScr.setAttribute("style",classic?source.dataset.stageStyle:tpl[0].startsWith("xrv-niche-")?editionTheme(k):th[k]);
      const selected=deckSlides(source.content.cloneNode(true),n);
      demoScr.replaceChildren(...selected);
      const labels=selected.map((slide,i)=>{
        slide.classList.add("demo-slide");
        slide.dataset.demoSlide=String(i);slide.dataset.slide=String(i);
        return slide.querySelector("h3")?.textContent||"Layar "+(i+1);
      });
      const links=selected[0]?.lastElementChild;
      if(!classic&&tpl[4]==="grid")links?.classList.add("studio-links-grid");
      demoScr.dataset.niche=k;demoScr.dataset.screenCount=String(n);
      wirePhone(demoScr);tickPreviewClocks();
      $("demoDots").innerHTML = labels.map((_,i)=>`<button type="button" class="slide-dot${i===0?" on":""}" data-demo-jump="${i}" aria-label="Layar ${i+1}" aria-current="${i===0?"step":"false"}">${i+1}</button>`).join("");
      $("demoTitle").textContent = `Panggung ${demoPlan.toUpperCase()} · ${n} layar`;
      $("demoInfo").textContent = `Contoh niche ${$("demoNiche").selectedOptions[0].textContent.trim()}. Geser atau pilih nomor layar. Hanya-baca.`;
      $("demoFullLink").href = classic?previewPath(k,n):`/demo/${tpl[0]}/${k}${demoPlan==="xlv"&&tpl[0].startsWith("xrv-")?"/xlv":""}`;
      const djVisible=k==="dj"&&demoPlan!=="free";
      $("demoDjVariants").hidden=!djVisible;
      $("demoDjHelp").hidden=!djVisible;
      $("demoDjVariants").innerHTML=djVisible?djVariants.map(v=>`<button type="button" class="btn o" data-demo-dj="${v}" aria-pressed="${v===demoDjVariant}">${esc(({vinyl:"Vinyl",cassette:"Cassette",deck:"DJ Deck",waveform:"Waveform",sleeve:"Sleeve"})[v])}</button>`).join(""):"";
      if(djVisible){
        const visual=demoScr.querySelector(".dj-visual");
        if(visual)visual.className="dj-visual dj-"+demoDjVariant;
      }
      document.querySelectorAll("[data-demo-plan]").forEach(el=>{const active=el.dataset.demoPlan===demoPlan;el.classList.toggle("on",active);el.setAttribute("aria-selected",String(active));});
      demoScr.scrollTo({top:0,behavior:"instant"});
    };
    document.querySelectorAll("[data-demo-plan]").forEach(b=>b.addEventListener("click",()=>{demoPlan=b.dataset.demoPlan;demoTemplate=demoOptions(demoPlan,$("demoNiche").value)[0][0];renderDemo();}));
    $("demoNiche").addEventListener("change",()=>{demoTemplate=demoOptions(demoPlan,$("demoNiche").value)[0][0];renderDemo();});
    $("demoLayouts").addEventListener("click",e=>{const b=e.target.closest("[data-demo-template]");if(b){demoTemplate=b.dataset.demoTemplate;renderDemo();}});
    // Scroll inside the device only. Keep its external numbered navigation in sync with swipes.
    const slideTop=(scroller,slide)=>slide.getBoundingClientRect().top-scroller.getBoundingClientRect().top+scroller.scrollTop;
    const jumpPreview=(scroller,slide)=>{if(slide)scroller.scrollTo({top:slideTop(scroller,slide),behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});};
    const watchSlides=(scroller,selector,update)=>{
      let pending=false;
      scroller.addEventListener("scroll",()=>{
        if(pending)return;pending=true;
        requestAnimationFrame(()=>{
          pending=false;
          const slides=[...scroller.querySelectorAll(selector)];
          const top=scroller.getBoundingClientRect().top+2;
          const active=slides.findLast(slide=>slide.getBoundingClientRect().top<=top)||slides[0];
          if(active)update(active);
        });
      },{passive:true});
    };
    const setDemoDot=i=>$("demoDots").querySelectorAll("button").forEach((b,j)=>{b.classList.toggle("on",i===j);b.setAttribute("aria-current",i===j?"step":"false");});
    $("demoDots").addEventListener("click",e=>{const btn=e.target.closest("[data-demo-jump]");if(btn)jumpPreview($("demoScr"),$("demoScr").querySelector(`[data-demo-slide="${btn.dataset.demoJump}"]`));});
    watchSlides($("demoScr"),"[data-demo-slide]",slide=>setDemoDot(Number(slide.dataset.demoSlide)));
    $("demoDjVariants").addEventListener("click",e=>{
      const b=e.target.closest("[data-demo-dj]");
      if(!b||!djVariants.includes(b.dataset.demoDj)||$("demoNiche").value!=="dj"||demoPlan==="free")return;
      const visual=$("demoScr").querySelector(".dj-visual");
      if(!visual)return;
      demoDjVariant=b.dataset.demoDj;visual.className="dj-visual dj-"+demoDjVariant;
      $("demoDjVariants").querySelectorAll("button").forEach(el=>el.setAttribute("aria-pressed",String(el===b)));
      jumpPreview($("demoScr"),visual.closest(".slide"));
    });
    $("studioDemoBtn").addEventListener("click",()=>{$("studioEditor").hidden=true;$("studioEditor").inert=true;$("studioDemo").hidden=false;$("studioDemoBtn").hidden=true;$("studioEnterBtn").hidden=false;$("authStatus").textContent="Mode demo · tanpa aksi pengeditan.";});
    renderDemo();
    $("studioSteps").addEventListener("click",e=>{const b=e.target.closest("[data-wizard-step]");if(b&&canEdit())showWizardStep(Number(b.dataset.wizardStep));});
    $("wizardNext").addEventListener("click",()=>{if(canEdit())showWizardStep(wizardStep+1);});
    $("wizardBack").addEventListener("click",()=>{if(canEdit())showWizardStep(wizardStep-1);});
    showWizardStep(0);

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
        row2: `<div class="h-scroll"><div class="m-card"><b>${uiIcon(uiIcons.play)} 24 Jam Keliling Bandung</b><small>12:40 · 48 rb tayangan · Vlog</small></div><div class="m-card"><b>${uiIcon(uiIcons.play)} Review Kamera Murah</b><small>09:15 · 31 rb tayangan · Review</small></div></div>`,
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
      const hasImg = isPaid && Boolean(tile.img),cover=hasImg&&tile.imageMode==="cover";
      const style = `color:${esc(tile.color || "#ffffff")}${cover ? `;background-image:url('${tile.img}')` : ""}${extraStyle}`;
      return `<div class="m-card ${extraClass}${cover ? " has-img sample-tile" : ""}" style="${style}">
        ${hasImg&&!cover?`<img class="studio-tile-inline" src="${esc(tile.img)}" alt="" width="320" height="160">`:""}
        ${tagText ? `<span class="slide-tag" style="margin:0">${esc(tagText)}</span>` : ""}
        <div class="m-md"><b style="color:${esc(tile.color || "#ffffff")}">${esc(tile.title)}${httpsUrl(tile.url)?" ↗":""}</b><small style="color:${esc(tile.color || "#ffffff")}">${renderMiniMd(tile.desc)}</small></div>
      </div>`;
    };

    const XRV_LP_PRESETS = new Set(["lp-hero", "lp-faq"]);
    const XLV_ONLY_LP_PRESETS = new Set(["lp-pricing", "lp-testi", "lp-lead"]);
    const XLV_LP_PRESETS = new Set([...XRV_LP_PRESETS, ...XLV_ONLY_LP_PRESETS]);

    const localDateTime = at => {const d=new Date(at);if(!Number.isFinite(d.getTime()))return "";return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16);};
    const countdownControl=(target,layout)=>layout==="countdown"?`<label>Waktu acara (zona waktu perangkat)<input type="datetime-local" data-countdown-target="${target}" value="${esc(localDateTime(st.countdowns[target]))}"></label>`:"";
    const countdownText=at=>{const sec=Math.max(0,Math.ceil((Date.parse(at)-Date.now())/1000));if(!Number.isFinite(sec))return "Pilih waktu acara";if(!sec)return "Waktu acara tiba";const days=Math.floor(sec/86400),pad=n=>String(n).padStart(2,"0");return (days?days+" hari ":"")+[Math.floor(sec/3600)%24,Math.floor(sec/60)%60,sec%60].map(pad).join(":");};
    const renderFlexibleTiles = (layout, tiles, nicheKey, isPaid, fallbackTitle, isXlv = false, scope="s2") => {
      const safeTiles = tiles.length ? tiles : [{ title: fallbackTitle, desc: "Tambahkan kotak di editor.", color: "#ffffff", img: "", col: 6, row: 2 }];
      const c1 = safeTiles[0];
      const c2 = safeTiles[1] || c1;
      const c3 = safeTiles[2] || c2;
      const canUseLp = (XRV_LP_PRESETS.has(layout) && isPaid) || (XLV_ONLY_LP_PRESETS.has(layout) && isXlv);
      if (canUseLp) {
        if (layout === "lp-hero") {
          return `<div class="lp-box">
            <h4 class="lp-h">${esc(c1.title)}</h4>
            <p class="lp-p">${renderMiniMd(c1.desc)}</p>
            <div class="lp-cta-row">
              <a class="pb" href="#studio" data-noop style="margin:0;padding:10px 14px;font-size:13px">${esc(c2.title)}</a>
              <a class="pb o" href="#studio" data-noop style="margin:0;padding:10px 14px;font-size:13px">${esc(c3.title)}</a>
            </div>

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
      if (["stage-3d","countdown","flowchart","metrics"].includes(layout)&&isPaid) {
        const clock=layout==="countdown"?`<div class="stage-countdown"><small>${esc(st.countdowns[scope]?new Date(st.countdowns[scope]).toLocaleString():"Tentukan waktu acara")}</small><strong data-st-countdown="${esc(st.countdowns[scope]||"")}">${esc(countdownText(st.countdowns[scope]))}</strong><span class="pb o">Tambahkan ke kalender (preview)</span></div>`:"";
        return clock+`<div class="studio-shape design-${layout}">${safeTiles.map((t,i)=>renderTile(t,i===0?"m-accent":"",isPaid)).join("")}</div>`;
      }
      if (layout === "custom" && isPaid) {
        return `<div class="bf-custom">
          ${safeTiles
            .map((tile, idx) => {
              const c = Math.max(2, Math.min(6, Number(tile.col) || 3));
              const r = Math.max(1, Math.min(2, Number(tile.row) || 1));
              return renderTile(tile, idx === 0 ? "m-accent" : "", true, "", `;grid-column:span ${c};grid-row:span ${r}`);
            })
            .join("")}
        </div>`;
      }
      if (layout === "horizontal") {
        return `<div class="bf-horiz studio-horizontal">${renderTile(c1,"m-accent",isPaid)}${safeTiles.length>1?`<div class="h-scroll">${safeTiles.slice(1).map(t=>renderTile(t,"",isPaid)).join("")}</div>`:""}</div>`;
      }
      if (layout === "cards") {
        return `<div class="m-gal">${safeTiles.map((t,i)=>renderTile(t,i===0?"m-accent":"",isPaid)).join("")}</div>`;
      }
      const mode=layout==="editorial"?"editorial":layout==="gallery"?"collage":"mosaic";
      const full=mode==="collage"?safeTiles.length===4:safeTiles.length===5;
      return `<div class="bento-full bf-${mode}${full?"":" bf-autofit"}">${safeTiles.map((t,i)=>renderTile(t,`t${i+1}${i===0?" m-accent":""}`,isPaid)).join("")}</div>`;
    };

    const renderSection2 = (nicheKey, isPaid, isXlv) =>
      renderFlexibleTiles(st.s2Layout, st.s2Tiles, nicheKey, isPaid, st.s2Title, isXlv,"s2");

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
            <div class="vid" style="margin:0">${uiIcon(uiIcons.play)}</div>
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

      const branding = isPaid ? "" : `<a class="foot-brand-free" href="/daftar"><span>✦ Dibuat dengan <u>swink.my.id</u></span><span>Lihat demo gratis →</span></a>`;

      return body + branding;
    };

    const syncPlanLocks = () => {
      const isXrv = st.plan === "xrv" || st.plan === "xlv";
      const isXlv = st.plan === "xlv";
      for(const id of ["fa","studioSurface","buttonShape","sectionShape"])$(id).disabled=!isXrv;
      $("faWrap").classList.toggle("locked",!isXrv);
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

      $("slayout").disabled=!isXrv;
      for(const id of ["studioVideo","videoAspect","videoAutoplay","videoSlot","photoSlot","galleryUrl","ltImportBtn"])$(id).disabled=!isXrv;
      if (!isXrv) {
        const choice=TEMPLATE_COLLECTION.free.find(t=>t[0]===st.template)||TEMPLATE_COLLECTION.free[0];
        st.template=choice[0];st.surface=choice[2];st.buttonShape="";st.sectionShape="";st.layoutExplicit=true;$("slayout").value="full";
        $("studioSurface").value=st.surface;$("buttonShape").value="";$("sectionShape").value="";
        const basic=["bento","editorial","gallery","horizontal","cards"];
        if(!basic.includes(st.s2Layout))st.s2Layout="bento";
        if(!basic.includes(st.s3Style))st.s3Style="cards";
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

    };

    const customPresetOpts = (selected, isXrv, isXlv = false, sectionOnly=false) =>
      [
        ["bento", "1. Bento Abstrak Full", false],
        ["editorial", "2. Editorial Magazine Full", false],
        ["gallery", "3. Diagonal Collage Full", false],
        ["horizontal", "4. Horizontal Full (Niche)", false],
        ["cards", "5. Daftar Kartu Penuh", false],
        ["custom", "6. Kanvas Bebas Drag & Rasio (xrv+)", !isXrv],
        ["stage-3d","Teks 3D Statis (xrv+)",!isXrv],["countdown","Countdown Acara + Kalender (xrv+)",!isXrv],["flowchart","Alur / Flowchart (xrv+)",!isXrv],["metrics","Grid Statistik (xrv+)",!isXrv],
        ["lp-hero", "7. Landing Hero + CTA Ganda (xrv+)", !isXrv],
        ["lp-faq", "8. FAQ Akordeon Interaktif (xrv+)", !isXrv],
        ["lp-pricing", "9. Tabel Paket & Harga (xlv)", !isXlv],
        ["lp-testi", "10. Testimoni & Bukti Sosial (xlv)", !isXlv],
        ["lp-lead", "11. Formulir Lead & Booking (xlv)", !isXlv]
      ]
        .filter(([val])=>!sectionOnly||!val.startsWith("lp-"))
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
                <label class="tile-img-btn${isXrv && editable ? "" : " locked"}" title="${isXrv ? "Unggah gambar latar kotak" : "Gambar di dalam kotak butuh swink.xrv+"}">${uiIcon(uiIcons.image)} ${tile.img ? "Ganti" : "Gambar"}${isXrv ? "" : " (xrv+)"}<input type="file" accept="image/*" hidden data-scope="${scope}" data-t-img="${ti}"${isXrv && editable ? "" : " disabled"}></label>
                ${editable && tiles.length > 1 ? `<button type="button" class="act-btn btn-del ico-only" data-scope="${scope}" data-t-del="${ti}" title="Hapus kotak" aria-label="Hapus kotak"><svg class="ico" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 7h14l-1.1 12.2a2 2 0 0 1-2 1.8H8.1a2 2 0 0 1-2-1.8L5 7Z" fill="#f43f5e" fill-opacity=".28" stroke="#fb7185" stroke-width="1.8" stroke-linejoin="round"/><path d="M3.5 7h17M9.2 7V5a1.8 1.8 0 0 1 1.8-1.8h2A1.8 1.8 0 0 1 14.8 5v2M10 11.5v5M14 11.5v5" stroke="#fda4af" stroke-width="1.8" stroke-linecap="round"/></svg></button>` : ""}
              </div>
              <input type="text" data-scope="${scope}" data-t-desc="${ti}" value="${esc(tile.desc)}" maxlength="90"${editable ? "" : " disabled"} placeholder="Markdown: **tebal**, *miring*, \`kode\`" aria-label="Teks Kotak ${ti + 1}">
              ${tile.img||tile.assetId?`<label>Posisi foto<select data-scope="${scope}" data-t-image-mode="${ti}"><option value="cover"${tile.imageMode==="cover"?" selected":""}>Latar kotak</option><option value="inline"${tile.imageMode!=="cover"?" selected":""}>Foto di atas teks</option></select></label>`:""}
              ${scope.startsWith("c")&&XLV_LP_PRESETS.has(st.customs[Number(scope.slice(1))]?.preset)?"":`<input type="url" data-scope="${scope}" data-t-url="${ti}" value="${esc(tile.url||"")}" maxlength="500" placeholder="Tautan kotak (opsional, HTTPS)" aria-label="URL Kotak ${ti+1}"${editable?"":" disabled"}>`}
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

      const customCards = (isXrv ? st.customs : [])
        .map((c, idx) => {
          const slideNo = idx + 4;
          const unlocked = idx < meta.customCount;
          const reqLabel = idx < 3 ? "xrv+" : "xlv";
          return `<details class="slot-card${unlocked ? "" : " locked-slot"}">
            <summary class="slot-top" style="cursor:pointer;list-style:none"><b>${uiIcon(uiIcons.chevron)} Layar ${slideNo} · Custom #${idx + 1} (${c.tiles.length} kotak) <span class="lock-tag${unlocked ? " open" : ""}">${unlocked ? "edit kotak" : reqLabel}</span></b><button type="button" class="slot-jump" data-jump="${slideNo - 1}">${unlocked ? "Lihat" : "Terkunci"}</button></summary>
            <div class="row2" style="margin-top:6px">
              <select data-c-preset="${idx}"${unlocked ? "" : " disabled"} aria-label="Preset Layar ${slideNo}">${customPresetOpts(c.preset, isXrv, isXlv)}</select>
              <input type="text" data-c-title="${idx}" value="${esc(c.title)}" maxlength="36"${unlocked ? "" : " disabled"} aria-label="Judul Layar ${slideNo}">
            </div>
            ${unlocked ? countdownControl("c"+idx,c.preset)+borderControls("c"+idx) : ""}
            ${renderTileEditor(`c${idx}`, c.tiles, isXrv, unlocked)}
          </details>`;
        })
        .join("");

      const footerSlideIdx = isXrv ? meta.max - 1 : 2;
      $("secList").innerHTML = `
        <details class="slot-card">
          <summary class="slot-top" style="cursor:pointer;list-style:none"><b>${uiIcon(uiIcons.chevron)} Layar 1 · Profil, Ikon Sosial &amp; Jadwal Tautan <span class="lock-tag open">permanen</span></b><button type="button" class="slot-jump" data-jump="0">Lihat</button></summary>
          <div class="tile-grid" style="margin-top:6px">
            ${st.s1Links
              .map(
                (lk, li) => `<div class="s1-link-card">
                  <div class="row2">
                    <input type="text" data-s1-link="${li}" value="${esc(lk.label)}" maxlength="36" placeholder="Judul tombol" aria-label="Tombol Link ${li + 1}">
                    <input type="url" data-s1-url="${li}" value="${esc(lk.url || "")}" maxlength="500" placeholder="https://..." aria-label="URL Link ${li + 1}">
                  </div>
                  ${borderControls("link-"+li)}
                  ${st.s1Links.length > 1 ? `<button type="button" class="cp" data-link-delete="${li}">Hapus tombol</button>` : ""}

                  <div class="sched-row">
                    <label>Mulai tayang<input type="date" data-s1-from="${li}" value="${esc(lk.from || "")}"></label>
                    <label>Selesai tayang<input type="date" data-s1-until="${li}" value="${esc(lk.until || "")}"></label>
                  </div>
                </div>`
              )
              .join("")}
            ${st.s1Links.length<12?'<button type="button" class="cp" data-link-add>Tambah tombol</button>':""}
            ${borderControls("links")}
            <div class="note" style="margin:4px 0 0">Ikon Sosial (tampil tepat di bawah bio Layar 1):</div>
            <div class="soc-grid">
              ${SOCIAL_DEFS.map((sd) => `<label style="margin:0">${studioIcon(sd.key)} ${sd.label}<input type="text" data-soc="${sd.key}" value="${esc(st.socials[sd.key] || "")}" placeholder="${sd.placeholder}" aria-label="Akun ${sd.label}"></label>`).join("")}
            </div>
          </div>
        </details>
        <details class="slot-card" open>
          <summary class="slot-top" style="cursor:pointer;list-style:none"><b>${uiIcon(uiIcons.chevron)} Layar 2 · Body Bento &amp; Kanvas (${st.s2Tiles.length} kotak) <span class="lock-tag open">permanen · 5 opsi</span></b><button type="button" class="slot-jump" data-jump="1">Lihat</button></summary>
          <div class="row2" style="margin-top:6px">
            <select data-bind="s2Layout" aria-label="Layout Section 2">${customPresetOpts(st.s2Layout, isXrv, isXlv,true)}</select>
            <input type="text" data-bind="s2Title" value="${esc(st.s2Title)}" maxlength="36" aria-label="Judul Section 2">
          </div>
          <p class="note" style="margin:4px 0 0">${isXrv ? "<b>Kanvas Terkunci (xrv+):</b> seret (drag ⠿) kotak untuk tukar urutan, atur rasio lebar/tinggi di grid 6×3, dan tulis isi memakai Markdown (<code>**tebal**</code>, <code>*miring*</code>, <code>`kode`</code>)." : "Edit teks &amp; warna kotak di bawah. Upgrade ke <b>swink.xrv / swink.xlv</b> untuk drag-and-drop, rasio bebas, dan gambar kotak."}</p>
          ${countdownControl("s2",st.s2Layout)}${borderControls("s2")}
          ${renderTileEditor("s2", st.s2Tiles, isXrv, true)}
        </details>
        <details class="slot-card">
          <summary class="slot-top" style="cursor:pointer;list-style:none"><b>${uiIcon(uiIcons.chevron)} Layar 3 · Projects / Ekspresi Niche (${st.s3Tiles.length} kotak) <span class="lock-tag open">edit kotak</span></b><button type="button" class="slot-jump" data-jump="2">Lihat</button></summary>
          <div class="row2" style="margin-top:6px">
            <select data-bind="s3Style" aria-label="Layout Section 3">${customPresetOpts(st.s3Style, isXrv, isXlv,true)}</select>
            <input type="text" data-bind="s3Title" value="${esc(st.s3Title)}" maxlength="36" aria-label="Judul Section 3">
          </div>
          ${countdownControl("s3",st.s3Style)}${borderControls("s3")}
          ${renderTileEditor("s3", st.s3Tiles, isXrv, true)}
        </details>
        ${customCards}
        <div class="slot-card"${isXrv?"":" hidden"}>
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
          ${borderControls("footer")}
        </div>`;

      for (const id of ["videoSlot","photoSlot"]) {
        const select=$(id);const selected=id==="videoSlot"?st.videoSlot:st.photoSlot;
        select.innerHTML=Array.from({length:meta.customCount},(_,i)=>`<option value="${i}"${i===selected?" selected":""}>Custom #${i+1}</option>`).join("");
      }
      const firstLinkCard = $("secList").firstElementChild;
      if (firstLinkCard) $("linksEditor").replaceChildren(firstLinkCard);
      const dots = $("slideDots");
      if (dots) {
        dots.innerHTML = Array.from({ length: meta.max }, (_, idx) => {
          const n = idx + 1;
          const locked = idx >= meta.max;
          return `<button type="button" class="slide-dot${idx === st.activeSlide ? " on" : ""}${locked ? " locked" : ""}" data-jump="${idx}" title="Layar ${n}${locked ? (n <= 7 ? " (butuh swink.xrv)" : " (butuh swink.xlv)") : ""}">${n}</button>`;
        }).join("");
      }
    };

    const renderStudio = () => {
      if(st.plan==="free"&&authorized)syncPlanLocks();
      const k = $("sk").value;
      const s = $("su").value.toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 24);
      const isXrv = st.plan === "xrv" || st.plan === "xlv";
      const isXlv = st.plan === "xlv";
      const meta = PLAN_META[st.plan];
      const bgPreset = isXrv ? $("sbg").value : "none";
      const fontKey = isXlv ? $("sfont").value : "system";
      const glassKey = isXlv ? $("sglass").value : "soft";
      const radiusVal = isXlv ? $("sradius").value : "13px";

      const bgImgStyle = isXrv && st.bgImg ? `;background-image:linear-gradient(color-mix(in srgb,var(--tb) 65%,transparent),color-mix(in srgb,var(--tb) 65%,transparent)),url('${st.bgImg}');background-size:cover;background-position:center` : "";
      const fontStyle = `;--tf:${FONTS[fontKey] || FONTS.system};--cr:${radiusVal}`;
      const flowClass = $("slayout").value === "flow" ? "scr-flow" : "scr-snap";
      stScr.className = `scr ${flowClass} gl-${glassKey}` + (bgPreset !== "none" && !st.bgImg ? ` bg-${bgPreset}` : "");
      if(st.template)stScr.classList.add("template-"+st.template);const effectiveSurface=st.surface||templatesFor(st.plan,k).find(t=>t[0]===st.template)?.[2];if(effectiveSurface&&(!st.template.startsWith("xrv-niche-")||effectiveSurface!==NICHE_EDITION[k]?.[2]))stScr.classList.add("surface-"+effectiveSurface);if(st.buttonShape)stScr.classList.add("buttons-"+st.buttonShape);if(st.sectionShape)stScr.classList.add("sections-"+st.sectionShape);
      stScr.setAttribute("style", (st.template.startsWith("xrv-niche-")?editionTheme(k):th[k]) + (st.accent ? `;--ta:${st.accent}` : "") + fontStyle + bgImgStyle);

      const hasCoverImg = isXrv && Boolean(st.c);
      const cropCss=(pos,zoom)=>`object-position:${pos.x}% ${pos.y}%;transform-origin:${pos.x}% ${pos.y}%;transform:scale(${zoom})`;
      const coverHtml = `<div class="cover-modern${hasCoverImg ? " drag-img" : ""}"${hasCoverImg ? ' data-pan="cover" title="Seret untuk atur posisi sampul"' : ""}>${hasCoverImg?`<img src="${esc(st.c)}" alt="" style="${cropCss(st.cPos,st.cZoom)}">`:""}</div>`;
      const avatarHtml = st.a
        ? `<div class="av drag-img" data-pan="avatar" title="Seret untuk atur posisi foto profil"><img src="${esc(st.a)}" alt="Foto profil" style="${cropCss(st.aPos,st.aZoom)}"></div>`
        : `<div class="av">${EM[k]}</div>`;
      for(const b of document.querySelectorAll("[data-remove-photo]"))b.disabled=!isXrv||!({avatar:st.a,cover:st.c,background:st.bgImg}[b.dataset.removePhoto]);
      const cropBar = $("cropBar");
      if (cropBar) cropBar.hidden = !(st.a || hasCoverImg);
      const todayStr = new Date().toISOString().slice(0, 10);
      const socialHtml = SOCIAL_DEFS.filter((sd) => (st.socials[sd.key] || "").trim())
        .map((sd) => `<span class="soc-btn" title="${sd.label}" aria-label="${sd.label}">${studioIcon(sd.key)}</span>`)
        .join("");
      const linksHtml = st.s1Links
        .map((lk, i) => {
          const outOfWindow = (lk.from && todayStr < lk.from) || (lk.until && todayStr > lk.until);
          const schedTag = lk.from || lk.until ? ` · ${outOfWindow ? "terjadwal" : "aktif"}` : "";
          return `<a class="pb${i > 1 ? " o" : ""}" style="${outOfWindow ? "opacity:0.48;" : ""}${borderStyle("link-"+i)}" href="#studio" data-noop>${esc(lk.label)}${schedTag ? `<small style="opacity:0.78;font-weight:500">${schedTag}</small>` : ""}</a>`;
        })
        .join("");

      const s3DockedFooter = "";
      const s3TilesToRender = st.s3Tiles;

      const slides = [
        `<section class="slide slide-1" data-slide="0">${coverHtml}${avatarHtml}<h3>${esc($("sn").value || "Nama kamu")}</h3><div class="handle-pill">@${esc(s || "namakamu")}</div><p class="s-sub">${esc($("sb").value)}</p>${socialHtml ? `<div class="social-row">${socialHtml}</div>` : ""}<div class="${st.linkLayout==="grid"?"studio-links-grid":""}" style="width:100%;margin-top:4px;${borderStyle("links")}">${linksHtml}</div></section>`,
        `<section class="slide" data-slide="1" style="${borderStyle("s2")}"${finishAttr("s2")}><h3>${esc(st.s2Title)}</h3>${renderSection2(k, isXrv, isXlv)}</section>`,
        `<section class="slide" data-slide="2" style="${borderStyle("s3")}"${finishAttr("s3")}><h3>${esc(st.s3Title)}</h3>${renderFlexibleTiles(st.s3Style, s3TilesToRender, k, isXrv, st.s3Title, isXlv,"s3")}${s3DockedFooter}</section>`
      ];

      if (isXrv) {
        for (let i = 0; i < meta.customCount; i++) {
          const c = st.customs[i];
          const slideIdx = 3 + i;
          const isVideo=Boolean(st.video.trim()) && i===st.videoSlot;
          const isGallery=st.gallery.length>0 && i===st.photoSlot;
          const content=(k==="dj"&&i===0&&hasDJ())?djPreview(): (k==="apartment"&&i===0&&hasUnit())?unitPreview():(k==="dj"&&i===1&&hasGig())?[...st.gigs,...($("gigTitle").value.trim()?[{title:$("gigTitle").value,startDate:$("gigDate").value,venue:$("gigVenue").value,city:$("gigCity").value}]:[])].map(g=>`<div class="m-card"><b>${esc(g.title)}</b><small>${esc(g.startDate)} · ${esc(g.venue)} · ${esc(g.city)}</small></div>`).join(""):(k==="apartment"&&st.nicheFiles.length&&i===2)?mediaPreview():isVideo
            ? `${frameMock(frameAspect(st.video,st.videoAspect),videoUrl(st.video)?"Video siap diputar saat terbit":"Tautan video tidak valid")}`
            : isGallery ? `<div class="studio-preview-photos">${st.gallery.map(p=>`<img loading="lazy" src="${esc(p.preview || p.url)}" alt="${esc(p.alt || "Foto galeri")}">`).join("")}</div>`
            : renderFlexibleTiles(c.preset,c.tiles,k,true,c.title,isXlv,"c"+i);
          const title=k==="dj"&&i===0&&hasDJ()?($("djTitle").value.trim()||"Showcase DJ"):c.title;
          slides.push(`<section class="slide" data-slide="${slideIdx}" style="${borderStyle("c"+i)}"${finishAttr("c"+i)}><h3>${esc(title)}</h3>${content}</section>`);

        }
        slides.push(
          `<section class="slide" data-slide="${meta.max - 1}" style="${borderStyle("footer")}"${finishAttr("footer")}><h3>${esc(st.s6Title)}</h3>${renderFooterContent(s, true, false)}</section>`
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
      if (target) jumpPreview(stScr,target);
      document.querySelectorAll("#slideDots .slide-dot").forEach((d, i) => d.classList.toggle("on", i === idx));
    };

    watchSlides(stScr,"[data-slide]",slide=>{
      const i=Number(slide.dataset.slide);st.activeSlide=i;
      $("slideDots").querySelectorAll(".slide-dot").forEach((d,j)=>{d.classList.toggle("on",j===i);d.setAttribute("aria-current",j===i?"step":"false");});
    });

    $("sk").addEventListener("change", (event) => {
      if (!canEdit()) return;
      const k = $("sk").value;
      if(st.classicNiche&&st.classicNiche!==k){const previous=st.classicNiche;if(!applyClassicContent()){$("sk").value=previous;event.stopImmediatePropagation();return;}}
      st.s1Links = makeS1Links(k); st.borders={};
      st.s3Title = (NICHE_S3[k] || NICHE_S3.dj).title;
      st.s3Tiles = makeTilesFromNicheS3(k);
      renderSecControls();
      renderStudio();
    });

    const bindCustomChange = (e) => {
      if (!canEdit()) return;
      const date=e.target.closest("[data-countdown-target]");
      if(date){const millis=Date.parse(date.value);st.countdowns[date.dataset.countdownTarget]=Number.isFinite(millis)?new Date(millis).toISOString():"";renderStudio();return;}
      const finish=e.target.closest("[data-finish-target]");
      if(finish&&st.plan==="xlv"){st.glassExplicit=true;if(GLASS_FINISHES.includes(finish.value))st.finishes[finish.dataset.finishTarget]=finish.value;else delete st.finishes[finish.dataset.finishTarget];renderStudio();return;}
      const border = e.target.closest("[data-border]");
      if (border) {
        const target = border.dataset.border;
        const style = (st.borders[target] ||= {});
        const key = border.dataset.borderKey;
        if (key === "color") style.color = border.value;
        if (key === "width") style.width = Math.max(0, Math.min(4, Number(border.value)));
        if (key === "radius" && st.plan === "xlv") style.radius = Math.max(0, Math.min(32, Number(border.value)));
        renderStudio(); return;
      }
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
        if(!bucket || !bucket[idx] || (!bucket[idx].img&&!bucket[idx].assetId&&photoCount()>=photoLimit())) {$("upn").textContent="Batas foto per halaman tercapai.";return;}
        prepImage(ti.files[0],900,d=>{bucket[idx].img=d;bucket[idx].assetId="";bucket[idx].imageMode="cover"; renderSecControls();renderStudio();updateGallery();});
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
      const im=e.target.closest("[data-t-image-mode]");
      if(im){const b=getTileBucket(im.dataset.scope||"s2"),i=Number(im.dataset.tImageMode);if(b&&b[i]&&["cover","inline"].includes(im.value))b[i].imageMode=im.value;renderStudio();return;}
      const tu=e.target.closest("[data-t-url]");
      if(tu){const bucket=getTileBucket(tu.dataset.scope||"s2"),idx=Number(tu.dataset.tUrl);if(bucket&&bucket[idx])bucket[idx].url=tu.value;return;}
      const tc = e.target.closest("[data-t-color]");
      if(tc)st.sectionVisualExplicit=true;
      if (tc) {
        const bucket = getTileBucket(tc.dataset.scope || "s2");
        const idx = Number(tc.dataset.tColor);
        if (bucket && bucket[idx]) bucket[idx].color = tc.value;
        renderStudio();
        return;
      }
      const tcol = e.target.closest("[data-t-col]");
      if(tcol)st.sectionVisualExplicit=true;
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
      if(trow)st.sectionVisualExplicit=true;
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
        st.sectionVisualExplicit=true;renderSecControls();$("secList").querySelector('[data-c-preset="'+idx+'"]')?.closest("details")?.setAttribute("open","");renderStudio();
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
      if(el&&["s2Layout","s3Style"].includes(el.dataset.bind))st.sectionVisualExplicit=true;
      if (!el) return;
      st[el.dataset.bind] = el.value;
      if(["s2Layout","s3Style"].includes(el.dataset.bind)){renderSecControls();$("secList").querySelector('[data-bind="'+el.dataset.bind+'"]')?.closest("details")?.setAttribute("open","");}
      renderStudio();
    };
    $("linksEditor").addEventListener("input", bindCustomChange);
    $("linksEditor").addEventListener("change", bindCustomChange);
    $("linksEditor").addEventListener("click", e => {
      if (!canEdit()) return;
      const jump = e.target.closest("[data-jump]"); if(jump)jumpToSlide(Number(jump.dataset.jump));
      const add = e.target.closest("[data-link-add]");
      if(add && st.s1Links.length < 12) { st.s1Links.push({label:"Tautan baru",url:"",from:"",until:""}); renderSecControls(); renderStudio(); }
      const del = e.target.closest("[data-link-delete]");
      if(del && st.s1Links.length > 1) { st.s1Links.splice(Number(del.dataset.linkDelete),1); renderSecControls(); renderStudio(); }
    });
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
        $("slayout").value = sug.flow || "full";st.layoutExplicit=true;
        st.s2Layout = sug.s2.startsWith("lp-")?"bento":sug.s2;
        st.s3Style = sug.s3.startsWith("lp-")?"cards":sug.s3;st.sectionVisualExplicit=true;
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

    const photoLimit = () => st.plan === "free" ? 0 : st.plan === "xlv" ? 50 : 25;
    const activeTileBuckets = () => [
      st.s2Tiles, st.s3Tiles, ...st.customs.slice(0, PLAN_META[st.plan].customCount)
        .filter((_,i)=>!(st.video.trim() && i===st.videoSlot) && !(st.gallery.length && i===st.photoSlot)).map(c=>c.tiles)
    ];
    const photoCount = () => Number(Boolean(st.djLogo&&$("sk").value==="dj"))+($("sk").value==="apartment"?st.unitPhotos.length+st.units.reduce((n,u)=>n+u.photos.length,0):0)+Number(Boolean(st.a || st.aKey)) + Number(Boolean(st.c || st.cKey)) +
      Number(Boolean(st.bgImg || st.bgKey)) + st.gallery.length +
      activeTileBuckets().flat().filter(t=>t.img || t.assetId).length;
    const updateGallery = () => {
      $("galleryNote").textContent = `${photoCount()}/${photoLimit()} foto pada halaman, total media akun ${mediaBudget()/1000000} MB; server memeriksa batas saat unggah.`;
      $("galleryInput").disabled = photoCount() >= photoLimit();
      $("galleryUrlAdd").disabled = photoCount() >= photoLimit();
      $("galleryList").innerHTML = st.gallery.map((g,i)=>`<div><img src="${esc(g.preview || g.url)}" alt="Foto ${i+1}"><button type="button" class="cp" data-gallery-remove="${i}" aria-label="Hapus foto ${i+1}">Hapus</button></div>`).join("");
    };
    const prepImage = (file, max, cb) => new Promise(resolve=>{
      const note = m => { $("upn").textContent=m; $("galleryNote").textContent=m; };
      if (!file || !requireEditor()) {resolve(false);return;}
      if (!/^image\/(jpeg|png|webp)$/.test(file.type)) {note("Pilih JPG, PNG atau WebP.");resolve(false);return;}
      if (file.size > 3000000) {note("Ukuran melebihi 3 MB.");resolve(false);return;}
      const u=URL.createObjectURL(file), im=new Image(); uploadPending++;
      const finish = ok => { uploadPending--; URL.revokeObjectURL(u); resolve(ok); };
      im.onerror=()=>{note("Gambar tidak bisa dibaca.");finish(false);};
      im.onload=()=>{
        if(!canEdit()){finish(false);return;}
        try {
          const r=Math.min(1,max/Math.max(im.width,im.height));
          const c=document.createElement("canvas"); c.width=Math.max(1,Math.round(im.width*r));c.height=Math.max(1,Math.round(im.height*r));
          c.getContext("2d").drawImage(im,0,0,c.width,c.height);
          let d=c.toDataURL("image/webp",0.78);
          for(const q of [.65,.5,.35])if(d.length>1600000)d=c.toDataURL("image/webp",q);
          if(d.length>1600000||!/^data:image\/(webp|png|jpeg);base64,/.test(d)){note("Foto hasil kompres melebihi 1,2 MB atau format tidak didukung.");finish(false);return;}
          cb(d); note(`Siap: ${c.width}×${c.height} px, sekitar ${Math.round(d.length*0.75/1024)} KB. Unggah saat terbitkan.`);
          finish(true);
        } catch {note("Gagal mempersiapkan gambar.");finish(false);}
      };
      im.src=u;
    });
    const uploadMediaReal = async (slug,kind,dataUrl) => {
      if (!requireEditor()) throw new Error("Paket aktif diperlukan.");
      const res=await fetch("/api/media/photo",{
        method:"POST", credentials:"include",headers:{"content-type":"application/json"},
        body:JSON.stringify({slug,niche:$("sk").value,kind,dataUrl})
      });
      const data=await res.json().catch(()=>({}));
      if (!res.ok || !data.ok || !data.key) throw new Error(data.error || "Unggah foto ditolak server.");
      return data.key;
    };
    const nicheMediaAllowed=()=>st.plan!=="free"&&["dj","apartment"].includes($("sk").value);
    const mediaBudget=()=>st.plan==="free"?0:1000000*(nicheMediaAllowed()?(st.plan==="xlv"?100:50):(st.plan==="xlv"?15:5));
    const soundCloudUrl=raw=>{
      const candidate=String(raw||"").trim();
      const url=httpsUrl(candidate.startsWith("soundcloud.com/")?"https://"+candidate:candidate);
      if(!url)return null;
      const u=new URL(url);
      if(u.port||!["soundcloud.com","www.soundcloud.com"].includes(u.hostname)||u.searchParams.has("secret_token"))return null;
      const path=u.pathname.replace(/\/$/,""),match=path.match(/^\/([a-z0-9_-]{1,100})\/(?:sets\/)?[a-z0-9_-]{1,150}$/i);
      if(!match||["discover","search","stream","you","charts","upload","settings","pages","terms-of-use"].includes(match[1].toLowerCase()))return null;
      return "https://soundcloud.com"+path;
    };
    const soundTitle=()=>$("djSoundTitle").value.trim()||$("djTitle").value.trim()||"Mixtape";
    const clearSoundTest=()=>{$("djSoundTestFrame").replaceChildren();$("djSoundTestFrame").hidden=true;};
    const hasDJ=()=>Boolean($("djEnabled").checked||st.djLogo||st.nicheFiles.length||$("djSoundcloud").value.trim());
    const hasUnit=()=>Boolean(st.units.length||$("unitName").value.trim());
    const hasGig=()=>Boolean(st.gigs.length||$("gigTitle").value.trim());
    const allUnitPhotos=()=>[...st.unitPhotos,...st.units.flatMap(u=>u.photos)];
    const djPreview=()=>`<div class="dj-visual dj-${$("djVariant").value}" aria-hidden="true"><div class="dj-disc">${st.djLogo?`<img src="${esc(st.djLogo.preview)}" alt="" width="96" height="96">`:"<span>SW</span>"}</div><div class="dj-detail"></div></div>${$("djSoundcloud").value.trim()?`<div class="soundcloud-placeholder"><b>SoundCloud · ${esc(soundTitle())}</b><small>${soundCloudUrl($("djSoundcloud").value)?"Player tersedia saat terbit. Gunakan Coba audio player untuk mendengar.":"Periksa tautan SoundCloud."}</small></div>`:""}${mediaPreview()}`;
    const unitPreview=()=>[...st.units,...($("unitName").value.trim()?[{name:$("unitName").value,location:$("unitLocation").value,capacity:$("unitCapacity").value,amenities:$("unitAmenities").value.split(",").map(x=>x.trim()).filter(Boolean),photos:st.unitPhotos,durations:[...st.durations,...($("unitPrice").value?[{duration:$("unitDuration").value,price:$("unitPrice").value,originalPrice:$("unitOriginalPrice").value,promo:$("unitPromo").value}]:[])]}]:[])].map(u=>`<div class="m-card"><div class="studio-preview-photos">${u.photos.map(r=>`<img src="${esc(r.preview)}" alt="Foto unit">`).join("")}</div><h3>${esc(u.name)}</h3><p>${esc(u.location)}${u.capacity?" · "+esc(u.capacity):""}</p>${u.amenities?.length?`<small>${esc(u.amenities.join(" · "))}</small>`:""}${u.durations.map(d=>`<small>Rp${esc(d.price)} / ${esc(d.duration)}${d.originalPrice?" · Harga awal Rp"+esc(d.originalPrice):""}${d.promo?" · "+esc(d.promo):""}</small>`).join("")}</div>`).join("");
    const mediaPreview=()=>st.nicheFiles.map(r=>`<div class="m-card"><b>${esc(r.file.name)}</b><small>${r.kind.toUpperCase()} · ${Math.ceil(r.file.size/1000)} KB</small></div>`).join("");
    const mediaKind={ "audio/mpeg":"audio","audio/mp4":"audio","audio/ogg":"audio","video/mp4":"video","video/webm":"video","application/pdf":"pdf" };
    const rawUpload=async(slug,r)=>{
      if(!requireEditor()||!nicheMediaAllowed()||!streamEnabled)throw new Error("Unggahan media niche belum tersedia.");
      const q=new URLSearchParams({slug,niche:$("sk").value,kind:r.kind});
      const response=await fetch("/api/media/stream?"+q,{method:"POST",credentials:"include",headers:{"content-type":r.file.type},body:r.file});
      const data=await response.json().catch(()=>({}));
      if(!response.ok||!data.ok||!data.key)throw new Error(data.error||"Unggah media belum tersedia.");
      return data.key;
    };
    const revokeRecord=r=>{if(r?.preview)URL.revokeObjectURL(r.preview);};
    const clearNicheRecords=()=>{revokeRecord(st.djLogo);st.djLogo=null;st.nicheFiles.forEach(revokeRecord);allUnitPhotos().forEach(revokeRecord);st.nicheFiles=[];st.unitPhotos=[];st.units=[];st.gigs=[];st.durations=[];clearSoundTest();$("djSoundStatus").textContent="Tempel tautan publik (bukan tautan pendek atau privat).";for(const id of ["djSoundTitle","djSoundcloud","djLogo","nicheFiles","unitPhotos","unitName","unitLocation","unitCapacity","unitAmenities","unitPrice","unitOriginalPrice","unitPromo","unitBooking","gigTitle","gigDate","gigVenue","gigCity","gigLink"])$(id).value="";};
    const updateNicheMedia=()=>{
      const k=$("sk").value, active=canEdit()&&nicheMediaAllowed();
      $("nicheMediaPanel").hidden=!active;$("djControls").hidden=k!=="dj";$("apartmentControls").hidden=k!=="apartment";
      $("nicheMediaTitle").textContent=k==="dj"?"DJ · showcase dan agenda":"Apartment · katalog unit";
      for(const id of ["unitPhotos","nicheFiles"])$(id).disabled=!streamEnabled;
      $("djLogo").disabled=!active||k!=="dj";
      $("djEnabled").disabled=Boolean(st.djLogo||st.nicheFiles.length&&k==="dj"||$("djSoundcloud").value.trim());
      const records=[...st.nicheFiles,...st.unitPhotos,...(st.djLogo?[st.djLogo]:[])];
      renderTypedRows();
      $("nicheMediaNote").textContent=`Media lokal ${Math.ceil([...records,...st.units.flatMap(u=>u.photos)].reduce((a,r)=>a+r.file.size,0)/1000)} KB / ${mediaBudget()/1000000} MB akun (server memeriksa penggunaan tersimpan).${streamEnabled?"":" Unggahan file besar belum diaktifkan; galeri/tautan biasa tetap tersedia."}`;
      $("nicheFileList").innerHTML=records.map((r,i)=>`<div class="niche-file-row"><span>${esc(r.file.name)}</span><button type="button" class="cp" data-niche-remove="${i}">Hapus</button></div>`).join("");
    };
        const typedStatus=msg=>{$("nicheMediaNote").textContent=msg;};
    const readDuration=()=>{const price=Number($("unitPrice").value);if(!Number.isSafeInteger(price)||price<=0)throw new Error("Masukkan harga unit.");const original=$("unitOriginalPrice").value, promo=$("unitPromo").value.trim();if(original&&(!Number.isSafeInteger(Number(original))||Number(original)<price))throw new Error("Harga awal tidak boleh lebih rendah dari harga promo.");return {duration:$("unitDuration").value,price,...(original?{originalPrice:Number(original)}:{}),...(promo?{promo}: {})};};
    const readUnit=()=>{
      const name=$("unitName").value.trim(),booking=$("unitBooking").value.trim();
      if(!name)throw new Error("Isi nama unit.");if(booking&&!httpsUrl(booking))throw new Error("URL booking harus HTTPS.");
      const durations=st.durations.filter(d=>$("unitPrice").value?d.duration!==$("unitDuration").value:true).concat($("unitPrice").value?[readDuration()]:[]);
      if(!durations.length)throw new Error("Tambahkan minimal 1 harga durasi.");
      const capacity=$("unitCapacity").value.trim(),amenities=$("unitAmenities").value.split(",").map(x=>x.trim()).filter(Boolean);if(amenities.length>20||amenities.some(x=>x.length>80))throw new Error("Maksimal 20 fasilitas, 80 karakter per fasilitas.");return {name,location:$("unitLocation").value.trim(),stayType:$("unitType").value,durations,...(capacity?{capacity}:{}),...(amenities.length?{amenities}:{}),...(booking?{bookingUrl:booking}:{}),photos:[...st.unitPhotos]};
    };
    const readGig=()=>{const title=$("gigTitle").value.trim(),ticket=$("gigLink").value.trim();
      if(!title||!$("gigDate").value||!$("gigVenue").value.trim()||!$("gigCity").value.trim())throw new Error("Lengkapi nama, tanggal, venue dan kota acara.");
      if(ticket&&!httpsUrl(ticket))throw new Error("URL tiket harus HTTPS.");
      return {title,startDate:new Date($("gigDate").value).toISOString(),venue:$("gigVenue").value,city:$("gigCity").value,...(ticket?{ticketUrl:ticket}:{})};
    };
    const renderTypedRows=()=>{
      $("durationRows").innerHTML=st.durations.map((r,i)=>`<div class="niche-file-row"><span>${esc(r.duration)} · Rp${r.price}</span><button type="button" data-remove-duration="${i}" class="cp">Hapus</button></div>`).join("");
      $("unitRows").innerHTML=st.units.map((r,i)=>`<div class="niche-file-row"><span>${esc(r.name)} · ${r.durations.length} harga · ${r.photos.length} foto</span><button type="button" data-remove-unit="${i}" class="cp">Hapus</button></div>`).join("");
      $("gigRows").innerHTML=st.gigs.map((r,i)=>`<div class="niche-file-row"><span>${esc(r.title)} · ${esc(r.city)}</span><button type="button" data-remove-gig="${i}" class="cp">Hapus</button></div>`).join("");
    };
    $("durationAdd").addEventListener("click",()=>{if(!requireEditor())return;try{const d=readDuration();st.durations=st.durations.filter(x=>x.duration!==d.duration).concat(d);for(const id of ["unitPrice","unitOriginalPrice","unitPromo"])$(id).value="";renderTypedRows();renderStudio();}catch(e){typedStatus(e.message);}});
    $("unitSave").addEventListener("click",()=>{if(!requireEditor()||$("sk").value!=="apartment")return;try{if(st.units.length>=5)throw new Error("Maksimal 5 unit dalam Studio.");st.units.push(readUnit());st.unitPhotos=[];st.durations=[];for(const id of ["unitName","unitLocation","unitCapacity","unitAmenities","unitPrice","unitOriginalPrice","unitPromo","unitBooking","unitPhotos"])$(id).value="";updateNicheMedia();updateGallery();renderStudio();}catch(e){typedStatus(e.message);}});
    $("gigSave").addEventListener("click",()=>{if(!requireEditor()||$("sk").value!=="dj")return;try{if(st.gigs.length>=5)throw new Error("Maksimal 5 agenda dalam Studio.");st.gigs.push(readGig());for(const id of ["gigTitle","gigDate","gigVenue","gigCity","gigLink"])$(id).value="";updateNicheMedia();renderStudio();}catch(e){typedStatus(e.message);}});
    for(const [id,key,field] of [["unitRows","removeUnit","units"],["gigRows","removeGig","gigs"],["durationRows","removeDuration","durations"]])$(id).addEventListener("click",e=>{const b=e.target.closest("button");if(!b||!requireEditor()||b.dataset[key]===undefined)return;const r=st[field].splice(Number(b.dataset[key]),1)[0];if(r?.photos)r.photos.forEach(revokeRecord);updateNicheMedia();updateGallery();renderStudio();});
    const addNicheFiles=(files,kind)=>{
      if(!requireEditor()||!nicheMediaAllowed()||!streamEnabled)return;
      let rejected=0;
      for(const file of files){
        const k=kind||mediaKind[file.type], image=k==="logo"||k==="tile";
        if(!k||file.size<1||file.size>(image?3000000:100000000)||(k==="logo"&&file.type!=="image/png")||(k==="tile"&&!/^image\/(png|jpeg|webp)$/.test(file.type))){rejected++;continue;}
        if(image&&photoCount()>=photoLimit()&&!(k==="logo"&&st.djLogo)){rejected++;continue;}
        if(!image&&st.nicheFiles.length>=($("sk").value==="dj"&&$("djSoundcloud").value.trim()?19:20)){rejected++;continue;}
        const total=st.nicheFiles.concat(allUnitPhotos(),st.djLogo&&k!=="logo"?[st.djLogo]:[]).reduce((a,r)=>a+r.file.size,0);
        if(total+file.size>mediaBudget()){rejected++;continue;}
        const record={file,kind:k,preview:image?URL.createObjectURL(file):"",assetId:null};
        if(k==="logo"){revokeRecord(st.djLogo);st.djLogo=record;}else if(k==="tile")st.unitPhotos.push(record);else {st.nicheFiles.push(record);if($("sk").value==="dj")$("djEnabled").checked=true;}
      }
      updateNicheMedia();updateGallery();renderStudio();
      if(rejected)$("nicheMediaNote").textContent+=` ${rejected} file ditolak: format, ukuran atau batas media/foto.`;
    };
    $("djLogo").addEventListener("change",async e=>{
      const file=e.target.files[0];e.target.value="";
      if(!file||!requireEditor()||$("sk").value!=="dj")return;
      if(file.type!=="image/png"||file.size<8||file.size>3000000||(!st.djLogo&&photoCount()>=photoLimit())){typedStatus("Pilih PNG maks. 3 MB dalam batas jumlah foto.");return;}
      const header=new Uint8Array(await file.slice(0,8).arrayBuffer());
      if(![137,80,78,71,13,10,26,10].every((v,i)=>header[i]===v)){typedStatus("File bukan PNG yang valid.");return;}
      if(!canEdit()||$("sk").value!=="dj")return;
      const previousLogo=st.djLogo, u=URL.createObjectURL(file), image=new Image();uploadPending++;
      try{
        image.src=u;await image.decode();
        if(!canEdit()||$("sk").value!=="dj"||st.djLogo!==previousLogo)return;
        const scale=Math.min(1,512/Math.max(image.width,image.height)), canvas=document.createElement("canvas");
        canvas.width=Math.max(1,Math.round(image.width*scale));canvas.height=Math.max(1,Math.round(image.height*scale));
        const ctx=canvas.getContext("2d");if(!ctx)throw Error("Canvas tidak tersedia.");
        ctx.drawImage(image,0,0,canvas.width,canvas.height);
        const png=canvas.toDataURL("image/png");
        if(!png.startsWith("data:image/png;base64,")||png.length>1600004)throw Error("Logo masih terlalu besar.");
        revokeRecord(st.djLogo);st.djLogo={file:{name:file.name,size:Math.ceil(png.split(",")[1].length*3/4)},kind:"logo",preview:png,dataUrl:png,assetId:null};
        $("djEnabled").checked=true;updateNicheMedia();updateGallery();renderStudio();
      }catch{typedStatus("Logo PNG gagal diproses. Coba PNG berukuran lebih kecil.");}
      finally{uploadPending--;URL.revokeObjectURL(u);}
    });
    $("unitPhotos").addEventListener("change",e=>addNicheFiles(e.target.files,"tile"));
    $("nicheFiles").addEventListener("change",e=>addNicheFiles(e.target.files));
    $("djLogoRemove").addEventListener("click",()=>{if(!requireEditor())return;revokeRecord(st.djLogo);st.djLogo=null;$("djLogo").value="";updateNicheMedia();updateGallery();renderStudio();});
    $("nicheFileList").addEventListener("click",e=>{const b=e.target.closest("[data-niche-remove]");if(!b||!requireEditor())return;const r=[...st.nicheFiles,...st.unitPhotos,...(st.djLogo?[st.djLogo]:[])][Number(b.dataset.nicheRemove)];if(!r)return;revokeRecord(r);st.nicheFiles=st.nicheFiles.filter(x=>x!==r);st.unitPhotos=st.unitPhotos.filter(x=>x!==r);if(r===st.djLogo)st.djLogo=null;updateNicheMedia();updateGallery();renderStudio();});
    for(const id of ["djSoundcloud","djSoundTitle"])$(id).addEventListener("input",()=>{
      if(!requireEditor()||$("sk").value!=="dj")return;
      clearSoundTest();
      const raw=$("djSoundcloud").value.trim(),valid=soundCloudUrl(raw);
      if(raw)$("djEnabled").checked=true;
      $("djSoundStatus").textContent=valid?"Tautan siap. Coba player sebelum terbit.":raw?"Gunakan URL lengkap track atau playlist publik SoundCloud.":"Belum ada mixtape.";
      updateNicheMedia();renderStudio();
    });
    $("djSoundTest").addEventListener("click",()=>{
      if(!requireEditor()||$("sk").value!=="dj")return;
      const href=soundCloudUrl($("djSoundcloud").value);
      clearSoundTest();
      if(!href){$("djSoundStatus").textContent="Masukkan URL track atau playlist publik yang valid.";return;}
      const frame=document.createElement("iframe"),params=new URLSearchParams({url:href,auto_play:"false",show_comments:"false",show_artwork:"true",show_reposts:"false",show_teaser:"false",single_active:"true",visual:"false"});
      frame.className="soundcloud-player";frame.title=soundTitle()+" · SoundCloud";frame.src="https://w.soundcloud.com/player/?"+params.toString();frame.width="100%";frame.height=new URL(href).pathname.split("/").length===4?"360":"166";frame.loading="lazy";frame.setAttribute("scrolling","no");frame.referrerPolicy="strict-origin-when-cross-origin";
      $("djSoundTestFrame").append(frame);$("djSoundTestFrame").hidden=false;
      $("djSoundStatus").textContent="Tekan Play di player. Jika audio dibatasi pemiliknya, gunakan halaman SoundCloud asli.";
    });
    for(const id of ["djEnabled","djVariant","djTitle","gigTitle","gigDate","gigVenue","gigCity","gigLink","unitName","unitLocation","unitCapacity","unitAmenities","unitType","unitDuration","unitPrice","unitOriginalPrice","unitPromo","unitBooking"])$(id).addEventListener("input",()=>{if(requireEditor()){if(["djVariant","djTitle"].includes(id))$("djEnabled").checked=true;renderStudio();}});
    $("sk").addEventListener("change",()=>{if(!requireEditor())return;clearNicheRecords();const classicDj=st.classicNiche==="dj"&&$("sk").value==="dj";$("djEnabled").checked=classicDj;$("djVariant").value="vinyl";$("djTitle").value=classicDj?"Midnight Frequency":"Showcase DJ";if(st.template.startsWith("xrv-niche-")){st.template="";st.surface="";st.accent="";}updateTemplatePicker();updateGallery();updateNicheMedia();renderStudio();});
    const uploadMissingMedia = async slug => {
      if(st.plan==="free")return;
      if(nicheMediaAllowed())for(const r of [...st.nicheFiles,...allUnitPhotos(),...(st.djLogo?[st.djLogo]:[])])if(!r.assetId)r.assetId=await (r.kind==="logo"&&r.dataUrl?uploadMediaReal(slug,"tile",r.dataUrl):rawUpload(slug,r));
      if (st.a && !st.aKey) st.aKey=await uploadMediaReal(slug,"avatar",st.a);
      if (st.c && !st.cKey) st.cKey=await uploadMediaReal(slug,"cover",st.c);
      if (st.bgImg && !st.bgKey) st.bgKey=await uploadMediaReal(slug,"background",st.bgImg);
      for (const tile of activeTileBuckets().flat()) if(tile.img&&!tile.assetId)tile.assetId=await uploadMediaReal(slug,"tile",tile.img);
      for (const g of st.gallery) if(g.preview&&!g.assetId)g.assetId=await uploadMediaReal(slug,"tile",g.preview);
    };
    const photoVersions={a:0,c:0,bgImg:0};
    const setPhoto = (id,field,key,max) => $(id).addEventListener("change", async e=>{
      if (!requireEditor()) return;
      const file=e.target.files[0], seq=++photoVersions[field];e.target.value="";
      if (!st[field] && !st[key] && photoCount()>=photoLimit()) {$("upn").textContent="Batas foto per halaman tercapai.";return;}
      await prepImage(file,max,d=>{
        if(seq!==photoVersions[field]||(!st[field]&&!st[key]&&photoCount()>=photoLimit()))return;
        st[field]=d;st[key]="";
        if(field==="bgImg")$("sbg").value="none";
        if(field==="a"){st.aPos={x:50,y:50};st.aZoom=1;$("azoom").value="1";}
        if(field==="c"){st.cPos={x:50,y:50};st.cZoom=1;$("czoom").value="1";}
        renderStudio();updateGallery();
      });
    });
    setPhoto("fa","a","aKey",512);
    setPhoto("fc","c","cKey",1200);
    setPhoto("fb","bgImg","bgKey",1200);
    const clearProfilePhoto=(field,key)=>{
      ++photoVersions[field];st[field]="";st[key]="";
      if(field==="a"){st.aPos={x:50,y:50};st.aZoom=1;$("azoom").value="1";}
      if(field==="c"){st.cPos={x:50,y:50};st.cZoom=1;$("czoom").value="1";}
    };
    document.querySelectorAll("[data-remove-photo]").forEach(b=>b.addEventListener("click",()=>{
      if(!requireEditor())return;
      const [field,key]=({avatar:["a","aKey"],cover:["c","cKey"],background:["bgImg","bgKey"]})[b.dataset.removePhoto];
      clearProfilePhoto(field,key);renderStudio();updateGallery();
    }));
    $("sbg").addEventListener("change",()=>{if(requireEditor()&&$("sbg").value!=="none"){clearProfilePhoto("bgImg","bgKey");renderStudio();updateGallery();}});
    for(const [id,key] of [["studioSurface","surface"],["buttonShape","buttonShape"],["sectionShape","sectionShape"]])$(id).addEventListener("change",()=>{if(requireEditor()){st[key]=$(id).value;renderStudio();}});
    $("slayout").addEventListener("change",()=>{if(requireEditor())st.layoutExplicit=true;});
    $("galleryInput").addEventListener("change", async e=>{
      if(!requireEditor())return;
      for(const file of Array.from(e.target.files||[])){
        if(photoCount()>=photoLimit()){ $("galleryNote").textContent="Batas foto per halaman tercapai."; break; }
        await prepImage(file,1200,d=>st.gallery.push({preview:d,alt:"Foto galeri"}));
        updateGallery();renderStudio();
      }
      e.target.value="";
    });
    $("galleryUrlAdd").addEventListener("click",()=>{
      if(!requireEditor()||photoCount()>=photoLimit())return;
      const url=httpsUrl($("galleryUrl").value);
      if(!url){$("galleryNote").textContent="Gunakan tautan gambar HTTPS yang sah.";return;}
      st.gallery.push({url,alt:"Foto galeri"});$("galleryUrl").value="";updateGallery();renderStudio();
    });
    $("galleryList").addEventListener("click",e=>{
      const btn=e.target.closest("[data-gallery-remove]");if(!btn||!requireEditor())return;
      st.gallery.splice(Number(btn.dataset.galleryRemove),1);updateGallery();renderStudio();
    });
    $("linkLayout").addEventListener("change",()=>{if(canEdit()){st.linkLayout=$("linkLayout").value;renderStudio();}});
    $("studioVideo").addEventListener("input",()=>{if(canEdit()){st.video=$("studioVideo").value;renderStudio();}});
    $("videoAspect").addEventListener("change",()=>{if(canEdit()){st.videoAspect=$("videoAspect").value;renderStudio();}});
    $("videoAutoplay").addEventListener("change",()=>{if(canEdit())st.autoplay=$("videoAutoplay").checked;});
    $("videoSlot").addEventListener("change",()=>{if(canEdit()){st.videoSlot=Number($("videoSlot").value);renderStudio();}});
    $("photoSlot").addEventListener("change",()=>{if(canEdit()){st.photoSlot=Number($("photoSlot").value);renderStudio();}});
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
      if (!target||!requireEditor()) return;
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
        const img=panState.target.querySelector("img");if(img){img.style.objectPosition=`${nx}% ${ny}%`;img.style.transformOrigin=`${nx}% ${ny}%`;}
      } else {
        st.aPos = { x: nx, y: ny };
        const img = panState.target.querySelector("img");
        if (img){img.style.objectPosition=`${nx}% ${ny}%`;img.style.transformOrigin=`${nx}% ${ny}%`; }
      }
    });
    const endPan = () => {
      if (!panState) return;
      panState.target.classList.remove("grabbing");
      panState = null;
    };
    stScr.addEventListener("pointerup", endPan);
    stScr.addEventListener("pointercancel", endPan);
    $("sglass").addEventListener("input",()=>{if(requireEditor())st.glassExplicit=true;});
    ["sn", "sb", "su", "slayout", "sbg", "sfont", "sglass", "sradius"].forEach((id) => $(id).addEventListener("input", renderStudio));

    // Studio remains inert until server confirms an eligible account.

    // Studio Cancel, Clear Media, and Full Reset actions
    const resetStudioToNiche = (msg) => {
      const k = $("sk").value;
      $("sn").value = "Nama Kamu";
      $("su").value = "namakamu";
      $("sb").value = "Tulis satu kalimat tentangmu";
      clearNicheRecords();st.classicNiche=null;st.countdowns={};st.finishes={};st.glassExplicit=true;st.template="";st.surface="";st.buttonShape="";st.sectionShape="";st.layoutExplicit=true;st.sectionVisualExplicit=true;[$("studioSurface"),$("buttonShape"),$("sectionShape")].forEach(e=>e.value="");updateTemplatePicker();
      clearProfilePhoto("a","aKey");clearProfilePhoto("c","cKey");clearProfilePhoto("bgImg","bgKey");st.gallery=[]; st.video=""; st.borders={};
      $("studioVideo").value=""; st.videoAspect="";$("videoAspect").value="";$("djEnabled").checked=false;$("djVariant").value="vinyl";$("djTitle").value="Showcase DJ"; $("linkLayout").value="list"; st.linkLayout="list";
      for(const t of [st.s2Tiles,st.s3Tiles,...st.customs.map(c=>c.tiles)].flat()){t.img="";t.assetId="";}
      updateGallery();
      st.aPos = { x: 50, y: 50 }; st.aZoom = 1;
      st.cPos = { x: 50, y: 50 }; st.cZoom = 1;
      st.s1Links = makeS1Links(k);
      st.s3Title = (NICHE_S3[k] || NICHE_S3.dj).title;
      st.s3Tiles = makeTilesFromNicheS3(k);
      st.seo = { indexable: true, desc: "" };
      if ($("seoIndex")) $("seoIndex").checked = true;
      if ($("seoDesc")) $("seoDesc").value = "";
      syncPlanLocks();updateTemplatePicker();renderSecControls();
      renderStudio();
      $("secMsg").textContent = msg;
    };
    if ($("studioCancelBtn")) {
      $("studioCancelBtn").addEventListener("click", () => resetStudioToNiche("Perubahan dibatalkan, kembali ke draf awal niche."));
    }
    if ($("clearMediaBtn")) {
      $("clearMediaBtn").addEventListener("click", () => {
        clearNicheRecords();updateNicheMedia();
        clearProfilePhoto("a","aKey");clearProfilePhoto("c","cKey");clearProfilePhoto("bgImg","bgKey");st.gallery=[];
        for(const t of [st.s2Tiles,st.s3Tiles,...st.customs.map(c=>c.tiles)].flat()){t.img="";t.assetId="";}
        updateGallery();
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
        if (!requireEditor()) return;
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
        if (!requireEditor()) return;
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
        if (!requireEditor()) return;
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
      if (!canEdit()) throw new Error("Demo tidak menghasilkan dokumen penerbitan.");
      if(st.plan==="free")syncPlanLocks();
      if(st.classicNiche&&st.classicNiche!==$("sk").value)throw new Error("Isi contoh berasal dari niche sebelumnya. Terapkan contoh niche aktif atau kembali ke niche awal.");
      const cleanSocials = {};
      for(const [key,raw] of Object.entries(st.socials)){
        if(!String(raw).trim())continue;
        const normalized=socialUrl(key,raw);
        if(!normalized)throw new Error("Tautan sosial "+key+" tidak valid.");
        cleanSocials[key]=normalized;
      }
      const section = (id, title, tiles, mode, styleKey) => {
        if(tiles.some(t=>t.url&&!httpsUrl(t.url)))throw new Error("Tautan kotak harus HTTPS.");
        if(mode==="countdown"&&!Number.isFinite(Date.parse(st.countdowns[styleKey])))throw new Error("Isi waktu countdown yang valid pada "+title+".");
        return ({
        id,type:"section",title,layout:mode==="cards"?"list":"grid",
        ...(st.sectionVisualExplicit?{design:SECTION_DESIGNS.includes(mode)?mode:"bento"}:{}),
        ...(mode==="countdown"?{countdownAt:st.countdowns[styleKey]}:{}),
        items:tiles.map(tile=>({title:String(tile.title||"Sorotan"),desc:String(tile.desc||""),...(tile.assetId?{assetId:tile.assetId,...(tile.imageMode?{imageMode:tile.imageMode}:{})}:{}),...(tile.url?{url:httpsUrl(tile.url)}:{}),...(st.sectionVisualExplicit?{...(tile.color&&tile.color!=="#ffffff"?{color:tile.color}:{}),...(st.plan!=="free"?{col:[2,3,4,6].includes(tile.col)?tile.col:3,row:tile.row===2?2:1}:{})}:{})})),
        ...docStyle(styleKey)
      });};
      const items=st.s1Links.map((lk,idx)=>{
        let url=httpsUrl(lk.url);
        if(!url)throw new Error("Tombol "+(idx+1)+" memerlukan tautan HTTPS.");
        const item={label:(lk.label||"Tautan").slice(0,40),url,featured:idx<2,...docStyle("link-"+idx)};
        if(lk.from)item.showFrom=lk.from+"T00:00:00Z";
        if(lk.until)item.showUntil=lk.until+"T23:59:59Z";
        return item;
      });
      const blocks=[
        {id:"links-main",type:"links",items,layout:st.linkLayout,...docStyle("links")},
        section("story",st.s2Title,st.s2Tiles,st.s2Layout,"s2"),
        section("niche",st.s3Title,st.s3Tiles,st.s3Style,"s3")
      ];
      const v=st.video.trim()?videoUrl(st.video):null;
      if(st.video.trim()&&!v)throw new Error("Gunakan tautan video YouTube/TikTok lengkap.");
      if(v&&st.gallery.length&&st.videoSlot===st.photoSlot)throw new Error("Video dan galeri harus memakai layar custom berbeda.");
      const activeNiche=$("sk").value;
      const occupied=[...(activeNiche==="dj"&&hasDJ()||activeNiche==="apartment"&&hasUnit()?[0]:[]),...(activeNiche==="dj"&&hasGig()?[1]:[]),...(activeNiche==="apartment"&&st.nicheFiles.length?[2]:[])];
      if(v&&occupied.includes(st.videoSlot)||st.gallery.length&&occupied.includes(st.photoSlot))throw new Error("Pilih layar berbeda untuk video/galeri dan konten niche.");
      let landingCount=0;
      for(let i=0;i<PLAN_META[st.plan].customCount;i++){
        const c=st.customs[i];
        const k=$("sk").value;
        if(k==="dj"&&i===0&&hasDJ()){
          const raw=$("djSoundcloud").value.trim(),sound=soundCloudUrl(raw);
          if(raw&&!sound)throw new Error("Tautan SoundCloud harus URL publik lengkap track atau playlist.");
          const items=st.nicheFiles.map(r=>({title:r.file.name.slice(0,60),[r.kind+"AssetId"]:r.assetId}));
          if(sound)items.push({title:soundTitle(),url:sound});
          if(items.length>20)throw new Error("Maksimal 20 media showcase termasuk SoundCloud.");
          blocks.push({id:"dj-showcase",type:"dj-showcase",title:$("djTitle").value.trim()||"Showcase DJ",variant:$("djVariant").value,...(st.djLogo?{logoAssetId:st.djLogo.assetId}:{}),items:items.length?items:[{title:($("djTitle").value.trim()||"Showcase DJ")}],...docStyle("c"+i)});continue;
        }
        if(k==="apartment"&&i===0&&hasUnit()){
          const units=[...st.units,...($("unitName").value.trim()?[readUnit()]:[])];if(units.length>5)throw new Error("Maksimal 5 unit.");
          blocks.push({id:"apartment-catalog",type:"apartment-catalog",title:"Katalog unit",units:units.map(({photos,...u})=>({...u,photoAssetIds:photos.map(r=>r.assetId)})),...docStyle("c"+i)});continue;
        }
        if(k==="dj"&&i===1&&hasGig()){
          const items=[...st.gigs,...($("gigTitle").value.trim()?[readGig()]:[])];if(items.length>5)throw new Error("Maksimal 5 agenda.");
          blocks.push({id:"gig-schedule",type:"gig-schedule",items,...docStyle("c"+i)});continue;
        }
        if(k==="apartment"&&i===2&&st.nicheFiles.length){blocks.push({id:"media-main",type:"media",title:"Media unit",items:st.nicheFiles.map(r=>({kind:r.kind,assetId:r.assetId,title:r.file.name.slice(0,60)})),...docStyle("c"+i)});continue;}
        if(v&&i===st.videoSlot){blocks.push({id:"video-main",type:"video",url:v,title:c.title,autoplay:st.autoplay,...(st.videoAspect?{aspect:st.videoAspect}:{}),...docStyle("c"+i)});continue;}
        if(st.gallery.length&&i===st.photoSlot){
          const photos=st.gallery.map(g=>g.assetId?{assetId:g.assetId,alt:g.alt}:g.url?{url:g.url,alt:g.alt}:null);
          if(photos.some(g=>!g))throw new Error("Galeri belum selesai diunggah.");
          blocks.push({id:"photos-main",type:"photos",items:photos,...docStyle("c"+i)});continue;
        }
        const lpAllowed = XRV_LP_PRESETS.has(c.preset) || (st.plan==="xlv" && XLV_ONLY_LP_PRESETS.has(c.preset));
        if(lpAllowed){
          if(++landingCount>(st.plan==="xlv"?5:2))throw new Error("Batas elemen landing premium tercapai.");
          if(c.tiles.some(t=>t.assetId||t.img||t.url))throw new Error("Gunakan preset Section untuk foto atau tautan kotak, bukan elemen landing.");
          blocks.push({id:"landing-"+i,type:"landing",variant:c.preset,title:c.title,items:c.tiles.map(t=>({title:t.title,desc:t.desc})),...docStyle("c"+i)});
        }else blocks.push(section("custom-"+i,c.title,c.tiles,c.preset,"c"+i));
      }
      if(st.plan!=="free")blocks.push({id:"footer",type:"section",title:st.s6Title,layout:st.s6Footer==="pro-split"?"grid":"list",items:items.slice(0,2).map(l=>({title:l.label,desc:"Buka tautan",url:l.url})),...docStyle("footer")});
      const crop=(pos,zoom)=>({x:pos.x,y:pos.y,zoom:Math.round(zoom*100)});
      const hasCrop=(pos,zoom)=>pos.x!==50||pos.y!==50||zoom!==1;
      return {version:1,niche:$("sk").value,profile:{
        name:($("sn").value.trim()||"Nama Kamu").slice(0,40),bio:$("sb").value.trim().slice(0,155),
        ...(st.aKey?{avatarAssetId:st.aKey,...(hasCrop(st.aPos,st.aZoom)?{avatarCrop:crop(st.aPos,st.aZoom)}:{})}:{}),...(st.cKey?{coverAssetId:st.cKey,...(hasCrop(st.cPos,st.cZoom)?{coverCrop:crop(st.cPos,st.cZoom)}:{})}:{}),...(Object.keys(cleanSocials).length?{socials:cleanSocials}:{})
      },theme:{...(st.template?{template:st.template}:{}),...(st.surface?{surface:st.surface}:{}),...(st.plan==="free"?{layout:"full"}:st.layoutExplicit?{layout:$("slayout").value}:{}),...(st.plan!=="free"&&st.buttonShape?{buttonShape:st.buttonShape}:{}),...(st.plan!=="free"&&st.sectionShape?{sectionShape:st.sectionShape}:{}),preset:`${$("sk").value}-default`,accent:/^#[0-9a-fA-F]{6}$/.test(st.accent||"")?st.accent:({"dj":"#ff2fa3","dev":"#3ddc97","yt":"#e62117","sm":"#ff7aa5","gm":"#2be6ff","apartment":"#f3b63f"}[$("sk").value] || "#ff2fa3"),
        ...(st.bgKey?{backgroundAssetId:st.bgKey}:{}),
        ...(["aurora","prism","borealis","sunset","silk"].includes($("sbg").value)&&!st.bgKey?{canvas:$("sbg").value}:{}),
        ...(st.plan==="xlv"?{font:$("sfont").value}:{})
      },seo:{indexable:Boolean(st.seo.indexable),metaDescription:(st.seo.desc.trim()||$("sb").value.trim()).slice(0,155)},blocks};
    };

    // Private draft persistence uses the same canonical PageDocument as publication.
    // Never overwrite a newer server revision; an explicit load is required.
    let draftEnabled=false,draftBusy=false;
    const draftRevisions=new Map();
    const draftSlug=()=>String($("su").value||"").trim().toLowerCase();
    const validDraftSlug=s=>/^[a-z0-9][a-z0-9-]{1,22}[a-z0-9]$/.test(s)&&!RES.has(s);
    const draftError=(data,status)=>({
      draft_conflict_slug_or_limit:"Draf berubah, alamat dipakai, atau batas draf tercapai. Muat ulang draf dari server sebelum mencoba lagi.",
      draft_conflict_or_not_found:"Draf telah berubah atau dihapus. Muat versi terbaru.",
      invalid_media_owner_or_scope:"Media pada halaman bukan milik akun/draf ini atau belum siap.",
      draft_too_large:"Draf melebihi batas 64 KB.",
      plan_required:"Paket berbayar aktif dibutuhkan.",
      plan_limit_exceeded:"Konten melebihi batas paket aktif.",
      invalid_page_doc:"Lengkapi dan periksa konten, termasuk tautan dan media sebelum menyimpan.",
      drafts_disabled:"Penyimpanan draf belum aktif.",
      reserved_slug:"Alamat ini tidak tersedia.",
      invalid_hosted_slug:"Alamat harus diawali dan diakhiri huruf kecil atau angka.",
      draft_not_found:"Draf belum ditemukan."
    }[data?.error]||"Permintaan draf gagal ("+status+").");
    const draftRefreshControls=()=>{const slug=draftSlug(),revision=draftRevisions.get(slug),a=$("draftPreviewLink");$("draftDeleteBtn").disabled=!revision;if(a){a.hidden=!revision;a.href=revision?"/api/drafts/"+encodeURIComponent(slug)+"/preview?revision="+encodeURIComponent(revision):"#";}};
    const imageForDraft=id=>id?"/api/drafts/_image?key="+encodeURIComponent(id):"";
    const stableJSON=value=>JSON.stringify(value,(_,v)=>v&&typeof v==="object"&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
    // Restore only the current Studio format. Unknown blocks are never discarded.
    // Verify exact canonical reserialization before committing editor state.
    const hydrateDraft=(doc,slug)=>{
      const count=PLAN_META[st.plan].customCount;
      if(!doc||doc.version!==1||!NICHE_LINKS[doc.niche]||!Array.isArray(doc.blocks)||doc.blocks.length!==(st.plan==="free"?3:4)+count)
        throw new Error("Format draf ini tidak cocok dengan paket/versi Studio aktif. Draf aman di server.");
      const blocks=doc.blocks,links=blocks[0],story=blocks[1],niche=blocks[2],footer=blocks.at(-1);
      if(links.id!=="links-main"||links.type!=="links"||story.id!=="story"||story.type!=="section"||niche.id!=="niche"||niche.type!=="section"||(st.plan!=="free"&&(footer.id!=="footer"||footer.type!=="section")))
        throw new Error("Struktur draf belum didukung editor ini; tidak ada perubahan disimpan.");
      const ids=["sk","sn","su","sb","sbg","sfont","sglass","sradius","slayout","studioSurface","buttonShape","sectionShape","azoom","czoom","linkLayout","studioVideo","videoAspect","videoAutoplay","videoSlot","photoSlot","seoIndex","seoDesc","djTitle","djVariant","djEnabled","djSoundcloud","djSoundTitle","unitName","unitLocation","unitCapacity","unitAmenities","unitPrice","unitOriginalPrice","unitPromo","unitBooking","gigTitle","gigDate","gigVenue","gigCity","gigLink"];
      const controls=ids.map(id=>[$(id),$(id).value,$(id).checked]);
      const before={...st}; // original mutable nested objects are not modified until verification
      const border=(target,style)=>{if(style?.border)st.borders[target]={...style.border};if(style?.finish)st.finishes[target]=style.finish;};
      const tiles=(items)=>items.map((it,i)=>({title:it.title,desc:it.desc||"",url:it.url||"",assetId:it.assetId||"",img:imageForDraft(it.assetId),imageMode:it.imageMode||"",color:it.color||"#ffffff",col:it.col??(i===0?4:2),row:it.row??(i===0?2:1)}));
      const record=(assetId,kind,title)=>({assetId,kind,preview:kind==="tile"||kind==="logo"?imageForDraft(assetId):"",file:{name:title||assetId.split("/").at(-1),size:0}});
      try{
        st.classicNiche=null;$("sk").value=doc.niche;$("sn").value=doc.profile.name;$("su").value=slug;$("sb").value=doc.profile.bio||"";
        st.aKey=doc.profile.avatarAssetId||"";st.cKey=doc.profile.coverAssetId||"";st.bgKey=doc.theme.backgroundAssetId||"";
        st.a=imageForDraft(st.aKey);st.c=imageForDraft(st.cKey);st.bgImg=imageForDraft(st.bgKey);
        st.aPos=doc.profile.avatarCrop?{x:doc.profile.avatarCrop.x,y:doc.profile.avatarCrop.y}:{x:50,y:50};st.cPos=doc.profile.coverCrop?{x:doc.profile.coverCrop.x,y:doc.profile.coverCrop.y}:{x:50,y:50};st.aZoom=(doc.profile.avatarCrop?.zoom||100)/100;st.cZoom=(doc.profile.coverCrop?.zoom||100)/100;$("azoom").value=String(st.aZoom);$("czoom").value=String(st.cZoom);
        st.template=doc.theme.template||"";st.surface=doc.theme.surface||"";st.accent=doc.theme.accent||"";st.layoutExplicit=Boolean(doc.theme.layout);st.sectionVisualExplicit=doc.blocks.some(b=>b.type==="section"&&b.design!==undefined);$("slayout").value=doc.theme.layout||"full";st.buttonShape=doc.theme.buttonShape||"";st.sectionShape=doc.theme.sectionShape||"";$("studioSurface").value=st.surface;$("buttonShape").value=st.buttonShape;$("sectionShape").value=st.sectionShape;
        $("sbg").value=doc.theme.canvas||"none";$("sfont").value=doc.theme.font||"system";
        $("sglass").value=links.style?.finish||(links.style?.glass===false?"none":"soft");st.glassExplicit=doc.blocks.some(b=>b.style?.finish);
        st.socials={...(doc.profile.socials||{})};st.seo={indexable:!!doc.seo?.indexable,desc:doc.seo?.metaDescription||""};
        $("seoIndex").checked=st.seo.indexable;$("seoDesc").value=st.seo.desc;
        st.borders={};st.countdowns={};st.finishes={};border("links",links.style);st.linkLayout=links.layout||"list";$("linkLayout").value=st.linkLayout;
        st.s1Links=links.items.map((it,i)=>{border("link-"+i,it.style);return {label:it.label,url:it.url,from:it.showFrom?.slice(0,10)||"",until:it.showUntil?.slice(0,10)||""};});
        if(story.countdownAt)st.countdowns.s2=story.countdownAt;if(niche.countdownAt)st.countdowns.s3=niche.countdownAt;st.s2Title=story.title;st.s2Layout=story.design||(story.layout==="list"?"cards":"bento");st.s2Tiles=tiles(story.items);border("s2",story.style);
        st.s3Title=niche.title;st.s3Style=niche.design||(niche.layout==="list"?"cards":"bento");st.s3Tiles=tiles(niche.items);border("s3",niche.style);
        if(st.plan!=="free"){st.s6Title=footer.title;st.s6Footer=footer.layout==="grid"?"pro-split":"basic-cta";border("footer",footer.style);}
        st.customs=before.customs.map(c=>({...c,tiles:c.tiles.map(t=>({...t,img:"",assetId:""}))}));
        st.video="";st.gallery=[];st.nicheFiles=[];st.djLogo=null;st.units=[];st.unitPhotos=[];st.gigs=[];st.durations=[];
        st.videoSlot=0;st.photoSlot=1;st.autoplay=true;st.videoAspect="";$("djEnabled").checked=false;
        $("djTitle").value="Showcase DJ";$("djVariant").value="vinyl";$("djSoundcloud").value="";$("djSoundTitle").value="";
        for(const id of ["unitName","unitLocation","unitCapacity","unitAmenities","unitPrice","unitOriginalPrice","unitPromo","unitBooking","gigTitle","gigDate","gigVenue","gigCity","gigLink"])$(id).value="";
        for(let i=0;i<count;i++){
          const b=blocks[i+3],c=st.customs[i];border("c"+i,b.style);
          if(b.id==="custom-"+i&&b.type==="section"){c.title=b.title;c.preset=b.design||(b.layout==="list"?"cards":"bento");c.tiles=tiles(b.items);if(b.countdownAt)st.countdowns["c"+i]=b.countdownAt;}
          else if(b.id==="landing-"+i&&b.type==="landing"){c.title=b.title;c.preset=b.variant;c.tiles=tiles(b.items);}
          else if(b.id==="video-main"&&b.type==="video"){st.video=b.url;st.videoSlot=i;st.autoplay=!!b.autoplay;st.videoAspect=b.aspect||"";c.title=b.title;}
          else if(b.id==="photos-main"&&b.type==="photos"){st.photoSlot=i;st.gallery=b.items.map(x=>({...x,preview:imageForDraft(x.assetId)}));}
          else if(b.id==="dj-showcase"&&b.type==="dj-showcase"&&i===0){$("djTitle").value=b.title;$("djVariant").value=b.variant;$("djEnabled").checked=true;
            if(b.logoAssetId)st.djLogo=record(b.logoAssetId,"logo");
            for(const item of b.items){
              for(const kind of ["audio","video","pdf"])if(item[kind+"AssetId"])st.nicheFiles.push(record(item[kind+"AssetId"],kind,item.title));
              if(item.url&&soundCloudUrl(item.url)){if($("djSoundcloud").value)throw new Error("Draf memiliki lebih dari satu tautan SoundCloud. Draf tetap aman.");$("djSoundcloud").value=item.url;$("djSoundTitle").value=item.title;}
            }}
          else if(b.id==="gig-schedule"&&b.type==="gig-schedule"&&i===1)st.gigs=b.items.map(x=>({...x}));
          else if(b.id==="apartment-catalog"&&b.type==="apartment-catalog"&&i===0)st.units=b.units.map(({photoAssetIds,...u})=>({...u,photos:(photoAssetIds||[]).map(k=>record(k,"tile"))}));
          else if(b.id==="media-main"&&b.type==="media"&&i===2)st.nicheFiles=b.items.map(x=>record(x.assetId,x.kind,x.title));
          else throw new Error("Ada blok yang belum bisa dipetakan Studio. Draf tetap aman; tidak ada konten dibuang.");
        }
        $("studioVideo").value=st.video;$("videoAspect").value=st.videoAspect;$("videoAutoplay").checked=st.autoplay;$("videoSlot").value=String(st.videoSlot);$("photoSlot").value=String(st.photoSlot);
        if(stableJSON(buildPageDocV1())!==stableJSON(doc))throw new Error("Draf tidak dapat dipulihkan tanpa mengubah isi. Draf tetap aman di server.");
      }catch(error){Object.assign(st,before);for(const [el,value,checked] of controls){el.value=value;el.checked=checked;}throw error;}
      clearSoundTest();updateTemplatePicker();renderSecControls();renderStudio();updateGallery();updateNicheMedia();
    };
    const draftAction=async(fn)=>{
      if(!draftEnabled||draftBusy||!requireEditor())return;
      const slug=draftSlug();
      if(!validDraftSlug(slug)){$("draftStatus").textContent="Alamat 3–24 karakter, diawali dan diakhiri huruf kecil atau angka.";return;}
      if(uploadPending){$("draftStatus").textContent="Tunggu penyiapan media selesai.";return;}
      draftBusy=true;$("studioEditor").inert=true;
      try{await fn(slug);}catch(e){$("draftStatus").textContent=e instanceof Error?e.message:"Server draf tidak tersedia.";}
      finally{draftBusy=false;if(canEdit())$("studioEditor").inert=false;draftRefreshControls();}
    };
    const fetchDraft=async(path,options={})=>{const response=await fetch(path,{credentials:"include",cache:"no-store",...options});const data=await response.json().catch(()=>({}));if(!response.ok||!data.ok)throw new Error(draftError(data,response.status));return data;};
    const loadDraft=slug=>draftAction(async()=>{
      $("draftStatus").textContent="Memuat draf privat...";
      const data=await fetchDraft("/api/drafts/"+encodeURIComponent(slug));if(!canEdit())return;
      hydrateDraft(data.doc,slug);draftRevisions.set(slug,data.revision);$("draftStatus").textContent="Draf dimuat. Belum diterbitkan.";
    });
    $("draftSaveBtn").addEventListener("click",()=>draftAction(async slug=>{
      // Validate basic schema-compatible fields before initiating private uploads.
      if(st.s1Links.some(l=>!httpsUrl(l.url)))throw new Error("Lengkapi tautan HTTPS terlebih dahulu.");
      $("draftStatus").textContent="Memeriksa alamat dan menyiapkan media privat...";
      const available=await fetchDraft("/api/slugs/"+encodeURIComponent(slug)+"/availability");
      if(!available.available)throw new Error("Alamat ini sudah dipakai. Gunakan alamat lain.");
      if(!canEdit())return;
      await uploadMissingMedia(slug);
      if(!canEdit())return;
      const data=await fetchDraft("/api/drafts/"+encodeURIComponent(slug),{method:"PUT",headers:{"content-type":"application/json"},body:JSON.stringify({doc:buildPageDocV1(),revision:draftRevisions.get(slug)||null})});
      if(!canEdit())return;
      draftRevisions.set(slug,data.revision);$("draftStatus").textContent="Draf privat tersimpan. Tidak ada halaman diterbitkan. Buka preview draf tersimpan untuk menguji perangkat.";
    }));
    $("draftLoadBtn").addEventListener("click",()=>{if(!confirm("Muat draf dan ganti isi editor yang belum tersimpan?"))return;loadDraft(draftSlug());});
    $("draftDeleteBtn").addEventListener("click",()=>{if(!confirm("Hapus draf server ini? Halaman terbit dan file media tidak dihapus."))return;draftAction(async slug=>{
      const revision=draftRevisions.get(slug);if(!revision)throw new Error("Muat draf terlebih dahulu.");
      await fetchDraft("/api/drafts/"+encodeURIComponent(slug)+"?revision="+encodeURIComponent(revision),{method:"DELETE"});
      draftRevisions.delete(slug);$("draftStatus").textContent="Draf server dihapus. Halaman terbit tidak berubah.";
    });});
    $("slugCheckBtn").addEventListener("click",()=>draftAction(async slug=>{const data=await fetchDraft("/api/slugs/"+encodeURIComponent(slug)+"/availability");$("draftStatus").textContent=data.available?"Alamat tersedia saat ini; belum dipesan.":"Alamat ini tidak tersedia.";}));
    $("su").addEventListener("input",draftRefreshControls);

    // The public demo never fetches a session; only explicit "Masuk Studio" does.
    $("studioEnterBtn").addEventListener("click", async () => {
      $("studioEnterBtn").disabled = true;
      $("authStatus").textContent = "Memverifikasi paket akun...";
      authorized = false;
      try {
        const response = await fetch("/auth/me", { credentials: "include", cache: "no-store" });
        if (!response.ok) throw new Error("account_unavailable");
        const data = await response.json();
        const plan = data?.user?.plan;
        if (!data?.authenticated) {
          $("authStatus").textContent = "Silakan login terlebih dahulu. Demo masih bisa dilihat. ";
          const a = document.createElement("a"); a.href = "/auth/google"; a.textContent = "Login Google"; $("authStatus").append(a);
          return;
        }
        let draftCapabilities={};
        try{const cap=await fetch("/api/drafts/_capabilities",{credentials:"include",cache:"no-store"});if(cap.ok)draftCapabilities=await cap.json();}catch{}
        if (!["free","xrv","xlv"].includes(plan) || (plan==="free" && draftCapabilities.freeEditorEnabled!==true)) {
          $("authStatus").textContent = "Studio Free belum tersedia. Demo tetap dapat dilihat.";
          return;
        }
        const expires=data.user.plan_expires_at;
        const expiry=plan==="free" || expires == null || expires==="" ? Infinity : Date.parse(/^\d{4}-\d{2}-\d{2} /.test(expires)?expires.replace(" ","T")+"Z":expires);
        if(!(expiry>Date.now())) { $("authStatus").textContent="Paket telah kedaluwarsa. Demo tetap tersedia."; return; }
        paidExpiry=expiry;
        const previousPlan=st.plan;st.plan = plan; authorized = true;
        if(plan==="free"&&previousPlan!=="free")resetStudioToNiche("Studio Free · 3 layar.");
        streamEnabled=false;
        try{const capabilities=await fetch("/api/media/capabilities",{credentials:"include",cache:"no-store"});if(capabilities.ok)streamEnabled=(await capabilities.json()).streamEnabled===true;}catch{}
        draftEnabled=false;draftRevisions.clear();$("draftPanel").hidden=true;
        draftEnabled=draftCapabilities.enabled===true;
        $("draftPanel").hidden=!draftEnabled;
        clearTimeout(expiryTimer);
        const checkExpiry = () => {
          if(Date.now()<paidExpiry) {
            if(Number.isFinite(paidExpiry))expiryTimer=setTimeout(checkExpiry,Math.min(paidExpiry-Date.now(), 2147483647));
            return;
          }
          authorized=false; $("studioDemoBtn").click(); $("authStatus").textContent="Masa aktif paket habis. Perpanjang untuk membuka Studio.";
        };
        checkExpiry();
        $("studioDemo").hidden = true;
        $("studioEditor").hidden = false; $("studioEditor").inert = false;
        $("studioEnterBtn").hidden = true; $("studioDemoBtn").hidden = false;
        $("authStatus").textContent = `Paket swink.${plan} aktif. Studio siap digunakan.`;
        syncPlanLocks(); updateTemplatePicker(); updateNicheMedia(); renderSecControls(); renderStudio(); showWizardStep(wizardStep); updateGallery();
        const opening=qs.get("draft");
        if(draftEnabled&&opening&&validDraftSlug(opening)){ $("su").value=opening;await loadDraft(opening); }
      } catch {
        $("authStatus").textContent = "Akun belum dapat diverifikasi. Studio tetap terkunci.";
      } finally { $("studioEnterBtn").disabled = false; }
    });
    if ($("publishBtn")) {
      $("publishBtn").addEventListener("click", async () => {
        if (draftBusy) return;
        if (!requireEditor() || wizardStep !== 5) return;
        if (uploadPending) { $("secMsg").textContent = "Tunggu proses unggah foto selesai."; return; }
        const slug = $("su").value.toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 24);
        if (!validDraftSlug(slug)) {
          $("secMsg").textContent = "Pilih alamat 3–24 karakter, diawali dan diakhiri huruf kecil atau angka, bukan nama cadangan.";
          return;
        }
        if($("sk").value==="apartment"&&st.unitPhotos.length&&!$("unitName").value.trim()){$("secMsg").textContent="Isi nama unit sebelum mengunggah foto.";return;}
        if(photoCount()>photoLimit()) {$("secMsg").textContent="Batas foto per halaman tercapai.";return;}
        if(st.video.trim()&&!videoUrl(st.video)) {$("secMsg").textContent="Tautan video tidak valid.";return;}
        if(nicheMediaAllowed()&&((($("sk").value==="dj"&&hasDJ())||($("sk").value==="apartment"&&hasUnit()))&&((st.video.trim()&&st.videoSlot===0)||(st.gallery.length&&st.photoSlot===0))||($("sk").value==="dj"&&hasGig()&&((st.video.trim()&&st.videoSlot===1)||(st.gallery.length&&st.photoSlot===1)))||($("sk").value==="apartment"&&st.nicheFiles.length&&((st.video.trim()&&st.videoSlot===2)||(st.gallery.length&&st.photoSlot===2))))){$("secMsg").textContent="Pilih layar berbeda untuk galeri/video eksternal dan konten niche.";return;}
        if(st.video.trim()&&st.gallery.length&&st.videoSlot===st.photoSlot) {$("secMsg").textContent="Pilih layar custom berbeda untuk video dan foto.";return;}
        if(st.s1Links.some(l=>!httpsUrl(l.url))||Object.entries(st.socials).some(([k,v])=>String(v).trim()&&!socialUrl(k,v))) {$("secMsg").textContent="Periksa tautan HTTPS dan akun sosial.";return;}
        $("publishBtn").disabled=true;$("studioEditor").inert=true;
        $("secMsg").textContent = `Menyiapkan media dan menerbitkan swink.my.id/${slug}...`;
        try {
          await uploadMissingMedia(slug);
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
          $("secMsg").innerHTML = `${uiIcon(uiIcons.check)} Aktif! <a href="https://swink.my.id/${esc(slug)}" target="_blank" rel="noopener" style="color:var(--aq);font-weight:700">https://swink.my.id/${esc(slug)}</a>`;
          const liveBanner = $("liveShareBanner");
          if (liveBanner) {
            const liveUrl = `https://swink.my.id/${slug}`;
            liveBanner.hidden = false;
            $("liveBannerUrl").textContent = `${liveUrl} · https://${slug}.swink.my.id`;
            $("liveOpenBtn").setAttribute("href", liveUrl);
          }
        } catch(error) {
          $("secMsg").textContent = error instanceof Error ? error.message : "Server belum terhubung.";
        } finally {$("publishBtn").disabled=false;if(canEdit())$("studioEditor").inert=false;}
      });
    }

    const OLD_TEMPLATES={
      "neon-stage":["dj","full","aurora","neon","bento","horizontal","#ff2fa3"],
      "swiss-min":["dev","flow","borealis","none","editorial","horizontal","#3ddc97"],
      "matte-creator":["yt","flow","sunset","solid","gallery","horizontal","#ff4b3e"],
      "lookbook-pro":["sm","full","silk","solid","bento","horizontal","#ff7aa5"],
      "landing-zero":["gm","full","prism","soft","lp-hero","lp-faq","#2be6ff"],
      "apartment-stage":["apartment","full","none","soft","gallery","cards","#f3b63f"]
    };
    const CLASSIC_STARTERS={
      dj:{story:["stage-3d","Lineup & Mixtape",[["DJ NOVA","Techno & house"],["Midnight Frequency","58 menit · SoundCloud"],["Neon Warehouse","Jadwal acara · Jakarta"]]],custom:[["cards","Showcase DJ",[["Midnight Frequency","Pilih vinyl atau cassette di bagian DJ"]]],["horizontal","Agenda & Booking",[["Neon Warehouse","Jakarta · 22.00"],["Rooftop Sessions","Bandung · 21.00"]]],["bento","Jadwal & Mixtape",[["Next Gig","Neon Warehouse"],["58m","Vol.3 Set"],["132","BPM Avg"],["3","Kota Tour"],["Midnight Frequency","Dengar di SoundCloud"]]]]},
      dev:{story:["metrics","Fokus Engineering",[["Systems","Web tooling"],["Rust","TypeScript & Go"],["Open Source","Repositori publik"]]],custom:[["flowchart","Arsitektur",[["Web","Antarmuka"],["Edge","Routing"],["API","Validasi"],["DB","Penyimpanan"]]],["horizontal","Projects",[["Nimbus","Monorepo bundler"],["Gotenks UI","Komponen UI"]]],["cards","Tulisan & Newsletter",[["Catatan Engineering","Artikel dan kontak"]]]]},
      yt:{story:["gallery","Episode Terbaru",[["24 Jam Keliling Bandung","Vlog · 12:40"],["Review Kamera","09:15"],["Edit Video di HP","11:02"]]],custom:[["cards","Video Unggulan",[["Video terbaru","Masukkan tautan YouTube di Media"]]],["bento","Merch & Membership",[["Official Merch","Produk channel"],["Fan","15 rb"],["Supporter","49 rb"]]],["cards","Kerja Sama Brand",[["Media Kit","Kontak sponsor"]]]]},
      sm:{story:["bento","Lookbook & Afiliasi",[["Kode Promo","Konten pilihan"],["Reels","Video pendek"],["UGC","Kolaborasi"],["Review","Produk"],["Media Kit","Kontak brand"]]],custom:[["horizontal","Katalog Pilihan",[["Earphone","Rekomendasi"],["Tripod","Perlengkapan konten"]]],["editorial","Paket Kerja Sama",[["Endorse","Video"],["UGC","Konten brand"],["Review","Produk"],["Brief","Kontak"],["HD","9:16"]]],["cards","Kirim Brief",[["Media Kit","Tautan kontak"]]]]},
      gm:{story:["countdown","Live berikutnya",[["KAIZENPLAY","20.00 WIB · YouTube & Discord"],["Komunitas","Gabung Discord"]]],custom:[["horizontal","Jadwal Live & Game",[["Open World","Eksplorasi"],["Co-op","Komunitas"]]],["gallery","Setup & Gear",[["Headset","Gear stream"],["Keyboard","Mekanik"],["Mouse","Ultralight"],["Kode","Promo"]]],["metrics","Statistik Arena",[["20.00","Jadwal live"],["Discord","Komunitas"]]]]},
      apartment:{story:["bento","Temukan Unit",[["Promo weekday","Hubungi pengelola"],["Studio","Stay"],["1BR","Keluarga"],["Transit","Durasi singkat"],["Booking","Kontak"]]],custom:[["cards","Katalog Unit",[["Studio City View","Tambahkan unit dan harga di Apartment"]]],["gallery","Fasilitas & Foto",[["Fasilitas","Wi-Fi"],["Unit","Foto portofolio"],["Lokasi","Akses"]]],["cards","Booking",[["Hubungi pengelola","Cek ketersediaan"]]]]}
    };
    const classicTiles=rows=>rows.map(([title,desc],i)=>({title,desc,color:"#ffffff",img:"",col:i===0?6:3,row:1}));
    const applyClassicContent=()=>{
      const k=$("sk").value,preset=CLASSIC_STARTERS[k];if(!preset)return false;
      const media=[...st.s2Tiles,...st.s3Tiles,...st.customs.flatMap(c=>c.tiles)];
      if(media.some(t=>t.img||t.assetId||t.url)||st.video||st.gallery.length||st.units.length||st.gigs.length||st.nicheFiles.length||st.djLogo||$("djSoundcloud").value.trim()||st.unitPhotos.length||hasUnit()||hasGig()){$("secMsg").textContent="Preset contoh tidak menimpa media atau tautan kotak yang telah diisi. Gunakan pengaturan tampilan saja.";return false;}
      if(!window.confirm("Isi contoh "+k+" akan mengganti teks dan layout section, tanpa mengubah profil atau tautan utama. Lanjutkan?"))return false;
      st.template="";st.surface="";st.buttonShape="";st.sectionShape="";
      const theme=Object.values(OLD_TEMPLATES).find(x=>x[0]===k);
      if(theme){$("slayout").value=theme[1];$("sbg").value=st.bgImg?"none":theme[2];st.accent=theme[6];if(st.plan==="xlv"){$("sglass").value=theme[3];st.glassExplicit=true;}}
      [st.s2Layout,st.s2Title]=preset.story;st.s2Tiles=classicTiles(preset.story[2]);
      st.s3Style="horizontal";st.s3Title=NICHE_S3[k].title;st.s3Tiles=makeTilesFromNicheS3(k);
      const extra=JSON.parse($("classic-studio-"+k).dataset.extraSections);
      st.customs=st.customs.map((c,i)=>{
        const extension=extra[i-preset.custom.length];
        const v=preset.custom[i]||[extension.layout==="horizontal"?"horizontal":extension.layout==="grid"?"bento":"cards",extension.title,extension.items];
        return {preset:v[0],title:v[1],tiles:classicTiles(v[2])};
      });
      st.countdowns={};if(k==="gm"){const now=new Date(),at=new Date(now);at.setUTCHours(13,0,0,0);if(at<=now)at.setUTCDate(at.getUTCDate()+1);st.countdowns.s2=at.toISOString();}
      if(k==="dj"){$("djEnabled").checked=true;$("djTitle").value="Midnight Frequency";$("djVariant").value="vinyl";}
      st.classicNiche=k;return true;
    };
    const updateTemplatePicker=()=>{
      const k=$("sk").value;
      $("oneTapGrid").innerHTML=templateButtons(templatesFor(st.plan,k),st.template,"ot",k)+(st.plan==="free"?"":`<button type="button" class="ot-btn" data-ot="classic-content"><b>Isi contoh klasik</b><small>Layout &amp; teks sesuai niche aktif</small></button><button type="button" class="ot-btn${!st.template?" on":""}" data-ot="legacy"><b>Tema lama</b><small>Palet niche asli</small></button>`+Object.keys(OLD_TEMPLATES).filter(id=>OLD_TEMPLATES[id][0]===k).map(id=>`<button type="button" class="ot-btn" data-ot="${id}"><b>${id.replaceAll("-"," ")}</b><small>Preset lama · niche aktif</small></button>`).join(""));
    };
    $("oneTapGrid").addEventListener("click",e=>{
      const b=e.target.closest("[data-ot]");if(!b||!requireEditor())return;
      if(st.plan==="free"&&!TEMPLATE_COLLECTION.free.some(t=>t[0]===b.dataset.ot))return;
      if(b.dataset.ot==="classic-content"){if(!applyClassicContent())return;}else if(b.dataset.ot==="legacy"){st.template="";st.surface="";st.buttonShape="";st.sectionShape="";}else if(OLD_TEMPLATES[b.dataset.ot]){
        const [niche,flow,bg,glass,s2,s3,accent]=OLD_TEMPLATES[b.dataset.ot];if(niche!==$("sk").value)return;
        st.template="";st.surface="";st.buttonShape="";st.sectionShape="";$("slayout").value=flow;$("sbg").value=bg;if(st.plan==="xlv")$("sglass").value=glass;st.s2Layout=s2.startsWith("lp-")?"bento":s2;st.s3Style=s3.startsWith("lp-")?"cards":s3;st.accent=accent;
      }else{
        const t=templatesFor(st.plan,$("sk").value).find(x=>x[0]===b.dataset.ot);if(!t)return;
        [st.template,,st.surface]=t;$("slayout").value=t[3];st.linkLayout=t[4];$("linkLayout").value=t[4];st.buttonShape=t[2]==="matte"?"square":t[2]==="clay"?"rounded":t[2]==="pastel"?"pill":"";st.sectionShape=t[2]==="matte"?"square":t[2]==="clay"?"round":"soft";st.s2Layout=t[4]==="grid"?"bento":"cards";st.s3Style=st.s2Layout;
        if(t[0].startsWith("xrv-niche-")){st.accent=({dj:"#ff529d",dev:"#74e2b0",yt:"#ff6459",sm:"#9d3b65",gm:"#44eaff",apartment:"#385948"})[$("sk").value];$("sbg").value="none";}
        // Visual preset never inserts content or moves a user-selected video slot.
      }
      if(st.plan==="free"){st.buttonShape="";st.sectionShape="";$("slayout").value="full";}st.layoutExplicit=true;st.sectionVisualExplicit=true;$("studioSurface").value=st.surface;$("buttonShape").value=st.buttonShape;$("sectionShape").value=st.sectionShape;
      updateTemplatePicker();renderSecControls();renderStudio();updateNicheMedia();$("secMsg").textContent=b.dataset.ot==="classic-content"?"Contoh niche diterapkan. Edit teks, foto dan tautan sebelum terbit.":"Template diterapkan. Foto, tautan dan konten tetap utuh.";
    });
    if ($("liveCopyBtn")) {
      $("liveCopyBtn").addEventListener("click", () => {
        const href = $("liveOpenBtn")?.getAttribute("href") || "https://swink.my.id";
        if (navigator.clipboard?.writeText) navigator.clipboard.writeText(href).then(() => { $("liveCopyBtn").textContent = "Tersalin!"; setTimeout(() => { $("liveCopyBtn").textContent = "Salin Link"; }, 1400); });
      });
    }

    if ($("refreshStatsBtn")) {
      $("refreshStatsBtn").addEventListener("click", async () => {
        if (!requireEditor()) return;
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
        if (!requireEditor()) return;
        const slug = $("su").value.toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 24) || "namakamu";
        let doc;
        try {
          if ([st.a&&!st.aKey,st.c&&!st.cKey,st.bgImg&&!st.bgKey, ...activeTileBuckets().flat().map(t=>t.img&&!t.assetId), ...st.gallery.map(g=>g.preview&&!g.assetId), ...[...st.nicheFiles,...allUnitPhotos(),...(st.djLogo?[st.djLogo]:[])].map(r=>!r.assetId)].some(Boolean)) throw new Error("Selesaikan upload melalui Terbitkan terlebih dahulu agar foto bisa dirujuk.");
          doc = buildPageDocV1();
        } catch(error) { $("jsonNote").textContent=error.message; return; }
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
        if (!requireEditor()) return;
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
        apartment: {
          title: "Panduan Panggung Apartment / Property",
          bio: "Temukan katalog unit, fasilitas, galeri dan kontak booking.",
          s2Title: "Profil & Fasilitas",
          steps: ["Layar 1: Profil dan kontak resmi.", "Layar 2: Tipe unit, fasilitas, dan lokasi sesuai informasi yang kamu isi.", "Layar 3: Galeri, brosur, dan kontak booking."]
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
      let guideRequest = 0;
      const renderGuide = (goal) => {
        guideRequest++;
        $("aiAskBtn").disabled = false;
        $("aiSource").textContent = "Panduan lokal · tidak memakai kuota model.";
        $("aiBioOptions").replaceChildren();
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
      $("aiAskBtn").addEventListener("click", async () => {
        if (!requireEditor()) return;
        const request = ++guideRequest, niche = currentGoal;
        $("aiAskBtn").disabled = true;
        $("aiSource").textContent = "Menyiapkan saran…";
        try {
          const response = await fetch("/ai/suggest", {method:"POST",credentials:"same-origin",headers:{"content-type":"application/json"},body:JSON.stringify({niche,goal:$("aiPurpose").value})});
          if (!response.ok) throw new Error("guide_unavailable");
          const result = await response.json();
          if (request !== guideRequest || !canEdit()) return;
          if (!Array.isArray(result.guide?.steps)) throw new Error("invalid_guide");
          $("aiTitle").textContent = String(result.guide.title || "Saran struktur").slice(0,100);
          $("aiSteps").replaceChildren(...result.guide.steps.slice(0,4).map(step=>{const li=document.createElement("li");li.textContent=String(step).slice(0,300);return li;}));
          $("aiSource").textContent = result.guide.source === "rule-based-fallback" ? "Panduan lokal · tidak memakai kuota model." : "Saran model AI · tinjau terlebih dahulu.";
        } catch { if (request === guideRequest) $("aiSource").textContent = "AI sedang tidak tersedia. Panduan lokal tetap bisa dipakai."; }
        finally { if (request === guideRequest) $("aiAskBtn").disabled = false; }
      });
      $("aiBioBtn").addEventListener("click", () => {
        if (!requireEditor()) return;
        const words=$("aiKeywords").value.split(",").map(x=>x.trim()).filter(Boolean).slice(0,3);
        const output=$("aiBioOptions"); output.replaceChildren();
        if(!words.length){$("aiSource").textContent="Isi 1–3 kata kunci tentang kegiatanmu.";return;}
        const list=words.join(" · "), name=$("sn").value.trim().slice(0,40);
        const variants=[`${name ? name+" · " : ""}${list}`,`${words[0]} | ${words.slice(1).join(" · ") || "Temukan tautanku"}`,`${list}. Lihat tautan dan informasi di bawah.`];
        for(const text of variants){const b=document.createElement("button");b.type="button";b.className="cp f";b.textContent=text.slice(0,155);b.addEventListener("click",()=>{if(requireEditor()){$("sb").value=b.textContent;renderStudio();$("secMsg").textContent="Bio pilihan diterapkan ke draft, belum diterbitkan.";}});output.append(b);}
        $("aiSource").textContent="3 opsi lokal · tidak dikirim ke model.";
      });
      aiApplyBtn.addEventListener("click", () => {
        if (!requireEditor()) return;
        const g = GUIDES[currentGoal];
        if (!g) return;
        if ($("sk").value !== currentGoal) { $("secMsg").textContent = "Pilih niche ini di langkah awal Studio sebelum menerapkan struktur."; return; }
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
      if (location.protocol === "https:") { location.href = "/auth/google"; return; }
      const note = document.getElementById("googleNote");
      if (note) {
        note.style.color = "var(--cyan)";
        note.textContent = "Login Google hanya tersedia melalui situs Swink yang menerapkan HTTPS.";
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
        latency: "Rencana · Domain pribadi",
        title: "Domain Sendiri via CNAME (namamu.com)",
        summary: "Pemetaan langsung domain pribadi XRV/XLV direncanakan melalui verifikasi kepemilikan dan sertifikat HTTPS. Saat ini gunakan subdomain Swink langsung atau pengalihan HTTPS dari domainmu sendiri.",
        nodes: ["client", "dns", "edge", "db"],
        edges: ["1", "2", "3"]
      }
    };
    const NODE_INFO = {
      client: "Node 1 (Pengunjung / Kreator): Browser IG/TikTok, HP kelas bawah, atau desktop. Menerima HTML ringan tanpa skrip pelacak iklan.",
      dns: "Node 2 (DNS & SSL Otomatis): Menangani swink.my.id/{slug} serta {slug}.swink.my.id sebagai alamat publik langsung dengan HTTPS. Pemetaan domain pihak ketiga belum tersedia.",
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
      const billDesc = document.getElementById("billDesc");
      dashRoot.querySelectorAll("[data-upgrade]").forEach(b=>b.disabled=true);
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
        const isDeveloper = data.role === "developer";
        let paymentEnabled = false;
        try {
          const capability = await fetch("/api/billing/capabilities", {cache:"no-store"});
          if (capability.ok) paymentEnabled = (await capability.json()).paymentEnabled === true;
        } catch { /* fail closed */ }
        const mode = paymentEnabled ? "CHECKOUT" : "BELUM AKTIF";
        badge.textContent = isDeveloper ? "Developer · XLV permanen" : `swink.${plan}`;
        const devButton = document.getElementById("dashDevBtn");
        const domainPanel = document.getElementById("dashDomainPanel");
        if (domainPanel) domainPanel.hidden = false;
        const directDomain = document.getElementById("dashDirectDomain");
        if (directDomain) directDomain.hidden = !(isDeveloper || plan==="xrv" || plan==="xlv");
        if (devButton) devButton.hidden = !isDeveloper;
        billMode.textContent = isDeveloper ? "Akses operator · tanpa langganan" : `Billing: ${mode}`;
        if (billBadge) billBadge.textContent = isDeveloper ? "Permanen" : mode;
        if (billDesc) billDesc.textContent = isDeveloper ? "Developer mendapatkan fitur XLV permanen tanpa membeli paket." : paymentEnabled ? "Pilih paket. Pembayaran hanya mengaktifkan akses setelah review terverifikasi." : "Pembayaran belum tersedia. Kamu tetap bisa melihat demo dan informasi paket.";
        dashRoot.querySelectorAll("[data-upgrade]").forEach(b=>b.disabled = isDeveloper || !paymentEnabled);
        userLine.innerHTML = `Masuk sebagai <b>${esc(data.user.email)}</b> · Paket aktif: <code>swink.${esc(plan)}</code>${isDeveloper ? " · Developer (permanen)" : ""}`;
        studioBtn.hidden = false;
        studioBtn.querySelector("span").textContent = plan==="xrv"||plan==="xlv" ? "Buka Studio" : "Buka Studio Free";
        logoutBtn.hidden = false;
        panels.hidden = false;
        const history = document.getElementById("billHistory");
        if (history) {
          history.textContent = "Memuat riwayat pembayaran...";
          try {
            const response = await fetch("/api/payments", { credentials:"include", cache:"no-store" });
            const billing = await response.json();
            if (!response.ok || !billing.ok || !Array.isArray(billing.payments)) throw new Error("history_unavailable");
            const labels = {pending:"Menunggu verifikasi",confirmed:"Terverifikasi",rejected:"Ditolak"};
            history.innerHTML = billing.payments.length ? billing.payments.map(p => {
              const receiptLink = p.status === "confirmed" ? '<a class="act-btn" href="/api/payments/'+encodeURIComponent(p.id)+'/receipt" target="_blank" rel="noopener noreferrer">Lihat struk</a>' : "";
              return '<div class="metric-row" style="flex-wrap:wrap;gap:8px"><div><b>swink.'+esc(p.plan)+'</b> · Rp'+Number(p.amount).toLocaleString("id-ID")+'<small style="display:block">'+esc(labels[p.status] || "Status belum diketahui")+' · '+esc(p.submitted_at)+(p.rejection_reason?' · '+esc(p.rejection_reason):'')+'</small></div>'+receiptLink+'</div>';
            }).join("") : '<p class="note">Belum ada transaksi.</p>';
          } catch { history.textContent = "Riwayat belum tersedia. Coba muat ulang."; }
        }

        const list = document.getElementById("dashPagesList");
        const pages = data.pages || [];
        list.innerHTML = pages.length
          ? pages
              .map(
                (p) => `<div class="metric-row" style="flex-wrap:wrap;gap:10px;padding:12px;border-radius:14px;border:1px solid var(--line)">
                  <div><b><a href="https://swink.my.id/${esc(p.slug)}" target="_blank" rel="noopener" style="color:var(--cyan)">swink.my.id/${esc(p.slug)}</a></b>${p.status==="published" && /^[a-z0-9][a-z0-9-]{1,22}[a-z0-9]$/.test(p.slug)?`<small style="display:block"><a href="https://${esc(p.slug)}.swink.my.id/" target="_blank" rel="noopener">${esc(p.slug)}.swink.my.id</a> · alamat gratis</small>`:""}<small style="display:block;color:var(--mut)">Niche: ${esc(p.niche)} · ${Number(p.clicks7d || 0)} klik (7 hari) · ${Number(p.fansCount || 0)} fans</small></div>
                  <div class="act-bar" style="margin:0">
                    <a class="act-btn" href="/api/fans/${esc(p.slug)}/export.csv">${uiIcon(uiIcons.download)} CSV Fans</a>
                    <button type="button" class="act-btn btn-del" data-del-slug="${esc(p.slug)}">Hapus</button>
                  </div>
                </div>`
              )
              .join("")
          : `<p class="note" style="margin:0">Belum ada panggung yang diterbitkan. ${plan==="xrv"||plan==="xlv"?'<a href="/studio">Buka Studio Editor</a>.':'<a href="/studio?plan=free">Buka Studio Free</a> untuk menerbitkan.'}</p>`;

        const draftsPanel=document.getElementById("dashDraftsPanel"),draftList=document.getElementById("dashDraftsList"),draftStatus=document.getElementById("dashDraftsStatus");
        if(draftsPanel&&draftList&&draftStatus){
          draftsPanel.hidden=true;
          if(plan==="xrv"||plan==="xlv"){
            try{
              const cap=await fetch("/api/drafts/_capabilities",{credentials:"include",cache:"no-store"});
              if(cap.ok&&(await cap.json()).enabled===true){
                draftsPanel.hidden=false;
                const r=await fetch("/api/drafts",{credentials:"include",cache:"no-store"}),d=await r.json();
                if(!r.ok||!d.ok)throw new Error("Draf belum tersedia.");
                draftStatus.textContent="";
                draftList.innerHTML=d.drafts.length?d.drafts.map(x=>`<div class="metric-row"><b>${esc(x.slug)} <small>(${esc(x.niche)})</small></b><div class="act-bar"><a class="act-btn" href="/studio?draft=${encodeURIComponent(x.slug)}">Muat di Studio</a><button type="button" class="act-btn btn-del" data-draft-delete="${esc(x.slug)}" data-draft-revision="${esc(x.revision)}">Hapus draf</button></div></div>`).join(""):"<p class='note'>Belum ada draf tersimpan.</p>";
              }
            }catch{draftStatus.textContent="Draf privat belum dapat dimuat.";}
          }
        }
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

    document.getElementById("dashDraftsList")?.addEventListener("click",async e=>{
      const b=e.target.closest("[data-draft-delete]");if(!b||!confirm("Hapus draf privat? Halaman terbit tidak dihapus."))return;
      b.disabled=true;const status=document.getElementById("dashDraftsStatus");
      try{const r=await fetch("/api/drafts/"+encodeURIComponent(b.dataset.draftDelete)+"?revision="+encodeURIComponent(b.dataset.draftRevision),{method:"DELETE",credentials:"include"});
      if(r.ok)await loadDashboard();else status.textContent="Draf berubah atau tidak dapat dihapus. Muat ulang dashboard.";}catch{status.textContent="Server draf belum terhubung.";}finally{b.disabled=false;}
    });
    document.getElementById("dashPagesList")?.addEventListener("click", async (e) => {
      const btn = e.target.closest("[data-del-slug]");
      if (!btn) return;
      const slug = btn.dataset.delSlug;
      if (!slug || !window.confirm(`Hapus panggung swink.my.id/${slug}? Halaman tidak akan tersedia lagi.`)) return;
      btn.disabled = true;
      const status = document.getElementById("dashPageStatus");
      if (status) status.textContent = "Menghapus panggung…";
      try {
        const res = await fetch(`/api/pages/${encodeURIComponent(slug)}`, {method:"DELETE",credentials:"include"});
        if (!res.ok) throw new Error("delete_failed");
        if (status) status.textContent = "Panggung dihapus.";
        await loadDashboard();
      } catch {
        if (status) status.textContent = "Panggung belum berhasil dihapus. Coba lagi.";
        btn.disabled = false;
      }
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
        out.textContent = data.error==="custom_domain_not_available" ? "Domain pribadi belum tersedia. Gunakan alamat Swink." : `Gagal (${res.status}): ${data.error || "periksa paket xrv/xlv dan nama domain"}`;
        return;
      }
      out.textContent = data.status === "active"
        ? `Domain ${data.hostname} AKTIF (CNAME terverifikasi)!`
        : `Status: pending_dns. CNAME terbaca: ${(data.observedCnames || []).join(", ") || "belum ada"}. Arahkan ke ${data.cnameTarget}.`;
      loadDashboard();
    });

    dashRoot.addEventListener("click", async (e) => {
      const up = e.target.closest("[data-upgrade]");
      if (!up || up.disabled) return;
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
        out.textContent = `Berhasil (${data.mode}): paket aktif kini swink.${data.plan} (ref: ${data.ref || "-"}).`;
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
    storyEl.querySelectorAll("[data-sm-step]").forEach((s, i) => {s.classList.toggle("on", i === idx);s.setAttribute("aria-pressed",String(i===idx));});
  };
  smStories.forEach((storyEl) => {
    storyEl.addEventListener("keydown", e => { const step=e.target.closest("[data-sm-step]"); if(step && (e.key==="Enter" || e.key===" ")){e.preventDefault();activateSmFrame(storyEl,Number(step.dataset.smStep));} });
    storyEl.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-sm-idx]");
      if (btn) { activateSmFrame(storyEl, Number(btn.dataset.smIdx)); return; }
      const step = e.target.closest("[data-sm-step]");
      if (step) activateSmFrame(storyEl, Number(step.dataset.smStep));
    });
  });

  if (storySecs.length) {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches || root.classList.contains("lite");
    if (hasStoryCookie() || reduced || typeof IntersectionObserver !== "function") {
      root.classList.add("story-seen");
    } else {
      root.classList.add("story-active");
      let seenCount = 0;
      const secIo = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting && !entry.target.classList.contains("story-in")) {
              entry.target.classList.add("story-in");
              secIo.unobserve(entry.target);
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
            if (storyEl && !root.classList.contains("lite") && !matchMedia("(prefers-reduced-motion: reduce)").matches) activateSmFrame(storyEl, Number(entry.target.dataset.smStep));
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
  // No public QR address or proof form is exposed until the Worker confirms
  // the approved merchant image digest, name, NMID and exact server prices.
  if (document.querySelector("[data-qris-image]")) {
    (async () => {
      const res = await fetch("/api/billing/capabilities",{cache:"no-store"});
      const data = await res.json();
      const m = data.merchant, prices = data.prices;
      if (!res.ok || data.paymentEnabled!==true || !m || typeof m.merchantName!=="string" || typeof m.nmid!=="string" ||
          m.imageUrl!=="/api/billing/merchant/qr.png" || !prices || !["xrv","xlv"].every(p=>Number.isSafeInteger(prices[p])&&prices[p]>0)) return;
      // Verify that the actual image loads before revealing payment steps.
      const qr = new Image(); qr.src = m.imageUrl; await qr.decode();
      document.querySelectorAll("[data-qris-image]").forEach(img=>{img.src=m.imageUrl;img.alt="QRIS merchant "+m.merchantName;img.hidden=false;});
      document.querySelectorAll("[data-qris-merchant]").forEach(el=>{el.textContent="Nama merchant: "+m.merchantName+" · NMID "+m.nmid;el.hidden=false;});
      document.querySelectorAll("[data-qris-state]").forEach(el=>{el.textContent="Aktif";el.classList.add("ok");});
      document.querySelectorAll("[data-qris-amount]").forEach(el=>{el.textContent="Rp"+prices[el.dataset.qrisAmount].toLocaleString("id-ID");});
      document.querySelectorAll("[data-payment-form]").forEach(form=>{form.elements.amount.value=String(prices[form.elements.plan.value]);});
      document.querySelectorAll("[data-qris-placeholder],[data-qris-inactive]").forEach(el=>el.hidden=true);
      document.querySelectorAll("[data-qris-active]").forEach(el=>el.hidden=false);
    })().catch(()=>{}); // fail closed on missing configuration, image or network
  }
  document.querySelectorAll("[data-payment-form]").forEach((form) => {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (form.closest("[data-qris-active]")?.hidden) return;
      const result = form.querySelector("[data-payment-result]");
      const submit = form.querySelector("button[type=submit]");
      if (result) result.textContent = "Mengunggah bukti...";
      if (submit) submit.disabled = true;
      try {
        const file = form.querySelector('input[name="proof"]')?.files?.[0];
        if (!file || file.size > 5 * 1024 * 1024) throw new Error("Bukti wajib JPG, PNG, WEBP, atau PDF maksimal 5 MB.");
        const res = await fetch("/api/payments", { method: "POST", body: new FormData(form) });
        const data = await res.json();
        if(res.status===401)throw new Error("Login Google terlebih dahulu untuk mengirim bukti pembayaran.");
        if(res.status===409)throw new Error("Bukti sudah pernah dikirim. Periksa status pesanan.");
        if (!res.ok) throw new Error(data.error || "Pengiriman gagal.");
        // Billing history is associated with the verified account, never a browser bearer token.
        if (result) result.innerHTML = `Bukti diterima. Status: menunggu konfirmasi manual.<br>ID transaksi: <code>${esc(data.payment_id)}</code><br><a href="/dashboard">Lihat riwayat pembayaran</a>`;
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
