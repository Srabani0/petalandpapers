/**
 * Bouquet flowers, fillers and extras, modelled on real handmade
 * pipe-cleaner bouquets (thick fuzzy loops, coiled centres, fern fronds,
 * pompoms, curls…). Each model returns strands in a 1000-unit space plus
 * where its head sits, so the arranger can place heads, not pictures.
 */
import { coil, petalLoop, stem, type Pt, type Strand } from "./chenille";
import { rng } from "./kit";

export interface FloraModel {
  strands: Strand[];
  /** Head centre and diameter in the same 1000-unit space. */
  head: { x: number; y: number; d: number };
}

const S = (pts: Pt[], color: string, r: number, closed = false): Strand => ({ pts, color, r, closed });
const C = 500;
const GREEN = "#4f9a37";

/** Slightly darker (t < 0) or lighter shade — lets overlapping petals read apart. */
export function shade(hex: string, t: number) {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const to = t < 0 ? 20 : 255;
  return "#" + c.map((v) => Math.round(v + (to - v) * Math.abs(t)).toString(16).padStart(2, "0")).join("");
}
const DARK_GREEN = "#2f6f2a";

function ring(n: number, len: number, halfW: number, base: number, color: string, r: number, seed: number, offset = 0, shape: "round" | "oval" | "pointy" = "oval", cx = C, cy = C): Strand[] {
  const rand = rng(seed);
  return Array.from({ length: n }, (_, i) => {
    const a = ((i + offset) / n) * Math.PI * 2 + (rand() - 0.5) * 0.07;
    return S(petalLoop(cx, cy, a, len * (0.94 + rand() * 0.1), halfW, { base, shape, wobble: 0.12, seed: seed + i }), color, r);
  });
}

/**
 * A big petal/leaf filled the way crafters do it: the outline loop, then
 * smaller loops wound inside until the shape is solid fuzz.
 */
function filled(cx: number, cy: number, angle: number, len: number, halfW: number, color: string, R: number, opts: { shape?: "round" | "oval" | "pointy"; base?: number; seed?: number } = {}): Strand[] {
  const out: Strand[] = [];
  let w = halfW;
  let l = len;
  let base = opts.base ?? 0;
  let k = 0;
  while (w > R * 0.8) {
    out.push(S(petalLoop(cx, cy, angle, l, w, { ...opts, base, wobble: 0.08, seed: (opts.seed ?? 1) + k }), color, R));
    w -= R * 1.45;
    l -= R * 1.1;
    base += R * 0.55;
    k++;
  }
  out.push(S(petalLoop(cx, cy, angle, Math.max(R * 2, l), Math.max(R * 0.55, Math.min(w, R * 0.7)), { ...opts, base, seed: (opts.seed ?? 1) + 50 }), color, R));
  return out;
}

/** Coiled centre that reads as a plush dome. */
const centre = (radius: number, color: string, r: number, seed: number, cx = C, cy = C) => [
  S(coil(cx, cy, radius, r * 1.05, { seed, wobble: 0.5 }), color, r),
];

// ─── Flowers ──────────────────────────────────────────────────────────────

/** Two rings of wide, pinched loops around a fuzzy maroon dome (like the photo). */
export function sunflower(petal = "#f9cc22", deep = "#eeab12", middle = "#5b1a20", seed = 1): FloraModel {
  const R = 32;
  return {
    strands: [
      ...ring(12, 300, R * 0.72, 105, deep, R, seed),
      ...ring(12, 270, R * 0.7, 100, petal, R, seed + 20, 0.5),
      ...centre(125, middle, R * 1.05, seed),
    ],
    head: { x: C, y: C, d: 820 },
  };
}

/** Fluffy daisy: short fat loops around a small coiled centre. */
export function daisy(petal = "#fbfaf4", middle = "#f2bf27", seed = 2, petals = 9): FloraModel {
  const R = 30;
  return {
    strands: [...ring(petals, 165, R * 0.62, 50, petal, R, seed, 0, "round"), ...centre(56, middle, R, seed)],
    head: { x: C, y: C, d: 470 },
  };
}

/** Little five-petal flower (forget-me-not / plumeria style). */
export function miniFlower(petal = "#ffffff", middle = "#f4c430", seed = 3): FloraModel {
  const R = 28;
  return {
    strands: [...ring(5, 118, R * 0.75, 34, petal, R, seed, 0, "round"), ...centre(32, middle, R * 0.9, seed)],
    head: { x: C, y: C, d: 330 },
  };
}

