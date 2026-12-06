import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const outDir = resolve(dirname(fileURLToPath(import.meta.url)), "..", "src", "assets");
mkdirSync(outDir, { recursive: true });

const wrap = (defs, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500" width="800" height="500">
<defs>
  <radialGradient id="bg" cx="50%" cy="40%" r="70%"><stop offset="0%" stop-color="#190e38"/><stop offset="100%" stop-color="#090617"/></radialGradient>
  <radialGradient id="glP" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#ff3e8a" stop-opacity=".55"/><stop offset="100%" stop-color="#ff3e8a" stop-opacity="0"/></radialGradient>
  <radialGradient id="glC" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#22d3ee" stop-opacity=".48"/><stop offset="100%" stop-color="#22d3ee" stop-opacity="0"/></radialGradient>
  <radialGradient id="glV" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#8b5cf6" stop-opacity=".5"/><stop offset="100%" stop-color="#8b5cf6" stop-opacity="0"/></radialGradient>
  <linearGradient id="glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ffffff" stop-opacity=".22"/><stop offset="100%" stop-color="#ffffff" stop-opacity=".04"/></linearGradient>
  <linearGradient id="neon" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ff3e8a"/><stop offset="52%" stop-color="#8b5cf6"/><stop offset="100%" stop-color="#22d3ee"/></linearGradient>
  <linearGradient id="mint" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#34d399"/><stop offset="100%" stop-color="#22d3ee"/></linearGradient>
  <linearGradient id="amber" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fbbf24"/><stop offset="100%" stop-color="#ff3e8a"/></linearGradient>
  <filter id="sh"><feDropShadow dx="0" dy="18" stdDeviation="16" flood-color="#000" flood-opacity=".55"/></filter>
  ${defs}
</defs>
<rect width="800" height="500" rx="24" fill="url(#bg)"/>
${body}
</svg>`;

const phoneShell = (x, y, w, h, inner) => `
<g filter="url(#sh)">
  <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="30" fill="#0d0920" stroke="url(#neon)" stroke-opacity=".55" stroke-width="2.2"/>
  <rect x="${x + 10}" y="${y + 10}" width="${w - 20}" height="${h - 20}" rx="22" fill="#120d29"/>
  <rect x="${x + w / 2 - 28}" y="${y + 18}" width="56" height="6" rx="3" fill="#ffffff" fill-opacity=".22"/>
  ${inner}
</g>`;

// STORY 1: Evolusi Panggung (4 stop-motion frames)
const s1f1 = wrap(
  "",
  `<circle cx="400" cy="250" r="210" fill="url(#glV)" opacity=".45"/>
  ${phoneShell(
    300, 56, 200, 388,
    `<circle cx="400" cy="128" r="28" fill="#2a2640"/>
     <rect x="352" y="168" width="96" height="10" rx="5" fill="#464163"/>
     <rect x="330" y="204" width="140" height="36" rx="18" fill="#231f3a" stroke="#474166" stroke-width="1.2"/>
     <rect x="330" y="252" width="140" height="36" rx="18" fill="#231f3a" stroke="#474166" stroke-width="1.2"/>
     <rect x="330" y="300" width="140" height="36" rx="18" fill="#231f3a" stroke="#474166" stroke-width="1.2"/>
     <rect x="330" y="348" width="140" height="36" rx="18" fill="#231f3a" stroke="#474166" stroke-width="1.2"/>`
  )}`
);

const s1f2 = wrap(
  "",
  `<circle cx="290" cy="180" r="210" fill="url(#glP)"/><circle cx="520" cy="310" r="210" fill="url(#glC)"/>
  ${phoneShell(
    300, 56, 200, 388,
    `<rect x="310" y="66" width="180" height="72" rx="18" fill="url(#neon)" opacity=".55"/>
     <circle cx="400" cy="134" r="28" fill="#ff3e8a" stroke="#fff" stroke-width="3"/>
     <rect x="328" y="182" width="144" height="34" rx="17" fill="url(#neon)"/>
     <rect x="328" y="228" width="68" height="72" rx="14" fill="url(#glass)" stroke="#ff7eb3" stroke-width="1.5"/>
     <rect x="404" y="228" width="68" height="72" rx="14" fill="url(#glass)" stroke="#67e8f9" stroke-width="1.5"/>
     <rect x="328" y="310" width="144" height="74" rx="14" fill="url(#glass)" stroke="#c084fc" stroke-width="1.5"/>`
  )}
  <g filter="url(#sh)">
    <rect x="130" y="138" width="136" height="84" rx="18" fill="url(#glass)" stroke="#ff3e8a" stroke-width="2" transform="rotate(-8 198 180)"/>
    <rect x="536" y="124" width="136" height="84" rx="18" fill="url(#glass)" stroke="#22d3ee" stroke-width="2" transform="rotate(7 604 166)"/>
    <rect x="148" y="286" width="124" height="76" rx="18" fill="url(#glass)" stroke="#8b5cf6" stroke-width="2" transform="rotate(6 210 324)"/>
    <rect x="528" y="290" width="136" height="82" rx="18" fill="url(#glass)" stroke="#34d399" stroke-width="2" transform="rotate(-6 596 331)"/>
  </g>`
);

const s1f3 = wrap(
  "",
  `<circle cx="400" cy="240" r="260" fill="url(#glV)"/><circle cx="190" cy="160" r="180" fill="url(#glP)"/><circle cx="620" cy="340" r="180" fill="url(#glC)"/>
  ${phoneShell(
    315, 72, 170, 356,
    `<rect x="325" y="82" width="150" height="64" rx="16" fill="url(#neon)" opacity=".7"/>
     <circle cx="400" cy="144" r="24" fill="#22d3ee" stroke="#fff" stroke-width="3"/>
     <rect x="338" y="186" width="124" height="28" rx="14" fill="url(#neon)"/>
     <rect x="338" y="224" width="124" height="76" rx="14" fill="url(#glass)" stroke="#fff" stroke-opacity=".3"/>
     <rect x="338" y="310" width="58" height="58" rx="12" fill="url(#glass)" stroke="#ff7eb3"/>
     <rect x="404" y="310" width="58" height="58" rx="12" fill="url(#glass)" stroke="#67e8f9"/>`
  )}
  <!-- DJ Vinyl -->
  <g transform="translate(150 130)" filter="url(#sh)">
    <circle cx="0" cy="0" r="54" fill="#14111c" stroke="#ff3e8a" stroke-width="2.5"/>
    <circle cx="0" cy="0" r="38" fill="none" stroke="#ffffff" stroke-opacity=".18" stroke-dasharray="18 10"/>
    <circle cx="0" cy="0" r="18" fill="#ff3e8a"/><circle cx="0" cy="0" r="5" fill="#090617"/>
  </g>
  <!-- Dev Code Cube -->
  <g transform="translate(650 132)" filter="url(#sh)">
    <rect x="-52" y="-44" width="104" height="88" rx="18" fill="url(#glass)" stroke="#34d399" stroke-width="2.2"/>
    <path d="M-22 -12L-36 0l14 12M22 -12L36 0L22 12M-6 18L6 -18" stroke="#6ee7b7" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
  </g>
  <!-- YouTube Play Prism -->
  <g transform="translate(144 344)" filter="url(#sh)">
    <rect x="-58" y="-38" width="116" height="76" rx="18" fill="url(#amber)" fill-opacity=".28" stroke="#fbbf24" stroke-width="2.2"/>
    <polygon points="-10,-16 20,0 -10,16" fill="#fff"/>
  </g>
  <!-- Gaming Crystal -->
  <g transform="translate(654 344)" filter="url(#sh)">
    <rect x="-56" y="-40" width="112" height="80" rx="18" fill="url(#glass)" stroke="#22d3ee" stroke-width="2.2"/>
    <path d="M-24 0h16M-16 -8v16" stroke="#67e8f9" stroke-width="4" stroke-linecap="round"/>
    <circle cx="16" cy="-6" r="5" fill="#ff3e8a"/><circle cx="28" cy="6" r="5" fill="#fbbf24"/>
  </g>
  <!-- TikTok/IG Ring -->
  <g transform="translate(400 36)" filter="url(#sh)">
    <circle cx="0" cy="0" r="24" fill="url(#neon)" opacity=".9"/>
    <circle cx="0" cy="0" r="12" fill="#0d0920"/>
  </g>`
);

const s1f4 = wrap(
  "",
  `<circle cx="400" cy="250" r="290" fill="url(#glP)" opacity=".65"/><circle cx="400" cy="250" r="210" fill="url(#glC)" opacity=".55"/>
  <ellipse cx="400" cy="448" rx="220" ry="22" fill="#22d3ee" opacity=".2"/>
  ${phoneShell(
    280, 42, 240, 416,
    `<rect x="290" y="52" width="220" height="86" rx="20" fill="url(#neon)"/>
     <circle cx="400" cy="136" r="32" fill="#0d0920" stroke="#fff" stroke-width="3.5"/>
     <circle cx="400" cy="136" r="22" fill="url(#mint)"/>
     <rect x="336" y="178" width="128" height="12" rx="6" fill="#fff"/>
     <rect x="314" y="202" width="172" height="32" rx="16" fill="url(#neon)"/>
     <rect x="314" y="244" width="108" height="92" rx="16" fill="url(#glass)" stroke="#ff7eb3" stroke-width="1.8"/>
     <rect x="430" y="244" width="56" height="42" rx="12" fill="url(#glass)" stroke="#67e8f9" stroke-width="1.6"/>
     <rect x="430" y="294" width="56" height="42" rx="12" fill="url(#glass)" stroke="#fde047" stroke-width="1.6"/>
     <rect x="314" y="346" width="172" height="46" rx="14" fill="url(#mint)" fill-opacity=".28" stroke="#34d399" stroke-width="1.6"/>
     <circle cx="348" cy="369" r="10" fill="#34d399"/><rect x="368" y="363" width="96" height="12" rx="6" fill="#fff" fill-opacity=".78"/>`
  )}`
);

// STORY 2: Studio Multi-Perangkat, Drag-and-Drop & QR Publish (3 stop-motion frames)
const s2f1 = wrap(
  "",
  `<circle cx="220" cy="240" r="200" fill="url(#glC)"/><circle cx="580" cy="260" r="200" fill="url(#glV)"/>
  <!-- Desktop Studio Monitor -->
  <g filter="url(#sh)">
    <rect x="190" y="84" width="440" height="278" rx="22" fill="#0d0920" stroke="url(#neon)" stroke-width="2.2"/>
    <rect x="206" y="100" width="408" height="246" rx="14" fill="#140e2d"/>
    <rect x="370" y="362" width="80" height="28" rx="6" fill="#231c42"/><rect x="330" y="388" width="160" height="10" rx="5" fill="#372d66"/>
    <!-- Streaming Linktree pills flowing in -->
    <rect x="64" y="148" width="150" height="30" rx="15" fill="url(#mint)"/>
    <rect x="44" y="194" width="170" height="30" rx="15" fill="url(#neon)"/>
    <rect x="74" y="240" width="140" height="30" rx="15" fill="url(#amber)"/>
    <rect x="230" y="128" width="150" height="28" rx="12" fill="url(#glass)" stroke="#34d399"/>
    <rect x="230" y="168" width="150" height="28" rx="12" fill="url(#glass)" stroke="#ff3e8a"/>
    <rect x="230" y="208" width="150" height="28" rx="12" fill="url(#glass)" stroke="#22d3ee"/>
    <rect x="406" y="128" width="184" height="190" rx="16" fill="url(#glass)" stroke="#8b5cf6" stroke-width="1.6"/>
  </g>`
);

const s2f2 = wrap(
  "",
  `<circle cx="400" cy="240" r="240" fill="url(#glP)"/><circle cx="620" cy="300" r="180" fill="url(#glC)"/>
  <g filter="url(#sh)">
    <rect x="140" y="76" width="420" height="286" rx="22" fill="#0d0920" stroke="url(#neon)" stroke-width="2.2"/>
    <rect x="156" y="92" width="388" height="254" rx="14" fill="#140e2d"/>
    <!-- 6x3 Canvas Grid with lifted dragged tile -->
    <rect x="176" y="114" width="196" height="104" rx="14" fill="url(#neon)" fill-opacity=".35" stroke="#ff3e8a" stroke-width="2" transform="translate(-8 -10) rotate(-2 274 166)"/>
    <rect x="386" y="114" width="138" height="104" rx="14" fill="url(#glass)" stroke="#22d3ee" stroke-width="1.8"/>
    <rect x="176" y="232" width="132" height="92" rx="14" fill="url(#glass)" stroke="#34d399" stroke-width="1.8"/>
    <rect x="322" y="232" width="202" height="92" rx="14" fill="url(#glass)" stroke="#c084fc" stroke-width="1.8"/>
  </g>
  ${phoneShell(
    522, 134, 156, 304,
    `<rect x="532" y="144" width="136" height="58" rx="14" fill="url(#neon)"/>
     <circle cx="600" cy="198" r="20" fill="#22d3ee" stroke="#fff" stroke-width="2.5"/>
     <rect x="542" y="230" width="116" height="26" rx="13" fill="url(#neon)"/>
     <rect x="542" y="266" width="116" height="68" rx="12" fill="url(#glass)" stroke="#ff7eb3"/>
     <rect x="542" y="344" width="54" height="52" rx="10" fill="url(#glass)" stroke="#34d399"/>
     <rect x="604" y="344" width="54" height="52" rx="10" fill="url(#glass)" stroke="#67e8f9"/>`
  )}`
);

const s2f3 = wrap(
  "",
  `<circle cx="300" cy="250" r="220" fill="url(#glC)"/><circle cx="550" cy="220" r="200" fill="url(#glP)"/>
  ${phoneShell(
    180, 68, 188, 364,
    `<rect x="190" y="78" width="168" height="68" rx="16" fill="url(#neon)"/>
     <circle cx="274" cy="144" r="26" fill="#ff3e8a" stroke="#fff" stroke-width="3"/>
     <rect x="204" y="186" width="140" height="30" rx="15" fill="url(#mint)"/>
     <rect x="204" y="226" width="140" height="82" rx="14" fill="url(#glass)" stroke="#67e8f9"/>
     <rect x="204" y="318" width="140" height="72" rx="14" fill="url(#glass)" stroke="#ff7eb3"/>`
  )}
  <!-- Floating 3D QR Code Card -->
  <g transform="translate(442 120)" filter="url(#sh)">
    <rect x="0" y="0" width="212" height="212" rx="26" fill="#ffffff" stroke="url(#neon)" stroke-width="4"/>
    <rect x="24" y="24" width="48" height="48" rx="8" fill="#0d0920"/><rect x="34" y="34" width="28" height="28" rx="4" fill="#fff"/><rect x="42" y="42" width="12" height="12" rx="2" fill="#ff3e8a"/>
    <rect x="140" y="24" width="48" height="48" rx="8" fill="#0d0920"/><rect x="150" y="34" width="28" height="28" rx="4" fill="#fff"/><rect x="158" y="42" width="12" height="12" rx="2" fill="#22d3ee"/>
    <rect x="24" y="140" width="48" height="48" rx="8" fill="#0d0920"/><rect x="34" y="150" width="28" height="28" rx="4" fill="#fff"/><rect x="42" y="158" width="12" height="12" rx="2" fill="#8b5cf6"/>
    <rect x="90" y="34" width="18" height="18" rx="4" fill="#0d0920"/><rect x="90" y="70" width="32" height="18" rx="4" fill="#8b5cf6"/>
    <rect x="90" y="102" width="18" height="34" rx="4" fill="#0d0920"/><rect x="122" y="102" width="32" height="18" rx="4" fill="#ff3e8a"/>
    <rect x="140" y="140" width="46" height="18" rx="4" fill="#0d0920"/><rect x="90" y="158" width="36" height="28" rx="4" fill="#22d3ee"/>
    <rect x="140" y="170" width="46" height="18" rx="4" fill="#0d0920"/>
  </g>
  <rect x="452" y="354" width="192" height="40" rx="20" fill="url(#neon)" filter="url(#sh)"/>`
);

// STORY 3: Monetisasi QRIS, Kecepatan <100 KB & Kepemilikan Data (3 stop-motion frames)
const s3f1 = wrap(
  "",
  `<circle cx="400" cy="250" r="240" fill="url(#glP)"/><circle cx="580" cy="180" r="170" fill="url(#glC)"/>
  <!-- Floating Pedestal -->
  <ellipse cx="400" cy="404" rx="210" ry="34" fill="url(#glass)" stroke="url(#neon)" stroke-width="2"/>
  <!-- Concert Ticket -->
  <g transform="translate(154 166) rotate(-10)" filter="url(#sh)">
    <rect x="0" y="0" width="188" height="106" rx="18" fill="url(#amber)" fill-opacity=".3" stroke="#fbbf24" stroke-width="2.2"/>
    <circle cx="0" cy="53" r="14" fill="#0c081f"/><circle cx="188" cy="53" r="14" fill="#0c081f"/>
    <rect x="28" y="30" width="90" height="14" rx="7" fill="#fff"/><rect x="28" y="56" width="128" height="10" rx="5" fill="#fde68a"/>
  </g>
  <!-- QRIS Tip Card -->
  <g transform="translate(310 112)" filter="url(#sh)">
    <rect x="0" y="0" width="196" height="236" rx="24" fill="url(#glass)" stroke="#22d3ee" stroke-width="2.5"/>
    <rect x="34" y="34" width="128" height="128" rx="16" fill="#fff"/>
    <rect x="48" y="48" width="38" height="38" rx="6" fill="#0d0920"/><rect x="110" y="48" width="38" height="38" rx="6" fill="#ff3e8a"/>
    <rect x="48" y="110" width="38" height="38" rx="6" fill="#8b5cf6"/><rect x="110" y="110" width="38" height="38" rx="6" fill="#22d3ee"/>
    <rect x="44" y="184" width="108" height="24" rx="12" fill="url(#mint)"/>
  </g>
  <!-- Brand Media Kit -->
  <g transform="translate(490 198) rotate(9)" filter="url(#sh)">
    <rect x="0" y="0" width="174" height="122" rx="18" fill="url(#glass)" stroke="#c084fc" stroke-width="2.2"/>
    <rect x="22" y="24" width="54" height="54" rx="12" fill="url(#neon)"/><rect x="88" y="30" width="64" height="12" rx="6" fill="#fff"/>
    <rect x="88" y="52" width="48" height="10" rx="5" fill="#e9d5ff"/><rect x="22" y="92" width="130" height="10" rx="5" fill="#22d3ee"/>
  </g>`
);

const s3f2 = wrap(
  "",
  `<circle cx="460" cy="250" r="250" fill="url(#glC)"/><circle cx="240" cy="250" r="210" fill="url(#glP)"/>
  <!-- Speed Trails -->
  <rect x="64" y="176" width="240" height="10" rx="5" fill="url(#neon)" opacity=".85"/>
  <rect x="36" y="244" width="280" height="14" rx="7" fill="url(#mint)"/>
  <rect x="92" y="314" width="210" height="10" rx="5" fill="url(#amber)" opacity=".85"/>
  <!-- Aerodynamic 3D Speed Prism -->
  <g transform="translate(460 250)" filter="url(#sh)">
    <polygon points="-140,-92 170,0 -140,92 -90,0" fill="url(#glass)" stroke="#22d3ee" stroke-width="3"/>
    <polygon points="-90,-48 120,0 -90,48 -60,0" fill="url(#neon)" fill-opacity=".68"/>
    <circle cx="-18" cy="0" r="22" fill="#fff" opacity=".92"/>
  </g>`
);

const s3f3 = wrap(
  "",
  `<circle cx="400" cy="250" r="250" fill="url(#glC)" opacity=".7"/><circle cx="400" cy="250" r="170" fill="url(#glV)"/>
  <!-- Crystalline JSON Data Vault + Shield -->
  <g transform="translate(400 248)" filter="url(#sh)">
    <polygon points="0,-156 144,-78 144,78 0,156 -144,78 -144,-78" fill="url(#glass)" stroke="#34d399" stroke-width="2.8"/>
    <polygon points="0,-156 144,-78 0,0 -144,-78" fill="#34d399" fill-opacity=".18"/>
    <polygon points="0,0 144,-78 144,78 0,156" fill="#22d3ee" fill-opacity=".16"/>
    <!-- Modular JSON blocks packed cleanly inside -->
    <rect x="-78" y="-32" width="156" height="24" rx="8" fill="#0d0920" stroke="#6ee7b7" stroke-width="1.8"/>
    <rect x="-78" y="4" width="110" height="24" rx="8" fill="#0d0920" stroke="#67e8f9" stroke-width="1.8"/>
    <rect x="-78" y="40" width="134" height="24" rx="8" fill="#0d0920" stroke="#ff7eb3" stroke-width="1.8"/>
    <!-- Geometric Shield Badge -->
    <path d="M98 22l44 18v34c0 30-19 52-44 62-25-10-44-32-44-62V40l44-18Z" fill="url(#mint)" fill-opacity=".92" stroke="#ecfdf5" stroke-width="2.5"/>
    <path d="M82 78l12 12 22-24" fill="none" stroke="#06281e" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
  </g>`
);

const files = {
  "story1-f1.svg": s1f1,
  "story1-f2.svg": s1f2,
  "story1-f3.svg": s1f3,
  "story1-f4.svg": s1f4,
  "story2-f1.svg": s2f1,
  "story2-f2.svg": s2f2,
  "story2-f3.svg": s2f3,
  "story3-f1.svg": s3f1,
  "story3-f2.svg": s3f2,
  "story3-f3.svg": s3f3
};

for (const [name, svg] of Object.entries(files)) {
  writeFileSync(join(outDir, name), svg, "utf8");
}
console.log(`Generated ${Object.keys(files).length} stop-motion SVG frames in ${outDir}`);
