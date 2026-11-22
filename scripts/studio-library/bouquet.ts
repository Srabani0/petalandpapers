/**
 * Generates the Bouquet Builder's papers and trims:
 *  - Korean-style wraps: fanned back sheets with a metallic edge, an optional
 *    inner layer (book page / newspaper / mesh) and crossing front sheets;
 *  - the classic kraft-style cone;
 *  - satin and organza ribbons, the gift tag and a green stem bundle.
 *
 *   npm run studio:library:bouquet
 *
 * Output: public/studio/bouquet/paper/*.webp — every layer shares the
 * 1000×1250 bouquet canvas so they stack without positioning maths.
 */
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { renderStrands, stem, type Strand } from "./chenille";
import { BOUQUET_CANVAS, INNER_PAPERS, RIBBONS, WRAPS } from "../../src/lib/studio/bouquet";

const OUT = path.join(process.cwd(), "public", "studio", "bouquet", "paper");
const { width: W, height: H } = BOUQUET_CANVAS;
const SCALE = 1.2;
const svgOpen = (vw: number, vh: number, k = SCALE) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${vw} ${vh}" width="${Math.round(vw * k)}" height="${Math.round(vh * k)}">`;

const mix = (hex: string, to: string, t: number) => {
  const a = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const b = [1, 3, 5].map((i) => parseInt(to.slice(i, i + 2), 16));
  return "#" + a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, "0")).join("");
};

const TRIM = { gold: ["#e9cf86", "#b88a2e"], silver: ["#f1f1f1", "#a7acb4"], none: null } as const;

function paperDefs(colour: string, trim: keyof typeof TRIM) {
  const t = TRIM[trim];
  return `
  <filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="7" result="n"/>
    <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.07 0"/><feComposite in2="SourceGraphic" operator="in" result="g"/>
    <feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="g"/></feMerge></filter>
  <filter id="shadow" filterUnits="userSpaceOnUse" x="-500" y="-500" width="2500" height="2500"><feDropShadow dx="0" dy="8" stdDeviation="10" flood-color="#2b1d12" flood-opacity="0.2"/></filter>
  <linearGradient id="sheet" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="${mix(colour, "#000000", 0.1)}"/><stop offset="0.35" stop-color="${mix(colour, "#ffffff", 0.25)}"/>
    <stop offset="0.7" stop-color="${colour}"/><stop offset="1" stop-color="${mix(colour, "#000000", 0.16)}"/></linearGradient>
  <linearGradient id="sheetDark" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="${mix(colour, "#000000", 0.22)}"/><stop offset="0.5" stop-color="${mix(colour, "#000000", 0.06)}"/><stop offset="1" stop-color="${mix(colour, "#000000", 0.26)}"/></linearGradient>
  ${t ? `<linearGradient id="trim" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${t[1]}"/><stop offset="0.4" stop-color="${t[0]}"/><stop offset="0.6" stop-color="${t[0]}"/><stop offset="1" stop-color="${t[1]}"/></linearGradient>` : ""}`;
}

/** One tall sheet of wrapping paper, rotated around the bouquet's base, with an optional metallic top edge. */
function sheet(angle: number, w: number, h: number, trim: boolean, dark = false, curl = 0) {
  const x = 500 - w / 2;
  const y = 1170 - h;
  const r = w * 0.18;
  const top = `M${x} ${y + r} Q${x} ${y} ${x + r} ${y + curl} L${x + w - r} ${y - curl} Q${x + w} ${y} ${x + w} ${y + r}`;
  const body = `${top} L${500 + w * 0.08} 1170 L${500 - w * 0.08} 1170 Z`;
  const edge = trim ? `<path d="${top}" fill="none" stroke="url(#trim)" stroke-width="13" stroke-linecap="round"/>` : "";
  return `<g transform="rotate(${angle} 500 1170)"><path d="${body}" fill="url(#${dark ? "sheetDark" : "sheet"})" filter="url(#grain)"/>${edge}</g>`;
}

/** Korean wrap — back: six fanned sheets behind the flowers. */
function koreanBack(colour: string, trim: keyof typeof TRIM) {
  const t = trim !== "none";
  const angles = [-31, 31, -19, 19, -7, 7];
  return `${svgOpen(W, H)}<defs>${paperDefs(colour, trim)}</defs><g filter="url(#shadow)">${angles
    .map((a, i) => sheet(a, 330, 980 - Math.abs(a) * 3, t, i < 2, (i % 2 ? 1 : -1) * 12))
    .join("")}</g></svg>`;
}

