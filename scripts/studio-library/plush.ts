/**
 * "Plush" chenille renderer (v2) — closer to real pipe-cleaner flowers:
 *
 *  - much thicker stems relative to the flower (real chenille is ~7 mm on a
 *    4–6 cm petal), so loops read as full, fluffy petals;
 *  - dense, slightly curled fibres with soft tips;
 *  - a rounded core (two tones) under the fibres;
 *  - soft contact shadows where loops overlap (ambient occlusion);
 *  - rendered at 2× and downsampled for smooth edges.
 */
import { rng } from "./kit";
import type { Pt, Strand } from "./chenille";

type RGB = [number, number, number];
const hex = (h: string): RGB => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB;
const toHex = (c: RGB) => "#" + c.map((x) => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, "0")).join("");
const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

const SHADES = 10;
function ramp(base: string, dim = 0): string[] {
  const b = hex(base);
  const lum = (b[0] * 0.3 + b[1] * 0.59 + b[2] * 0.11) / 255;
  // Light colours need a deeper shadow to keep their volume; dark ones a brighter sheen.
  const dark = mix(b, [25, 15, 10], lum > 0.8 ? 0.38 : 0.5);
  const light = mix(b, [255, 255, 250], lum > 0.8 ? 0.85 : 0.45);
  return Array.from({ length: SHADES }, (_, i) => {
    const t = i / (SHADES - 1);
    const c = t < 0.5 ? mix(dark, b, t / 0.5) : mix(b, light, (t - 0.5) / 0.5);
    return toHex(dim ? mix(c, [25, 15, 10], dim) : c);
  });
}

function resample(pts: Pt[], step: number, closed = false): Pt[] {
  const src = closed ? [...pts, pts[0]] : pts;
  const out: Pt[] = [src[0]];
  let carry = 0;
  for (let i = 1; i < src.length; i++) {
    const [x0, y0] = src[i - 1];
    const [x1, y1] = src[i];
    const len = Math.hypot(x1 - x0, y1 - y0);
    let d = step - carry;
    while (d <= len) {
      const t = d / len;
      out.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t]);
      d += step;
    }
    carry = len - (d - step);
  }
  return out;
}

const L: Pt = [-0.55 / 1.0112, -0.85 / 1.0112];
const f1 = (v: number) => v.toFixed(1);
const pathD = (pts: Pt[], closed?: boolean) => pts.map((p, i) => `${i ? "L" : "M"}${f1(p[0])} ${f1(p[1])}`).join("") + (closed ? "Z" : "");

export interface PlushOptions {
  /** Fibres per sample point (density). */
  density?: number;
  /** Ambient-occlusion strength 0–1. */
  ao?: number;
}

