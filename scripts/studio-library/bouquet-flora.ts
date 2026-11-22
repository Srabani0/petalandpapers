/**
 * Renders the Bouquet Builder's flower catalogue with the plush (v2)
 * chenille renderer.
 *
 *   npm run studio:library:flora                 (everything)
 *   npm run studio:library:flora -- --only=a,b   (re-render a few)
 *
 * Writes public/studio/bouquet/flora/*.webp (+ t/ thumbnails) and
 * src/lib/studio/bouquet-flora.ts (ids, names, groups, sizes, head position).
 */
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { renderPlush } from "./plush";
import * as F from "./flora";

const OUT = path.join(process.cwd(), "public", "studio", "bouquet", "flora");
const META = path.join(process.cwd(), "src", "lib", "studio", "bouquet-flora.ts");
const MAX = 640;
const THUMB = 160;

export type FloraGroup = "Focal flowers" | "Flowers" | "Mini flowers" | "Greenery" | "Extras";

interface Entry {
  id: string;
  name: string;
  group: FloraGroup;
  kind: string;
  make: () => F.FloraModel;
}

const E: Entry[] = [];
const add = (id: string, name: string, group: FloraGroup, kind: string, make: () => F.FloraModel) => E.push({ id, name, group, kind, make });

// Focal flowers
add("sunflower", "Sunflower", "Focal flowers", "sunflower", () => F.sunflower());
add("sunflower-golden", "Golden sunflower", "Focal flowers", "sunflower", () => F.sunflower("#f7b417", "#e48d0c", "#3f2412", 2));
add("sunflower-lemon", "Lemon sunflower", "Focal flowers", "sunflower", () => F.sunflower("#fbe251", "#f2c51f", "#4b2a1a", 3));
for (const [k, n, c, v] of [
  ["pink", "Pink lily", "#f49ab5", "#e0678f"],
  ["white", "White lily", "#f8f6f0", "#ead9df"],
  ["orange", "Tiger lily", "#f7a04b", "#e2762c"],
  ["purple", "Purple lily", "#b48ae0", "#8f62c8"],
] as const)
  add(`lily-${k}`, n, "Focal flowers", "lily", () => F.lily(c, v, 4 + k.length));
for (const [k, n, c] of [
  ["red", "Red rose", "#d42f45"],
  ["pink", "Pink rose", "#f28bab"],
  ["peach", "Peach rose", "#f9b293"],
  ["white", "White rose", "#f7f3ea"],
  ["burgundy", "Burgundy rose", "#8e1d3b"],
  ["yellow", "Yellow rose", "#f8d548"],
  ["lilac", "Lilac rose", "#c4a2e2"],
] as const)
  add(`rose-${k}`, n, "Focal flowers", "rose", () => F.rose(c, 6 + k.length));

// Flowers
for (const [k, n, c] of [
  ["red", "Red tulip", "#e2384f"],
  ["pink", "Pink tulip", "#f2789a"],
  ["yellow", "Yellow tulip", "#f7d13c"],
  ["white", "White tulip", "#f7f3ea"],
  ["purple", "Purple tulip", "#9a61c9"],
  ["orange", "Orange tulip", "#f7924a"],
] as const)
  add(`tulip-${k}`, n, "Flowers", "tulip", () => F.tulip(c, 5 + k.length));
for (const [k, n, p, m] of [
  ["white", "White daisy", "#fbfaf4", "#f2bf27"],
  ["pink", "Pink daisy", "#f7aac4", "#f6cf3a"],
  ["lilac", "Lilac daisy", "#cbb3ec", "#fbfaf4"],
  ["blue", "Blue daisy", "#9cc8f2", "#fbfaf4"],
  ["yellow", "Yellow daisy", "#fbd94a", "#7a4a2b"],
] as const)
  add(`daisy-${k}`, n, "Flowers", "daisy", () => F.daisy(p, m, 2 + k.length));