/** Korean wrap — front: two crossing sheets and a centre fold, hiding the stems. */
function koreanFront(colour: string, trim: keyof typeof TRIM) {
  const t = TRIM[trim];
  const edge = (d: string) => (t ? `<path d="${d}" fill="none" stroke="url(#trim)" stroke-width="12" stroke-linecap="round"/>` : "");
  const leftTop = "M90 690 Q260 640 430 700 Q520 735 590 790";
  const rightTop = "M910 690 Q740 640 570 700 Q480 735 410 790";
  return `${svgOpen(W, H)}<defs>${paperDefs(colour, trim)}</defs><g filter="url(#shadow)">
    <path d="M500 1240 L410 790 Q480 735 570 700 Q740 640 910 690 L560 1245 Z" fill="url(#sheetDark)" filter="url(#grain)"/>${edge(rightTop)}
    <path d="M520 1245 L90 690 Q260 640 430 700 Q520 735 590 790 L470 1245 Z" fill="url(#sheet)" filter="url(#grain)"/>${edge(leftTop)}
    <path d="M500 1245 L440 900 Q500 870 560 900 Z" fill="${mix(colour, "#000000", 0.12)}" opacity="0.6"/>
  </g></svg>`;
}

/** Inner layer shown between the back sheets and the flowers. */
function inner(kind: string) {
  const shape = "M500 1120 L150 380 Q170 250 330 215 Q500 185 670 215 Q830 250 850 380 Z";
  let fill = "";
  let deco = "";
  if (kind === "book" || kind === "news") {
    const paper = kind === "book" ? "#f6efdf" : "#ecebe6";
    fill = paper;
    // Rows of "text": short grey dashes of varying length.
    let d = "";
    let seed = kind === "book" ? 3 : 9;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let y = 250; y < 1050; y += kind === "book" ? 17 : 14) {
      const cols = kind === "news" ? [[180, 480], [520, 820]] : [[170, 830]];
      for (const [a, b] of cols) {
        let x = a + rnd() * 10;
        while (x < b - 20) {
          const len = 14 + rnd() * 52;
          d += `M${x.toFixed(0)} ${y}h${Math.min(len, b - x).toFixed(0)}`;
          x += len + 7;
        }
      }
    }
    deco = `<path d="${d}" stroke="${kind === "book" ? "#7d6d58" : "#5e5e5e"}" stroke-opacity="0.45" stroke-width="${kind === "book" ? 3.2 : 2.6}"/>`;
    if (kind === "news") deco += `<rect x="180" y="230" width="640" height="36" fill="#3d3d3d" opacity="0.55"/>`;
  } else if (kind === "mesh") {
    fill = "none";
    let d = "";
    for (let i = -900; i < 900; i += 26) d += `M${500 + i} 150l700 1000M${500 + i} 150l-700 1000`;
    deco = `<path d="${d}" stroke="#ffffff" stroke-opacity="0.85" stroke-width="3"/>`;
  }
  return `${svgOpen(W, H)}<defs><clipPath id="c"><path d="${shape}"/></clipPath>
    <filter id="s" filterUnits="userSpaceOnUse" x="-500" y="-500" width="2500" height="2500"><feDropShadow dx="0" dy="5" stdDeviation="7" flood-color="#2b1d12" flood-opacity="0.18"/></filter></defs>
    <g filter="url(#s)"><g clip-path="url(#c)"><path d="${shape}" fill="${fill}"/>${deco}</g></g></svg>`;
}

/** Classic cone (kraft-style) — back. */
function classicBack(colour: string) {
  return `${svgOpen(W, H)}<defs>${paperDefs(colour, "none")}</defs><g filter="url(#shadow)">
    <path d="M500 1225 L70 330 Q90 250 190 205 Q300 160 380 180 Z" fill="url(#sheet)" filter="url(#grain)"/>
    <path d="M500 1225 L930 330 Q910 250 810 205 Q700 160 620 180 Z" fill="url(#sheetDark)" filter="url(#grain)"/>
    <path d="M500 1225 L250 240 Q370 150 500 140 Q630 150 750 240 Z" fill="url(#sheet)" filter="url(#grain)"/></g>
    <path d="M500 1170 L170 560 Q500 470 830 560 Z" fill="${mix(colour, "#000000", 0.28)}"/></svg>`;
}

/** Classic cone — front. */
function classicFront(colour: string) {
  const fold = mix(colour, "#ffffff", 0.35);
  return `${svgOpen(W, H)}<defs>${paperDefs(colour, "none")}</defs><g filter="url(#shadow)">
    <path d="M478 1236 L880 690 Q800 640 700 640 Q590 650 460 712 Z" fill="url(#sheetDark)" filter="url(#grain)"/>
    <path d="M880 690 Q800 640 700 640 Q590 650 460 712 Q600 668 700 668 Q790 668 880 690 Z" fill="${fold}" opacity="0.8"/>
    <path d="M532 1240 L500 1240 L110 680 Q210 630 320 632 Q450 640 600 730 Z" fill="url(#sheet)" filter="url(#grain)"/>
    <path d="M110 680 Q210 630 320 632 Q450 640 600 730 Q450 670 320 660 Q210 656 110 680 Z" fill="${fold}" opacity="0.85"/></g></svg>`;
}