/** Lily: six long pointed petals with a crease and yellow stamens. */
export function lily(petal = "#f49ab5", vein = "#e2678f", seed = 4): FloraModel {
  const R = 28;
  const strands: Strand[] = [];
  const rand = rng(seed);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 - Math.PI / 2 + (i % 2 ? 0.26 : 0);
    const len = i % 2 ? 330 : 360;
    strands.push(S(petalLoop(C, C, a, len, 70, { base: 10, shape: "pointy", seed: seed + i }), petal, R));
    strands.push(S(petalLoop(C, C, a, len * 0.86, 30, { base: 24, shape: "pointy", seed: seed + i + 9 }), vein, R));
  }
  for (let i = 0; i < 6; i++) {
    const a = -Math.PI / 2 + (i - 2.5) * 0.32 + (rand() - 0.5) * 0.1;
    const tip: Pt = [C + Math.cos(a) * 170, C + Math.sin(a) * 170];
    strands.push(S(stem([C, C], tip, (i - 2.5) * 6), "#d9e8a0", 7));
    strands.push(S(coil(tip[0], tip[1], 16, 9), "#e7a52a", 9));
  }
  return { strands, head: { x: C, y: C, d: 760 } };
}

/** Tulip: three cupped petals on a stem with one long leaf. */
export function tulip(petal = "#f2577a", seed = 5): FloraModel {
  const R = 24;
  const up = -Math.PI / 2;
  const top: Pt = [C, 380];
  return {
    strands: [
      S(stem([C, 990], [C, 400], 18), GREEN, R * 0.8),
      ...filled(C + 4, 900, up - 0.5, 430, 62, GREEN, R, { shape: "pointy", seed }),
      ...filled(top[0], top[1], up - 0.42, 250, 74, shade(petal, -0.1), R, { shape: "oval", seed: seed + 1 }),
      ...filled(top[0], top[1], up + 0.42, 250, 74, shade(petal, -0.1), R, { shape: "oval", seed: seed + 2 }),
      ...filled(top[0], top[1] + 10, up, 280, 82, petal, R, { shape: "oval", seed: seed + 3 }),
    ],
    head: { x: C, y: 250, d: 380 },
  };
}

/** Rose: a tight spiral of loops (how pipe-cleaner roses are wound). */
export function rose(petal = "#d9304a", seed = 6): FloraModel {
  const R = 24;
  const rand = rng(seed);
  const strands: Strand[] = [];
  // Outer petals: overlapping round loops, then the wound centre.
  for (let i = 0; i < 6; i++) strands.push(...filled(C, C, (i / 6) * Math.PI * 2 + rand() * 0.2, 185, 80, shade(petal, -0.08), R, { shape: "round", base: 40, seed: seed + i }));
  strands.push(S(coil(C, C, 125, R * 1.08, { seed, wobble: 1.2 }), petal, R * 1.05));
  return { strands, head: { x: C, y: C, d: 480 } };
}

/** Carnation: ruffled — many short wavy loops. */
export function carnation(petal = "#f07ca0", seed = 7): FloraModel {
  const R = 18;
  return {
    strands: [...ring(18, 150, R * 0.7, 30, shade(petal, -0.08), R, seed, 0, "round"), ...ring(14, 112, R * 0.7, 20, petal, R, seed + 30, 0.5, "round"), ...centre(44, petal, R, seed)],
    head: { x: C, y: C, d: 400 },
  };
}

/** Lavender sprig: tiny loops stacked up a stem. */
export function lavender(petal = "#8c6cc4", seed = 8): FloraModel {
  const strands: Strand[] = [S(stem([C, 990], [C + 10, 120], 30), GREEN, 13)];
  for (let i = 0; i < 18; i++) {
    const y = 480 - i * 21;
    const side = i % 2 ? 1 : -1;
    strands.push(S(petalLoop(C + 6, y, -Math.PI / 2 + side * 0.85, 82 - i * 1.5, 22, { shape: "round", seed: seed + i }), petal, 15));
  }
  return { strands, head: { x: C, y: 300, d: 360 } };
}

/** Cherry-blossom branch: a twig with little pink five-petal flowers. */
export function blossomBranch(petal = "#f8c2d2", seed = 9): FloraModel {
  const strands: Strand[] = [S(stem([C - 40, 990], [C + 60, 140], -60), "#6b4a34", 12), S(stem([C + 10, 560], [C + 180, 330], 30), "#6b4a34", 10)];
  const spots: Pt[] = [[C + 58, 170], [C - 10, 300], [C + 60, 420], [C + 170, 340], [C - 30, 520]];
  spots.forEach(([x, y], i) => {
    for (let p = 0; p < 5; p++) strands.push(S(petalLoop(x, y, (p / 5) * Math.PI * 2, 54, 22, { shape: "round", seed: seed + i * 7 + p }), petal, 12));
    strands.push(S(coil(x, y, 12, 8), "#d9467a", 8));
  });
  return { strands, head: { x: C + 30, y: 340, d: 420 } };
}