for (const [k, n, c] of [
  ["pink", "Pink carnation", "#f07ca0"],
  ["red", "Red carnation", "#d9334c"],
  ["white", "White carnation", "#f7f3ea"],
  ["peach", "Peach carnation", "#f8b296"],
] as const)
  add(`carnation-${k}`, n, "Flowers", "carnation", () => F.carnation(c, 7 + k.length));
add("lavender", "Lavender", "Flowers", "lavender", () => F.lavender("#8c6cc4"));
add("lavender-lilac", "Lilac lavender", "Flowers", "lavender", () => F.lavender("#b9a0e0", 18));
add("blossom-pink", "Cherry blossom", "Flowers", "branch", () => F.blossomBranch("#f8c2d2"));
add("blossom-white", "White blossom", "Flowers", "branch", () => F.blossomBranch("#fbf6f2", 19));

// Mini flowers
for (const [k, n, p, m] of [
  ["white", "Mini white flower", "#ffffff", "#f4c430"],
  ["pink", "Mini pink flower", "#f9b8cf", "#fbfaf4"],
  ["blue", "Forget-me-not", "#8fc1f0", "#f6d23a"],
  ["yellow", "Mini yellow flower", "#fbdc55", "#e98a1f"],
  ["lilac", "Mini lilac flower", "#cdb4ee", "#f6d23a"],
] as const)
  add(`mini-${k}`, n, "Mini flowers", "mini", () => F.miniFlower(p, m, 3 + k.length));
add("babys-breath", "Baby's breath", "Mini flowers", "babysbreath", () => F.babysBreath());

// Greenery
add("fern", "Fern", "Greenery", "fern", () => F.fern());
add("fern-light", "Light fern", "Greenery", "fern", () => F.fern("#5fa845", 21));
add("eucalyptus", "Eucalyptus", "Greenery", "eucalyptus", () => F.eucalyptus());
add("leaf", "Big leaf", "Greenery", "leaf", () => F.leaf());
add("curl", "Green curl", "Greenery", "curl", () => F.curl());

// Extras
for (const [k, n, c] of [
  ["green", "Green pompom", "#5aa83b"],
  ["white", "White pompom", "#f7f4ee"],
  ["pink", "Pink pompom", "#f5a6c0"],
  ["yellow", "Yellow pompom", "#f7d140"],
] as const)
  add(`pompom-${k}`, n, "Extras", "pompom", () => F.pompom(c, 15 + k.length));
add("curl-gold", "Gold curl", "Extras", "curl", () => F.curl("#d6a73c"));
add("butterfly-pink", "Pink butterfly", "Extras", "butterfly", () => F.butterfly());
add("butterfly-yellow", "Yellow butterfly", "Extras", "butterfly", () => F.butterfly("#f8d548", "#f7a04b", 23));

function bounds(m: F.FloraModel) {
  let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
  for (const s of m.strands) for (const [x, y] of s.pts) {
    x1 = Math.min(x1, x - s.r * 1.35);
    y1 = Math.min(y1, y - s.r * 1.35);
    x2 = Math.max(x2, x + s.r * 1.35);
    y2 = Math.max(y2, y + s.r * 1.35);
  }
  const pad = Math.max(x2 - x1, y2 - y1) * 0.03;
  return { x: x1 - pad, y: y1 - pad, w: x2 - x1 + pad * 2, h: y2 - y1 + pad * 2 };
}