/** Satin bow (or sheer organza) with two loops, a knot and long tails. */
function ribbon(colour: string, sheer: boolean) {
  const hi = mix(colour, "#ffffff", 0.45);
  const lo = mix(colour, "#000000", 0.28);
  const op = sheer ? ' fill-opacity="0.62"' : "";
  const edge = sheer ? ` stroke="${lo}" stroke-width="3" stroke-opacity="0.7"` : "";
  return `${svgOpen(460, 460)}<defs>
    <linearGradient id="s" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${hi}"/><stop offset="0.45" stop-color="${colour}"/><stop offset="1" stop-color="${lo}"/></linearGradient>
    <linearGradient id="t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${lo}"/><stop offset="0.5" stop-color="${colour}"/><stop offset="1" stop-color="${hi}"/></linearGradient>
    <filter id="d" filterUnits="userSpaceOnUse" x="-100" y="-100" width="700" height="700"><feDropShadow dx="0" dy="4" stdDeviation="5" flood-color="#2b1d12" flood-opacity="0.28"/></filter></defs>
  <g filter="url(#d)">
    <path d="M210 160 Q170 300 120 440 L165 425 L190 455 Q225 300 225 175 Z" fill="url(#t)"${op}${edge}/>
    <path d="M240 160 Q290 300 340 432 L298 420 L278 452 Q240 300 225 175 Z" fill="url(#t)"${op}${edge}/>
    <path d="M215 150 C150 50 30 30 22 110 C15 180 125 205 215 172 Z" fill="url(#s)"${op}${edge}/>
    <path d="M235 150 C300 50 420 30 428 110 C435 180 325 205 235 172 Z" fill="url(#s)"${op}${edge}/>
    <path d="M70 100 C110 80 165 110 200 150" stroke="${hi}" stroke-opacity="0.6" stroke-width="5" fill="none" stroke-linecap="round"/>
    <rect x="192" y="128" width="66" height="60" rx="18" fill="url(#s)"/>
  </g></svg>`;
}

function tag() {
  return `${svgOpen(300, 380)}<defs>
    <filter id="g"><feTurbulence type="fractalNoise" baseFrequency="1.2" numOctaves="2" seed="3"/><feColorMatrix type="matrix" values="0 0 0 0 0.35  0 0 0 0 0.22  0 0 0 0 0.1  0 0 0 0.16 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>
    <filter id="d" filterUnits="userSpaceOnUse" x="-100" y="-100" width="500" height="600"><feDropShadow dx="2" dy="5" stdDeviation="5" flood-color="#2b1d12" flood-opacity="0.3"/></filter></defs>
  <path d="M150 0 C150 30 150 40 150 58" stroke="#8a6a4a" stroke-width="3" fill="none"/>
  <g filter="url(#d)">
    <path d="M60 40 L240 40 L285 85 L285 360 Q285 375 270 375 L30 375 Q15 375 15 360 L15 85 Z" fill="#d9b78f"/>
    <path d="M60 40 L240 40 L285 85 L285 360 Q285 375 270 375 L30 375 Q15 375 15 360 L15 85 Z" fill="#000" filter="url(#g)"/>
    <path d="M28 92 L272 92 L272 362 L28 362 Z" fill="none" stroke="#fff8ee" stroke-opacity="0.65" stroke-width="2" stroke-dasharray="7 6"/>
  </g>
  <circle cx="150" cy="64" r="11" fill="#fdf8f0" stroke="#b08860" stroke-width="3"/></svg>`;
}

function stems() {
  const strands: Strand[] = [];
  for (let i = 0; i < 13; i++) {
    const x = 90 + i * 68;
    const y = 60 + Math.abs(6 - i) * 16;
    strands.push({ pts: stem([500 + (i - 6) * 5, 980], [x, y], (i - 6) * 6), color: i % 3 ? "#4f9a37" : "#3f8a2c", r: 11 });
  }
  return `${svgOpen(1000, 1000, 0.72)}${renderStrands(strands, 42)}</svg>`;
}

async function write(name: string, svg: string) {
  const buf = await sharp(Buffer.from(svg)).webp({ quality: 84, alphaQuality: 90, effort: 5 }).toBuffer();
  fs.writeFileSync(path.join(OUT, `${name}.webp`), buf);
  return buf.length;
}

async function main() {
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(OUT, { recursive: true });
  let bytes = 0;
  for (const w of WRAPS) {
    if (w.style === "korean") {
      bytes += await write(`back-${w.id}`, koreanBack(w.colour, w.trim));
      bytes += await write(`front-${w.id}`, koreanFront(w.colour, w.trim));
    } else {
      bytes += await write(`back-${w.id}`, classicBack(w.colour));
      bytes += await write(`front-${w.id}`, classicFront(w.colour));
    }
  }
  for (const p of INNER_PAPERS) if (p.id !== "none") bytes += await write(`inner-${p.id}`, inner(p.id));
  for (const r of RIBBONS) bytes += await write(`ribbon-${r.id}`, ribbon(r.colour, r.sheer));
  bytes += await write("tag", tag());
  bytes += await write("stems", stems());
  console.log(`✓ bouquet papers · ${(bytes / 1024).toFixed(0)} KB`);
}

main();
