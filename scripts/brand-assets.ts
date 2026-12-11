/**
 * Builds every logo file the site uses from the one master artwork
 * (assets/brand/logo-source.jpg — the stacked logo on its cream background).
 *
 *   npm run brand:assets
 *
 * The cream background is removed with a "colour to alpha" pass (exact on
 * the site's cream, soft anti-aliased edges everywhere else), then the three
 * stacked parts are cut out:
 *
 *   public/brand/logo-icon.png      the gift-tag mark alone (transparent)
 *   public/brand/logo-wordmark.png  "Petal & Papers" alone (transparent)
 *   public/brand/logo-tagline.png   "MADE JUST FOR YOU" (transparent)
 *   public/brand/logo-full.png      the full stacked logo (transparent)
 *   public/brand/logo-email.png     full logo on cream, sized for emails
 *   public/brand/icon-192.png, icon-512.png, icon-maskable-512.png  (PWA)
 *   src/app/icon.png, src/app/apple-icon.png                        (favicons)
 *
 * The cut-out bands are found automatically (rows with ink), so a redrawn
 * logo with the same stacked layout works without changing this file.
 */
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const ROOT = process.cwd();
const SRC = path.join(ROOT, "assets", "brand", "logo-source.jpg");
const OUT = path.join(ROOT, "public", "brand");
const CREAM = { r: 253, g: 247, b: 235 };

type Img = { data: Buffer; w: number; h: number };

/** Colour-to-alpha against the (near-white) background colour, with a noise floor for JPEG speckle. */
function colourToAlpha(rgb: Buffer, w: number, h: number, bg: [number, number, number]): Img {
  const out = Buffer.alloc(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    const p = [rgb[i * 3], rgb[i * 3 + 1], rgb[i * 3 + 2]];
    let a = 0;
    for (let c = 0; c < 3; c++) {
      const d = p[c] - bg[c];
      // Every colour in the logo is darker than the cream, so anything lighter is paper.
      const ac = d < 0 ? -d / bg[c] : 0;
      if (ac > a) a = ac;
    }
    // JPEG noise around the cream: drop it, then re-stretch what's left.
    a = Math.max(0, Math.min(1, (a - 0.035) / (1 - 0.035)));
    // Pale inks (the peach petals) would come out see-through; any alpha ≥ the true one still
    // recomposes exactly on cream, so firm it up: solid fills, soft anti-aliased edges only.
    a = Math.min(1, a * 3.5);
    const o = i * 4;
    if (a <= 0) continue;
    for (let c = 0; c < 3; c++) out[o + c] = Math.max(0, Math.min(255, Math.round(bg[c] + (p[c] - bg[c]) / a)));
    out[o + 3] = Math.round(a * 255);
  }
  return { data: out, w, h };
}

/** Ink extents (alpha above a threshold) inside a row band. */
function extents(img: Img, y0: number, y1: number) {
  let x0 = img.w;
  let x1 = -1;
  let top = y1;
  let bottom = y0;
  for (let y = y0; y <= y1; y++)
    for (let x = 0; x < img.w; x++)
      if (img.data[(y * img.w + x) * 4 + 3] > 24) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < top) top = y;
        if (y > bottom) bottom = y;
      }
  return { left: x0, top, width: x1 - x0 + 1, height: bottom - top + 1 };
}

/** Bands of rows that contain ink, separated by empty rows. */
function bands(img: Img) {
  const rows: boolean[] = [];
  for (let y = 0; y < img.h; y++) {
    let ink = false;
    for (let x = 0; x < img.w && !ink; x++) ink = img.data[(y * img.w + x) * 4 + 3] > 60;
    rows.push(ink);
  }
  const out: [number, number][] = [];
  let s = -1;
  rows.forEach((ink, y) => {
    if (ink && s < 0) s = y;
    if (!ink && s >= 0) {
      if (y - s > 8) out.push([s, y - 1]);
      s = -1;
    }
  });
  if (s >= 0) out.push([s, img.h - 1]);
  return out;
}