/** Soft contact shadow so pieces sit on each other naturally. */
async function withShadow(png: Buffer, w: number, h: number) {
  const dist = Math.round(Math.max(w, h) * 0.012);
  const alpha = await sharp(png).extractChannel(3).raw().toBuffer();
  const grown = await sharp(alpha, { raw: { width: w, height: h, channels: 1 } }).extend({ top: dist, left: Math.round(dist / 2), background: "#000000" }).extractChannel(0).raw().toBuffer();
  const shifted = await sharp(grown, { raw: { width: w + Math.round(dist / 2), height: h + dist, channels: 1 } })
    .extract({ left: 0, top: 0, width: w, height: h })
    .blur(Math.max(1, dist * 1.1))
    .linear(0.35, 0)
    .extractChannel(0)
    .raw()
    .toBuffer();
  const shadow = await sharp({ create: { width: w, height: h, channels: 3, background: "#2b1d12" } }).joinChannel(shifted, { raw: { width: w, height: h, channels: 1 } }).png().toBuffer();
  return sharp({ create: { width: w, height: h, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite([{ input: shadow }, { input: png }]).png().toBuffer();
}

async function render(e: Entry, seed: number) {
  const model = e.make();
  const b = bounds(model);
  const scale = MAX / Math.max(b.w, b.h);
  const w = Math.round(b.w * scale);
  const h = Math.round(b.h * scale);
  // 2× supersampling for smooth fuzz.
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${b.x.toFixed(1)} ${b.y.toFixed(1)} ${b.w.toFixed(1)} ${b.h.toFixed(1)}" width="${w * 2}" height="${h * 2}">${renderPlush(model.strands, seed)}</svg>`;
  const png = await sharp(Buffer.from(svg)).resize(w, h).png().toBuffer();
  const art = await withShadow(png, w, h);
  const full = await sharp(art).webp({ quality: 82, alphaQuality: 90, effort: 5 }).toBuffer();
  fs.writeFileSync(path.join(OUT, `${e.id}.webp`), full);
  await sharp(full).resize(THUMB, THUMB, { fit: "inside" }).webp({ quality: 80 }).toFile(path.join(OUT, "t", `${e.id}.webp`));
  return {
    w,
    h,
    bytes: full.length,
    head: {
      x: Math.round((model.head.x - b.x) * scale),
      y: Math.round((model.head.y - b.y) * scale),
      d: Math.round(model.head.d * scale),
    },
  };
}

async function main() {
  const only = process.argv.find((a) => a.startsWith("--only="))?.slice(7).split(",");
  fs.mkdirSync(path.join(OUT, "t"), { recursive: true });
  const list = only ? E.filter((e) => only.includes(e.id)) : E;
  const prev: Record<string, unknown> = {};
  if (only && fs.existsSync(META)) {
    const m = fs.readFileSync(META, "utf8").match(/= (\{[\s\S]*\});/);
    if (m) Object.assign(prev, JSON.parse(m[1]));
  }
  const meta: Record<string, unknown> = { ...prev };
  let next = 0;
  let bytes = 0;
  const worker = async () => {
    while (next < list.length) {
      const e = list[next++];
      const r = await render(e, e.id.length * 131 + 7);
      bytes += r.bytes;
      meta[e.id] = { name: e.name, group: e.group, kind: e.kind, src: `/studio/bouquet/flora/${e.id}.webp`, w: r.w, h: r.h, head: r.head };
      console.log(`  ✓ ${e.id}`);
    }
  };
  await Promise.all(Array.from({ length: 3 }, worker));
  const ordered = Object.fromEntries(E.filter((e) => meta[e.id]).map((e) => [e.id, meta[e.id]]));
  fs.writeFileSync(
    META,
    `// Generated by scripts/studio-library/bouquet-flora.ts — do not edit by hand.\n\n` +
      `export type FloraGroup = "Focal flowers" | "Flowers" | "Mini flowers" | "Greenery" | "Extras";\n\n` +
      `export interface FloraAsset {\n  name: string;\n  group: FloraGroup;\n  kind: string;\n  src: string;\n  w: number;\n  h: number;\n  /** Head centre and diameter, in image pixels. */\n  head: { x: number; y: number; d: number };\n}\n\n` +
      `export const FLORA: Record<string, FloraAsset> = ${JSON.stringify(ordered, null, 2)};\n`,
  );
  console.log(`✓ ${Object.keys(ordered).length} bouquet pieces · ${(bytes / 1024 / 1024).toFixed(1)} MB`);
}

main();
