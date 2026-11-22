/**
 * Generates the Bouquet Builder's papers and trims, modelled on real
 * Korean-style handmade bouquets:
 *  - every wrap sheet is a rolled cone whose open mouth shows its inside
 *    (with a gold/silver edge), fanned from the point where the bouquet is
 *    gathered; a back tier behind the flowers and a front tier over them;
 *  - a gathered "skirt" of paper below the tie;
 *  - inner layers (book pages, newspaper, waffle mesh) standing behind the
 *    flowers;
 *  - satin and organza bows tied at the gather, with long tails;
 *  - a kraft gift tag on a string.
 *
 *   npm run studio:library:bouquet
 *
 * Output: public/studio/bouquet/paper/*.webp. The wrap, inner and ribbon
 * layers share the 1000×1250 bouquet canvas (gathered at GATHER), so they
 * stack without positioning maths.
 */
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { BOUQUET_CANVAS, BOUQUET_GATHER, BOUQUET_TAG as TAG, INNER_PAPERS, RIBBONS, WRAPS } from "../../src/lib/studio/bouquet";

const OUT = path.join(process.cwd(), "public", "studio", "bouquet", "paper");
const { width: W, height: H } = BOUQUET_CANVAS;
const [PX, PY] = BOUQUET_GATHER;
const SCALE = 1.2;
const svgOpen = (vw: number, vh: number, k = SCALE) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${vw} ${vh}" width="${Math.round(vw * k)}" height="${Math.round(vh * k)}">`;
const f = (v: number) => v.toFixed(1);