const raw = (img: Img) => sharp(img.data, { raw: { width: img.w, height: img.h, channels: 4 } });

async function cut(img: Img, box: { left: number; top: number; width: number; height: number }, pad: number) {
  return raw(img)
    .extract(box)
    .extend({ top: pad, bottom: pad, left: pad, right: pad, background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer();
}

const save = async (file: string, buf: Buffer) => {
  const out = await sharp(buf).png({ compressionLevel: 9, palette: true, quality: 95, effort: 10 }).toBuffer();
  fs.writeFileSync(file, out);
  console.log(`  ✓ ${path.relative(ROOT, file)} · ${(out.length / 1024).toFixed(0)} KB`);
};

/** The mark centred on a cream square (favicons, app icons). `fill` = share of the side the mark takes. */
async function square(mark: Buffer, side: number, fill: number, radius = 0) {
  const inner = Math.round(side * fill);
  const m = await sharp(mark).resize(inner, inner, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
  const base = sharp({ create: { width: side, height: side, channels: 4, background: { ...CREAM, alpha: 1 } } });
  const layers: sharp.OverlayOptions[] = [{ input: m, gravity: "center" }];
  if (radius) {
    const mask = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${side}" height="${side}"><rect width="${side}" height="${side}" rx="${radius}" fill="#fff"/></svg>`);
    layers.push({ input: mask, blend: "dest-in" });
  }
  return base.composite(layers).png().toBuffer();
}

async function main() {
  const { data, info } = await sharp(SRC).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const img = colourToAlpha(data, info.width, info.height, [CREAM.r, CREAM.g, CREAM.b]);
  const found = bands(img);
  const [iconBand, nameBand, tagBand] = found;
  if (!iconBand || !nameBand || !tagBand) throw new Error("Expected three stacked parts (mark, name, tagline) in the logo source.");

  fs.mkdirSync(OUT, { recursive: true });
  const icon = extents(img, ...iconBand);
  const name = extents(img, ...nameBand);
  const tag = extents(img, ...tagBand);
  const all = extents(img, iconBand[0], tagBand[1]);

  // Square the mark so it sits centred in round/square slots.
  const side = Math.max(icon.width, icon.height);
  const sq = { left: Math.max(0, icon.left - Math.floor((side - icon.width) / 2)), top: Math.max(0, icon.top - Math.floor((side - icon.height) / 2)), width: side, height: side };
  const mark = await cut(img, sq, Math.round(side * 0.04));

  await save(path.join(OUT, "logo-icon.png"), mark);
  await save(path.join(OUT, "logo-wordmark.png"), await cut(img, name, 6));
  await save(path.join(OUT, "logo-tagline.png"), await cut(img, tag, 4));
  const full = await cut(img, all, 16);
  await save(path.join(OUT, "logo-full.png"), full);

  // Email: on cream (some clients flatten transparency to black), 2× its 220px display width.
  const email = await sharp(full).resize({ width: 440 }).flatten({ background: CREAM }).png().toBuffer();
  await save(path.join(OUT, "logo-email.png"), email);

  await save(path.join(OUT, "icon-192.png"), await square(mark, 192, 0.86, 40));
  await save(path.join(OUT, "icon-512.png"), await square(mark, 512, 0.86, 108));
  // Maskable: the OS crops to its own shape, so keep the mark inside the 80% safe zone.
  await save(path.join(OUT, "icon-maskable-512.png"), await square(mark, 512, 0.62));
  await save(path.join(ROOT, "src", "app", "icon.png"), await square(mark, 256, 0.94, 52));
  await save(path.join(ROOT, "src", "app", "apple-icon.png"), await square(mark, 180, 0.8));

  for (const old of ["logo-mark.png"]) fs.rmSync(path.join(OUT, old), { force: true });
  console.log(`✓ brand assets · mark ${icon.width}×${icon.height}, name ${name.width}×${name.height}`);
}

main();