/** Baby's breath: lots of tiny white pom clusters on fine stems. */
export function babysBreath(seed = 10): FloraModel {
  const rand = rng(seed);
  const strands: Strand[] = [];
  const tips: Pt[] = [];
  for (let i = 0; i < 14; i++) {
    const a = -Math.PI / 2 + (rand() - 0.5) * 1.6;
    const r = 220 + rand() * 230;
    tips.push([C + Math.cos(a) * r, 760 + Math.sin(a) * r]);
  }
  for (const t of tips) strands.push(S(stem([C, 980], t, (rand() - 0.5) * 60), "#6f9f52", 6));
  for (const [x, y] of tips) strands.push(S(coil(x, y, 22, 10), "#fbfaf6", 11));
  return { strands, head: { x: C, y: 420, d: 600 } };
}

// ─── Greenery & extras ────────────────────────────────────────────────────

/** Fern frond: pairs of small filled leaves along a stem (like the photo). */
export function fern(color = DARK_GREEN, seed = 11): FloraModel {
  const strands: Strand[] = [S(stem([C, 990], [C + 30, 60], 40), color, 12)];
  for (let i = 0; i < 9; i++) {
    const t = i / 9;
    const y = 900 - t * 800;
    const x = C + t * 30;
    const len = 150 - i * 10;
    for (const side of [-1, 1]) strands.push(S(petalLoop(x, y, -Math.PI / 2 + side * 1.05, len, 12, { shape: "pointy", seed: seed + i * 2 + side }), color, 17));
  }
  strands.push(S(petalLoop(C + 30, 90, -Math.PI / 2, 90, 22, { shape: "pointy", seed }), color, 16));
  return { strands, head: { x: C + 15, y: 400, d: 500 } };
}

/** Eucalyptus: round leaves alternating up a stem. */
export function eucalyptus(color = "#88b0a0", seed = 12): FloraModel {
  const strands: Strand[] = [S(stem([C, 990], [C - 20, 80], -40), "#6f8f80", 11)];
  for (let i = 0; i < 7; i++) {
    const y = 860 - i * 115;
    const side = i % 2 ? 1 : -1;
    strands.push(...filled(C - i * 3, y, -Math.PI / 2 + side * 1.1, 125, 52, color, 17, { shape: "round", seed: seed + i }));
  }
  return { strands, head: { x: C, y: 450, d: 520 } };
}

/** Big single leaf. */
export function leaf(color = GREEN, seed = 13): FloraModel {
  return {
    strands: [
      ...filled(260, 840, -Math.PI / 3, 700, 150, color, 26, { shape: "pointy", seed }),
    ],
    head: { x: 500, y: 480, d: 640 },
  };
}

/** Curly tendril on a stem. */
export function curl(color = GREEN): FloraModel {
  const pts: Pt[] = [];
  for (let t = 0; t <= 1; t += 0.004) {
    const y = 980 - t * 760;
    const r = 18 + t * 70;
    const a = t * Math.PI * 7;
    pts.push([C + Math.sin(a) * r * (t > 0.6 ? 1 : 0.3), y - (t > 0.6 ? Math.cos(a) * r * 0.8 : 0)]);
  }
  return { strands: [S(pts, color, 14)], head: { x: C, y: 300, d: 300 } };
}

/** Pompom: a flat coil on a stem (the green balls in the photo). */
export function pompom(color = "#5aa83b", seed = 15): FloraModel {
  return {
    strands: [S(stem([C, 990], [C, 330], 20), DARK_GREEN, 12), S(coil(C, 260, 92, 26, { seed, wobble: 0.4 }), color, 22)],
    head: { x: C, y: 260, d: 240 },
  };
}

/** Butterfly on a wire. */
export function butterfly(upper = "#f6a6c1", lower = "#9fd0f0", seed = 16): FloraModel {
  const R = 18;
  const b: Pt = [C, 470];
  return {
    strands: [
      ...filled(b[0], b[1] + 30, Math.PI * 0.72, 220, 82, lower, R, { seed }),
      ...filled(b[0], b[1] + 30, Math.PI * 0.28, 220, 82, lower, R, { seed: seed + 1 }),
      ...filled(b[0], b[1], -Math.PI * 0.84, 300, 118, upper, R, { seed: seed + 2 }),
      ...filled(b[0], b[1], -Math.PI * 0.16, 300, 118, upper, R, { seed: seed + 3 }),
      S(stem([C, 330], [C, 700], 0), "#3d2a20", R * 1.15),
      S(stem([C - 4, 335], [C - 100, 170], -40), "#3d2a20", 8),
      S(stem([C + 4, 335], [C + 100, 170], 40), "#3d2a20", 8),
    ],
    head: { x: C, y: 460, d: 560 },
  };
}