/** SVG markup (with its own <defs>) for strands painted in order. */
export function renderPlush(strands: Strand[], seed: number, opts: PlushOptions = {}): string {
  const rand = rng(seed);
  const density = opts.density ?? 9;
  const ao = opts.ao ?? 0.55;
  const maxR = Math.max(...strands.map((s) => s.r));
  // userSpaceOnUse + a huge region: blurred shadows never get clipped into boxes.
  const region = `filterUnits="userSpaceOnUse" x="-3000" y="-3000" width="7000" height="7000"`;
  let defs = `<filter id="ao" ${region}><feGaussianBlur stdDeviation="${f1(maxR * 0.55)}"/></filter>`;
  defs += `<filter id="soft" ${region}><feGaussianBlur stdDeviation="${f1(maxR * 0.07)}"/></filter>`;
  defs += `<filter id="fuzz" ${region}><feGaussianBlur stdDeviation="${f1(maxR * 0.035)}"/></filter>`;
  let out = "";

  strands.forEach((s, si) => {
    const shades = ramp(s.color, s.dim);
    const pts = resample(s.pts, Math.max(0.5, s.r * 0.085), s.closed);
    if (pts.length < 2) return;
    const core = resample(s.pts, Math.max(1.5, s.r * 0.4), s.closed);
    const coreD = pathD(core, s.closed);

    // Contact shadow cast on whatever is underneath (earlier strands).
    if (si > 0 && ao > 0) {
      out += `<path d="${coreD}" transform="translate(${f1(s.r * 0.18)} ${f1(s.r * 0.42)})" stroke="#2a1a10" stroke-opacity="${ao * 0.5}" stroke-width="${f1(s.r * 2.3)}" stroke-linecap="round" stroke-linejoin="round" fill="none" filter="url(#ao)"/>`;
    }

    const back: string[][] = Array.from({ length: SHADES }, () => []);
    const front: string[][] = Array.from({ length: SHADES }, () => []);
    const n = pts.length;
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 2)];
      const b = pts[Math.min(n - 1, i + 2)];
      let tx = b[0] - a[0];
      let ty = b[1] - a[1];
      const tl = Math.hypot(tx, ty) || 1;
      tx /= tl;
      ty /= tl;
      const nx = -ty;
      const ny = tx;
      const facing = nx * L[0] + ny * L[1];
      const [px, py] = pts[i];
      for (let k = 0; k < density; k++) {
        const phi = rand() * Math.PI * 2;
        const c = Math.cos(phi);
        const sn = Math.sin(phi);
        const len = s.r * (0.62 + rand() * 0.38);
        const slant = (rand() - 0.5) * s.r * 0.6;
        const sx = px + nx * c * len * 0.1;
        const sy = py + ny * c * len * 0.1;
        const ex = px + nx * c * len + tx * slant;
        const ey = py + ny * c * len + ty * slant;
        // A little curl so the fuzz looks soft, not bristly.
        const curl = (rand() - 0.5) * s.r * 0.35;
        const qx = (sx + ex) / 2 + tx * curl;
        const qy = (sy + ey) / 2 + ty * curl;
        let lum = 0.5 + 0.34 * facing * c + 0.3 * sn + (rand() - 0.5) * 0.22;
        if (sn < 0) lum -= 0.22;
        // Chenille is a twisted wire: a faint helical banding along its length.
        lum += 0.09 * Math.sin(i * 0.55 + si * 1.7);
        const bucket = Math.max(0, Math.min(SHADES - 1, Math.round(lum * (SHADES - 1))));
        (sn < 0 ? back : front)[bucket].push(`M${f1(sx)} ${f1(sy)}Q${f1(qx)} ${f1(qy)} ${f1(ex)} ${f1(ey)}`);
      }
    }
    const w = Math.max(0.6, s.r * 0.075).toFixed(2);
    const paint = (layer: string[][], opacity: number) =>
      layer
        .map((d, i) => (d.length ? `<path d="${d.join("")}" stroke="${shades[i]}" stroke-width="${w}" stroke-linecap="round" stroke-opacity="${opacity}" fill="none"/>` : ""))
        .join("");
    out +=
      `<g><g filter="url(#fuzz)">${paint(back, 0.9)}</g>` +
      // Rounded body: darker rim, lighter crown offset towards the light.
      `<path d="${coreD}" stroke="${shades[3]}" stroke-width="${f1(s.r * 1.85)}" stroke-linecap="round" stroke-linejoin="round" fill="none" filter="url(#soft)"/>` +
      `<path d="${coreD}" transform="translate(${f1(-s.r * 0.18)} ${f1(-s.r * 0.25)})" stroke="${shades[6]}" stroke-width="${f1(s.r * 0.95)}" stroke-linecap="round" stroke-linejoin="round" fill="none" filter="url(#soft)" opacity="0.85"/>` +
      `<g filter="url(#fuzz)">${paint(front, 0.9)}</g>${paint(front.map((l) => l.filter((_, i) => i % 3 === 0)), 0.55)}</g>`;
  });
  return `<defs>${defs}</defs>${out}`;
}