const mix = (hex: string, to: string, t: number) => {
  const a = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const b = [1, 3, 5].map((i) => parseInt(to.slice(i, i + 2), 16));
  return "#" + a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, "0")).join("");
};
const lum = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return (r * 0.3 + g * 0.59 + b * 0.11) / 255;
};
function rng(seed: number) {
  let s = seed % 2147483647 || 1;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

type Trim = "gold" | "silver" | "none";
const TRIM: Record<Trim, [string, string, string] | null> = {
  gold: ["#f6e3a4", "#d6ad52", "#9c7424"],
  silver: ["#ffffff", "#d3d6dc", "#8f949d"],
  none: null,
};

/** Shared filters: paper grain, soft cast shadow and a blur for sheen. */
function commonDefs(trim: Trim) {
  const t = TRIM[trim];
  return `
  <filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" result="n"/>
    <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.06 0"/><feComposite in2="SourceGraphic" operator="in" result="g"/>
    <feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="g"/></feMerge></filter>
  <filter id="cast" filterUnits="userSpaceOnUse" x="-500" y="-500" width="2500" height="2500"><feDropShadow dx="0" dy="7" stdDeviation="9" flood-color="#2b1d12" flood-opacity="0.24"/></filter>
  <filter id="blur3" filterUnits="userSpaceOnUse" x="-500" y="-500" width="2500" height="2500"><feGaussianBlur stdDeviation="3"/></filter>
  ${t ? `<linearGradient id="trim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${t[2]}"/><stop offset="0.3" stop-color="${t[0]}"/><stop offset="0.5" stop-color="${t[1]}"/><stop offset="0.72" stop-color="${t[0]}"/><stop offset="1" stop-color="${t[2]}"/></linearGradient>` : ""}`;
}

let gid = 0;

/**
 * One rolled sheet: a cone from the gather point up to an open, slightly
 * tilted elliptical mouth. `angle` in degrees from vertical.
 */
function cone(colour: string, trim: Trim, angle: number, L: number, R: number, seed: number) {
  const rand = rng(seed);
  const id = `c${gid++}`;
  const ry = R * (0.22 + rand() * 0.08);
  const tilt = (rand() - 0.5) * 14;
  const w0 = 24;
  const dark = lum(colour) < 0.3;
  const shadeK = dark ? 0.55 : 0.2;
  const lightK = dark ? 0.22 : 0.45;
  const t = TRIM[trim];
  // Cylinder shading across the cone; the inside is lit on the far wall.
  const defs = `
    <linearGradient id="${id}b" gradientUnits="userSpaceOnUse" x1="${-R}" y1="0" x2="${R}" y2="0">
      <stop offset="0" stop-color="${mix(colour, "#1a120c", shadeK)}"/><stop offset="0.22" stop-color="${colour}"/>
      <stop offset="0.42" stop-color="${mix(colour, "#ffffff", lightK)}"/><stop offset="0.62" stop-color="${colour}"/>
      <stop offset="1" stop-color="${mix(colour, "#1a120c", shadeK * 1.2)}"/></linearGradient>
    <linearGradient id="${id}m" gradientUnits="userSpaceOnUse" x1="0" y1="${-L - ry}" x2="0" y2="${-L + ry}">
      <stop offset="0" stop-color="${mix(colour, "#ffffff", dark ? 0.12 : 0.3)}"/><stop offset="0.55" stop-color="${colour}"/>
      <stop offset="1" stop-color="${mix(colour, "#1a120c", dark ? 0.6 : 0.3)}"/></linearGradient>`;
  const body = `M${-w0} 0 Q${f(-R * 0.75)} ${f(-L * 0.5)} ${-R} ${-L} A${R} ${f(ry)} 0 0 0 ${R} ${-L} Q${f(R * 0.75)} ${f(-L * 0.5)} ${w0} 0 Z`;
  // The sheet's edge spirals down the side of the roll.
  const seam = `M${R} ${-L} Q${f(R * 0.35)} ${f(-L * 0.55)} ${f(-w0 * 0.4)} 0`;
  const rim = t
    ? `<ellipse cx="0" cy="${-L}" rx="${R}" ry="${f(ry)}" fill="none" stroke="url(#trim)" stroke-width="9"/>` +
      `<ellipse cx="0" cy="${-L}" rx="${R - 3}" ry="${f(ry - 3)}" fill="none" stroke="#ffffff" stroke-opacity="0.35" stroke-width="1.6"/>`
    : `<ellipse cx="0" cy="${-L}" rx="${R}" ry="${f(ry)}" fill="none" stroke="${mix(colour, "#ffffff", 0.5)}" stroke-width="3"/>`;
  const seamLine = t
    ? `<path d="${seam}" fill="none" stroke="url(#trim)" stroke-width="6" stroke-linecap="round"/>`
    : `<path d="${seam}" fill="none" stroke="${mix(colour, "#1a120c", 0.25)}" stroke-opacity="0.45" stroke-width="2.5"/>`;
  const svg = `<g transform="translate(${PX} ${PY}) rotate(${f(angle)})" filter="url(#cast)">
    <path d="${body}" fill="url(#${id}b)" filter="url(#grain)"/>
    ${seamLine}
    <g transform="rotate(${f(tilt)} 0 ${-L})">
      <ellipse cx="0" cy="${-L}" rx="${R}" ry="${f(ry)}" fill="url(#${id}m)"/>
      <ellipse cx="0" cy="${f(-L + ry * 0.35)}" rx="${f(R * 0.78)}" ry="${f(ry * 0.55)}" fill="#1a120c" opacity="${dark ? 0.35 : 0.12}" filter="url(#blur3)"/>
      ${rim}
    </g></g>`;
  return { defs, svg };
}

interface ConeSpec {
  a: number;
  L: number;
  R: number;
}
const BACK: Record<"korean" | "classic", ConeSpec[]> = {
  // Centre first (furthest away), sides last (nearest).
  korean: [
    { a: 0, L: 790, R: 142 },
    { a: -15, L: 770, R: 138 },
    { a: 15, L: 770, R: 138 },
    { a: -29, L: 712, R: 134 },
    { a: 29, L: 712, R: 134 },
    { a: -42, L: 610, R: 126 },
    { a: 42, L: 610, R: 126 },
  ],
  classic: [
    { a: 0, L: 790, R: 170 },
    { a: -21, L: 745, R: 162 },
    { a: 21, L: 745, R: 162 },
    { a: -40, L: 625, R: 150 },
    { a: 40, L: 625, R: 150 },
  ],
};
const FRONT: Record<"korean" | "classic", ConeSpec[]> = {
  korean: [
    { a: -63, L: 420, R: 112 },
    { a: 63, L: 420, R: 112 },
    { a: -44, L: 330, R: 104 },
    { a: 44, L: 330, R: 104 },
  ],
  classic: [
    { a: -58, L: 420, R: 135 },
    { a: 58, L: 420, R: 135 },
  ],
};

function wrapBack(colour: string, trim: Trim, style: "korean" | "classic") {
  const parts = BACK[style].map((c, i) => cone(colour, trim, c.a, c.L, c.R, 11 + i * 7));
  return `${svgOpen(W, H)}<defs>${commonDefs(trim)}${parts.map((p) => p.defs).join("")}</defs>${parts.map((p) => p.svg).join("")}</svg>`;
}

/** Front: the gathered skirt below the tie, side cones and the crossing front sheets that hide the stems. */
function wrapFront(colour: string, trim: Trim, style: "korean" | "classic") {
  const t = TRIM[trim];
  const dark = lum(colour) < 0.3;
  const sk = dark ? 0.55 : 0.22;
  const cones = FRONT[style].map((c, i) => cone(colour, trim, c.a, c.L, c.R, 91 + i * 5));
  // Skirt: soft vertical folds fanning down from the gather.
  const folds = [0, 0.12, 0.24, 0.38, 0.5, 0.62, 0.76, 0.88, 1]
    .map((o, i) => `<stop offset="${o}" stop-color="${i % 2 ? mix(colour, "#ffffff", dark ? 0.15 : 0.4) : mix(colour, "#1a120c", sk * (i === 0 || i === 8 ? 1.2 : 0.6))}"/>`)
    .join("");
  const skirt = `M${PX - 52} ${PY - 20} C${PX - 66} ${PY + 110} ${PX - 140} ${PY + 250} ${PX - 172} ${PY + 330}
    Q${PX - 130} ${PY + 348} ${PX - 92} ${PY + 334} Q${PX - 50} ${PY + 352} ${PX - 6} ${PY + 336} Q${PX + 40} ${PY + 352} ${PX + 84} ${PY + 334}
    Q${PX + 128} ${PY + 348} ${PX + 172} ${PY + 328} C${PX + 140} ${PY + 250} ${PX + 66} ${PY + 110} ${PX + 52} ${PY - 20} Z`;
  // Crossing front sheets (a V collar) with trimmed top edges.
  const edgeL = `M${PX - 215} ${PY - 205} Q${PX - 60} ${PY - 232} ${PX + 72} ${PY - 140}`;
  const edgeR = `M${PX + 215} ${PY - 205} Q${PX + 60} ${PY - 232} ${PX - 72} ${PY - 140}`;
  const sheetL = `M${PX + 18} ${PY + 6} L${PX - 215} ${PY - 205} Q${PX - 60} ${PY - 232} ${PX + 72} ${PY - 140} Z`;
  const sheetR = `M${PX - 18} ${PY + 6} L${PX + 215} ${PY - 205} Q${PX + 60} ${PY - 232} ${PX - 72} ${PY - 140} Z`;
  const edge = (d: string) =>
    t ? `<path d="${d}" fill="none" stroke="url(#trim)" stroke-width="9" stroke-linecap="round"/>` : `<path d="${d}" fill="none" stroke="${mix(colour, "#ffffff", 0.5)}" stroke-width="3"/>`;
  return `${svgOpen(W, H)}<defs>${commonDefs(trim)}${cones.map((p) => p.defs).join("")}
    <linearGradient id="skirt" gradientUnits="userSpaceOnUse" x1="${PX - 172}" y1="0" x2="${PX + 172}" y2="0">${folds}</linearGradient>
    <linearGradient id="vL" gradientUnits="userSpaceOnUse" x1="${PX - 215}" y1="0" x2="${PX + 72}" y2="0"><stop offset="0" stop-color="${mix(colour, "#1a120c", sk)}"/><stop offset="0.45" stop-color="${mix(colour, "#ffffff", dark ? 0.12 : 0.35)}"/><stop offset="1" stop-color="${colour}"/></linearGradient>
    <linearGradient id="vR" gradientUnits="userSpaceOnUse" x1="${PX + 215}" y1="0" x2="${PX - 72}" y2="0"><stop offset="0" stop-color="${mix(colour, "#1a120c", sk * 1.3)}"/><stop offset="0.5" stop-color="${colour}"/><stop offset="1" stop-color="${mix(colour, "#1a120c", sk * 0.6)}"/></linearGradient>
  </defs>
  <g filter="url(#cast)"><path d="${skirt}" fill="url(#skirt)" filter="url(#grain)"/></g>
  ${cones.map((p) => p.svg).join("")}
  <g filter="url(#cast)"><path d="${sheetR}" fill="url(#vR)" filter="url(#grain)"/>${edge(edgeR)}</g>
  <g filter="url(#cast)"><path d="${sheetL}" fill="url(#vL)" filter="url(#grain)"/>${edge(edgeL)}</g>
  </svg>`;
}

/** Inner layer standing between the back sheets and the flowers. */
function inner(kind: string) {
  let body = "";
  let defs = `<filter id="s" filterUnits="userSpaceOnUse" x="-500" y="-500" width="2500" height="2500"><feDropShadow dx="0" dy="5" stdDeviation="7" flood-color="#2b1d12" flood-opacity="0.2"/></filter>`;
  if (kind === "book" || kind === "news") {
    const paper = kind === "book" ? "#f7f0df" : "#eeede8";
    const ink = kind === "book" ? "#5d4d3a" : "#4a4a4a";
    defs += `<linearGradient id="pg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${mix(paper, "#7a6a55", 0.18)}"/><stop offset="0.15" stop-color="${paper}"/><stop offset="0.85" stop-color="${paper}"/><stop offset="1" stop-color="${mix(paper, "#7a6a55", 0.14)}"/></linearGradient>`;
    const pages = [
      { a: -17, h: 700, seed: 3 },
      { a: 17, h: 690, seed: 5 },
      { a: 1, h: 760, seed: 9 },
    ];
    for (const pg of pages) {
      const rand = rng(pg.seed);
      const w = 300;
      let d = "";
      const top = -pg.h + 46;
      if (kind === "book") {
        for (let y = top + 34; y < -150; y += 19) {
          let x = -w / 2 + 26 + (y === top + 34 ? 22 : 0);
          const end = w / 2 - 26 - (rand() < 0.08 ? 80 + rand() * 80 : 0);
          while (x < end - 10) {
            const len = 10 + rand() * 38;
            d += `M${f(x)} ${y}h${f(Math.min(len, end - x))}`;
            x += len + 6;
          }
        }
      } else {
        for (let y = top + 70; y < -150; y += 15)
          for (const [a, b] of [
            [-w / 2 + 20, -6],
            [6, w / 2 - 20],
          ]) {
            let x = a;
            while (x < b - 8) {
              const len = 8 + rand() * 30;
              d += `M${f(x)} ${y}h${f(Math.min(len, b - x))}`;
              x += len + 5;
            }
          }
      }
      const head =
        kind === "book"
          ? `<text x="${w / 2 - 28}" y="${top + 2}" font-family="Georgia, serif" font-size="13" font-style="italic" text-anchor="end" fill="${ink}" fill-opacity="0.6">${pg.seed * 21 + 4}</text>`
          : `<rect x="${-w / 2 + 20}" y="${top + 14}" width="${w - 40}" height="30" fill="#333" opacity="0.55"/><path d="M${-w / 2 + 20} ${top + 54}h${w - 40}" stroke="#333" stroke-width="1.5" opacity="0.5"/>`;
      // Pages are slightly curled: a gentle bow on the top edge.
      body += `<g transform="translate(${PX} ${PY}) rotate(${pg.a})" filter="url(#s)">
        <path d="M${-w / 2} 0 L${-w / 2} ${top} Q0 ${top - 14} ${w / 2} ${top} L${w / 2} 0 Z" fill="url(#pg)"/>
        <path d="${d}" stroke="${ink}" stroke-opacity="0.5" stroke-width="${kind === "book" ? 3.4 : 2.8}"/>${head}</g>`;
    }
  } else if (kind === "mesh") {
    // Waffle / crinkle mesh: a fanned white sheet of little puffed cells.
    const rand = rng(17);
    let cells = "";
    for (let y = 80; y < 860; y += 22)
      for (let x = 160 + ((y / 22) % 2) * 9; x < 840; x += 18) {
        const o = 0.55 + rand() * 0.4;
        cells += `<rect x="${x}" y="${y}" width="13" height="17" rx="4" fill="#ffffff" opacity="${o.toFixed(2)}"/>`;
      }
    defs += `<clipPath id="fan"><path d="M${PX} ${PY} L${PX - 330} 260 Q${PX - 300} 150 ${PX - 170} 120 Q${PX - 80} 140 ${PX} 105 Q${PX + 80} 140 ${PX + 170} 120 Q${PX + 300} 150 ${PX + 330} 260 Z"/></clipPath>
      <filter id="crinkle" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="18"/></filter>`;
    body = `<g filter="url(#s)"><g clip-path="url(#fan)"><rect x="0" y="0" width="${W}" height="${H}" fill="#e9e1e3" opacity="0.9"/><g filter="url(#crinkle)">${cells}</g></g></g>`;
  }
  return `${svgOpen(W, H)}<defs>${defs}</defs>${body}</svg>`;
}

/**
 * A bow tied at the gather: two loops showing their inner face, a pleated
 * knot and long tails with V-cut ends. Organza is sheer with a fine weave
 * and wired edges, and gets an extra pair of loops for volume.
 */
function ribbon(colour: string, sheer: boolean) {
  const hi = mix(colour, "#ffffff", 0.55);
  const lo = mix(colour, "#1a0c08", 0.35);
  const deep = mix(colour, "#1a0c08", 0.55);
  const op = sheer ? 0.58 : 1;
  const edge = sheer ? ` stroke="${mix(colour, "#1a0c08", 0.2)}" stroke-width="2.4" stroke-opacity="0.8"` : "";
  const weave = sheer ? ` fill-opacity="${op}"` : "";
  // Loops in local coords (knot at 0,0), mirrored for the right side.
  const loop = (s: number, k = 1, lift = 0) => {
    const o = `M${-10 * s} ${-12 + lift} C${-70 * s * k} ${-110 * k + lift} ${-190 * s * k} ${-100 * k + lift} ${-186 * s * k} ${-18 * k + lift} C${-182 * s * k} ${28 * k + lift} ${-90 * s * k} ${40 * k + lift} ${-10 * s} ${14 + lift} Z`;
    const hole = `M${-28 * s} ${-6 + lift} C${-68 * s * k} ${-50 * k + lift} ${-130 * s * k} ${-54 * k + lift} ${-138 * s * k} ${-24 * k + lift} C${-132 * s * k} ${-6 * k + lift} ${-88 * s * k} ${-2 * k + lift} ${-28 * s} ${2 + lift} Z`;
    const sheen = `M${-40 * s * k} ${-58 * k + lift} C${-90 * s * k} ${-92 * k + lift} ${-150 * s * k} ${-84 * k + lift} ${-170 * s * k} ${-40 * k + lift}`;
    return `<path d="${o}" fill="url(#rs${s > 0 ? "L" : "R"})"${weave}${edge}/>${sheer ? `<path d="${o}" fill="url(#wv)"/>` : ""}
      <path d="${hole}" fill="url(#rin)"${weave}/>
      <path d="${sheen}" fill="none" stroke="${hi}" stroke-opacity="${sheer ? 0.4 : 0.75}" stroke-width="${sheer ? 5 : 9}" stroke-linecap="round" filter="url(#bl)"/>`;
  };
  const tail = (s: number, len: number, sway: number) => {
    const x0 = -16 * s;
    const hw = 23;
    const drift = (k: number) => x0 + sway * k - 52 * s * k;
    const d = `M${x0 - hw} 6 C${f(drift(0.3) - hw)} ${len * 0.3} ${f(drift(0.62) - hw)} ${len * 0.62} ${f(drift(1) - hw)} ${len}
      L${f(drift(1))} ${len - 30} L${f(drift(1) + hw)} ${len + 4}
      C${f(drift(0.62) + hw)} ${len * 0.62} ${f(drift(0.3) + hw)} ${len * 0.3} ${x0 + hw} 6 Z`;
    return `<path d="${d}" fill="url(#rt)"${weave}${edge}/>${sheer ? `<path d="${d}" fill="url(#wv)"/>` : ""}`;
  };
  const weaveDefs = sheer
    ? `<pattern id="wv" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><path d="M0 0h5" stroke="#ffffff" stroke-opacity="0.35" stroke-width="1"/></pattern>`
    : "";
  return `${svgOpen(W, H)}<defs>
    <linearGradient id="rsL" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${lo}"/><stop offset="0.35" stop-color="${colour}"/><stop offset="0.55" stop-color="${hi}"/><stop offset="0.75" stop-color="${colour}"/><stop offset="1" stop-color="${lo}"/></linearGradient>
    <linearGradient id="rsR" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${lo}"/><stop offset="0.35" stop-color="${colour}"/><stop offset="0.55" stop-color="${hi}"/><stop offset="0.75" stop-color="${colour}"/><stop offset="1" stop-color="${lo}"/></linearGradient>
    <linearGradient id="rin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${deep}"/><stop offset="1" stop-color="${lo}"/></linearGradient>
    <linearGradient id="rt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${lo}"/><stop offset="0.18" stop-color="${colour}"/><stop offset="0.34" stop-color="${hi}"/><stop offset="0.5" stop-color="${colour}"/><stop offset="0.66" stop-color="${lo}"/><stop offset="0.8" stop-color="${colour}"/><stop offset="1" stop-color="${hi}"/></linearGradient>
    <linearGradient id="kn" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${lo}"/><stop offset="0.5" stop-color="${hi}"/><stop offset="1" stop-color="${lo}"/></linearGradient>
    <filter id="bl" filterUnits="userSpaceOnUse" x="-500" y="-500" width="2500" height="2500"><feGaussianBlur stdDeviation="2.5"/></filter>
    <filter id="d" filterUnits="userSpaceOnUse" x="-500" y="-500" width="2500" height="2500"><feDropShadow dx="0" dy="6" stdDeviation="6" flood-color="#2b1d12" flood-opacity="0.3"/></filter>
    ${weaveDefs}</defs>
  <g transform="translate(${PX} ${PY}) scale(1.3)" filter="url(#d)">
    <path d="M-62 -14 Q0 -24 62 -14 L60 16 Q0 8 -60 16 Z" fill="url(#kn)"${weave}${edge}/>
    ${tail(1, 240, -8)}${tail(-1, 262, 14)}
    ${sheer ? loop(1, 0.78, -22) + loop(-1, 0.78, -22) : ""}
    ${loop(1)}${loop(-1)}
    <path d="M-24 -26 Q0 -32 24 -26 Q30 0 24 24 Q0 30 -24 24 Q-30 0 -24 -26 Z" fill="url(#kn)"${weave}/>
    <path d="M-10 -24 Q-14 0 -10 24 M9 -24 Q13 0 9 24" stroke="${lo}" stroke-opacity="0.6" stroke-width="2.5" fill="none"/>
  </g></svg>`;
}

/** Kraft tag on a string; the string's free end is the image's top-left corner (tied at the knot). */
function tag() {
  const { x, y, w, h } = TAG.body;
  const hole = [x + w / 2, y + 44];
  return `${svgOpen(TAG.w, TAG.h)}<defs>
    <filter id="g"><feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="3" seed="3"/><feColorMatrix type="matrix" values="0 0 0 0 0.32  0 0 0 0 0.2  0 0 0 0 0.08  0 0 0 0.2 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>
    <linearGradient id="k" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#dcbb92"/><stop offset="0.6" stop-color="#d2ae83"/><stop offset="1" stop-color="#c49d70"/></linearGradient>
    <filter id="d" filterUnits="userSpaceOnUse" x="-100" y="-100" width="600" height="800"><feDropShadow dx="3" dy="6" stdDeviation="6" flood-color="#2b1d12" flood-opacity="0.32"/></filter></defs>
  <g filter="url(#d)">
    <path d="M${x + 46} ${y} L${x + w - 46} ${y} L${x + w} ${y + 46} L${x + w} ${y + h - 10} Q${x + w} ${y + h} ${x + w - 10} ${y + h} L${x + 10} ${y + h} Q${x} ${y + h} ${x} ${y + h - 10} L${x} ${y + 46} Z" fill="url(#k)"/>
    <path d="M${x + 46} ${y} L${x + w - 46} ${y} L${x + w} ${y + 46} L${x + w} ${y + h - 10} Q${x + w} ${y + h} ${x + w - 10} ${y + h} L${x + 10} ${y + h} Q${x} ${y + h} ${x} ${y + h - 10} L${x} ${y + 46} Z" fill="#000" filter="url(#g)"/>
    <path d="M${x + 14} ${y + 92} L${x + w - 14} ${y + 92} L${x + w - 14} ${y + h - 14} L${x + 14} ${y + h - 14} Z" fill="none" stroke="#fff8ee" stroke-opacity="0.6" stroke-width="2" stroke-dasharray="7 6"/>
  </g>
  <circle cx="${hole[0]}" cy="${hole[1]}" r="17" fill="#f3e3c8" stroke="#b4906a" stroke-width="3"/>
  <circle cx="${hole[0]}" cy="${hole[1]}" r="8" fill="#6b5039" opacity="0.55"/>
  <path d="M6 6 C60 30 ${hole[0] - 80} ${hole[1] - 120} ${hole[0] - 4} ${hole[1] - 6} M6 6 C40 40 ${hole[0] - 40} ${hole[1] - 70} ${hole[0] + 4} ${hole[1] - 8}" stroke="#efe6d6" stroke-width="4" fill="none" stroke-linecap="round"/>
  <path d="M6 6 C60 30 ${hole[0] - 80} ${hole[1] - 120} ${hole[0] - 4} ${hole[1] - 6}" stroke="#a88f6c" stroke-width="1.2" fill="none" stroke-dasharray="3 4"/></svg>`;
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
    bytes += await write(`back-${w.id}`, wrapBack(w.colour, w.trim, w.style));
    bytes += await write(`front-${w.id}`, wrapFront(w.colour, w.trim, w.style));
  }
  for (const p of INNER_PAPERS) if (p.id !== "none") bytes += await write(`inner-${p.id}`, inner(p.id));
  for (const r of RIBBONS) bytes += await write(`ribbon-${r.id}`, ribbon(r.colour, r.sheer));
  bytes += await write("tag", tag());
  console.log(`✓ bouquet papers · ${(bytes / 1024).toFixed(0)} KB`);
}

main();
