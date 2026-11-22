/**
 * Bouquet Builder: the catalogue (flowers, greenery, extras, wraps, ribbons),
 * pricing, and the arranger that turns a recipe into a design document.
 *
 * The recipe is the source of truth — it is what the workshop makes, and the
 * price is always computed from it on the server. The design document built
 * from it is the picture the customer approves.
 */
import { FLORA, type FloraAsset, type FloraGroup } from "@/lib/studio/bouquet-flora";
import { emptyDoc, type BouquetRecipe, type DesignDoc, type DesignNode, type ImageNode, type TextNode } from "@/lib/studio/doc";

export const BOUQUET_CATEGORY_SLUG = "bouquet-builder";
export const BOUQUET_CANVAS = { width: 1000, height: 1250 } as const;
const PAPER = "/studio/bouquet/paper";

// ─── Catalogue (prices in ₹ — adjust freely) ──────────────────────────────

export const BOUQUET_SIZES = [
  { id: "mini", label: "Mini", maxStems: 8, base: 149, note: "Up to 8 stems — a sweet little hello" },
  { id: "classic", label: "Classic", maxStems: 16, base: 249, note: "Up to 16 stems — our most loved" },
  { id: "grand", label: "Grand", maxStems: 30, base: 399, note: "Up to 30 stems — a big wow" },
] as const;
export type BouquetSize = (typeof BOUQUET_SIZES)[number]["id"];

const GROUP_PRICE: Record<FloraGroup, number> = { "Focal flowers": 49, Flowers: 35, "Mini flowers": 15, Greenery: 20, Extras: 25 };
const KIND_PRICE: Record<string, number> = { lily: 59, branch: 45, lavender: 29, babysbreath: 25, leaf: 15, butterfly: 35 };

export interface BouquetFlower {
  id: string;
  name: string;
  group: FloraGroup;
  kind: string;
  price: number;
  src: string;
  thumb: string;
}

export const BOUQUET_FLOWERS: BouquetFlower[] = Object.entries(FLORA).map(([id, a]) => ({
  id,
  name: a.name,
  group: a.group,
  kind: a.kind,
  price: KIND_PRICE[a.kind] ?? GROUP_PRICE[a.group],
  src: a.src,
  thumb: a.src.replace("/flora/", "/flora/t/"),
}));

export const BOUQUET_GROUPS: FloraGroup[] = ["Focal flowers", "Flowers", "Mini flowers", "Greenery", "Extras"];

export const WRAPS = [
  { id: "ivory-gold", label: "Ivory & gold", colour: "#f6f1e7", trim: "gold", style: "korean", price: 49 },
  { id: "blush-gold", label: "Blush & gold", colour: "#f5cbd3", trim: "gold", style: "korean", price: 49 },
  { id: "black-gold", label: "Black & gold", colour: "#26262b", trim: "gold", style: "korean", price: 59 },
  { id: "lilac-silver", label: "Lilac & silver", colour: "#d6c6ee", trim: "silver", style: "korean", price: 49 },
  { id: "sky-silver", label: "Sky & silver", colour: "#c4dcf2", trim: "silver", style: "korean", price: 49 },
  { id: "sage-gold", label: "Sage & gold", colour: "#c8d8bf", trim: "gold", style: "korean", price: 49 },
  { id: "peach", label: "Peach", colour: "#f8cdb6", trim: "none", style: "korean", price: 39 },
  { id: "kraft", label: "Classic kraft", colour: "#c9a27a", trim: "none", style: "classic", price: 0 },
] as const;

export const INNER_PAPERS = [
  { id: "none", label: "None", price: 0 },
  { id: "book", label: "Book page", price: 20 },
  { id: "news", label: "Newspaper", price: 20 },
  { id: "mesh", label: "White mesh", price: 20 },
] as const;

export const RIBBONS = [
  { id: "gold", label: "Gold satin", colour: "#d4a73c", sheer: false, price: 0 },
  { id: "yellow", label: "Yellow satin", colour: "#f2c91c", sheer: false, price: 0 },
  { id: "red", label: "Red satin", colour: "#c8323f", sheer: false, price: 0 },
  { id: "pink", label: "Pink satin", colour: "#ec8fb0", sheer: false, price: 0 },
  { id: "ivory", label: "Ivory satin", colour: "#f3ede2", sheer: false, price: 0 },
  { id: "navy", label: "Navy satin", colour: "#24345e", sheer: false, price: 0 },
  { id: "organza-pink", label: "Pink organza", colour: "#e2558c", sheer: true, price: 20 },
  { id: "organza-white", label: "White organza", colour: "#f4f1f6", sheer: true, price: 20 },
  { id: "organza-lilac", label: "Lilac organza", colour: "#a98bd6", sheer: true, price: 20 },
] as const;

export const DEFAULT_RECIPE: BouquetRecipe = {
  size: "classic",
  flowers: [
    { id: "sunflower", count: 2 },
    { id: "daisy-white", count: 4 },
    { id: "pompom-green", count: 3 },
    { id: "fern", count: 1 },
  ],
  wrap: "ivory-gold",
  inner: "book",
  ribbon: "yellow",
  fillers: [],
  message: "Happy Birthday!",
  from: "",
};

/** Ready-made recipes customers can start from (modelled on best-selling designs). */
export const BOUQUET_PRESETS: { id: string; label: string; recipe: BouquetRecipe }[] = [
  { id: "sunshine", label: "Sunshine", recipe: DEFAULT_RECIPE },
  {
    id: "pink-lily",
    label: "Pink lily dream",
    recipe: {
      size: "classic",
      flowers: [
        { id: "lily-pink", count: 1 },
        { id: "mini-white", count: 4 },
        { id: "fern", count: 2 },
        { id: "curl", count: 2 },
      ],
      wrap: "blush-gold",
      inner: "mesh",
      ribbon: "organza-pink",
      fillers: [],
      message: "For you",
      from: "",
    },
  },
  {
    id: "red-roses",
    label: "Red roses",
    recipe: {
      size: "grand",
      flowers: [
        { id: "rose-red", count: 9 },
        { id: "babys-breath", count: 3 },
        { id: "eucalyptus", count: 3 },
      ],
      wrap: "black-gold",
      inner: "none",
      ribbon: "red",
      fillers: [],
      message: "I love you",
      from: "",
    },
  },
  {
    id: "tulip-garden",
    label: "Tulip garden",
    recipe: {
      size: "classic",
      flowers: [
        { id: "tulip-pink", count: 3 },
        { id: "tulip-yellow", count: 3 },
        { id: "tulip-white", count: 2 },
        { id: "mini-blue", count: 3 },
      ],
      wrap: "sky-silver",
      inner: "news",
      ribbon: "organza-white",
      fillers: [],
      message: "Thank you!",
      from: "",
    },
  },
];

// ─── Pricing ──────────────────────────────────────────────────────────────

export type RecipeCheck = { error: string } | { total: number; stems: number; lines: { label: string; amount: number }[] };

/** Validates a recipe against the catalogue and prices it. Used by both the builder and the server. */
export function priceRecipe(recipe: BouquetRecipe): RecipeCheck {
  const size = BOUQUET_SIZES.find((s) => s.id === recipe.size);
  const wrap = WRAPS.find((w) => w.id === recipe.wrap);
  const ribbon = RIBBONS.find((r) => r.id === recipe.ribbon);
  const inner = INNER_PAPERS.find((p) => p.id === (recipe.inner ?? "none"));
  if (!size || !wrap || !ribbon || !inner) return { error: "Please choose a size, wrap and ribbon." };
  const lines: { label: string; amount: number }[] = [{ label: `${size.label} bouquet`, amount: size.base }];
  let stems = 0;
  const seen = new Set<string>();
  for (const f of recipe.flowers) {
    const flower = BOUQUET_FLOWERS.find((x) => x.id === f.id);
    if (!flower || seen.has(f.id)) return { error: "One of the flowers isn't available any more — please pick again." };
    seen.add(f.id);
    stems += f.count;
    lines.push({ label: `${f.count} × ${flower.name}`, amount: f.count * flower.price });
  }
  if (!recipe.flowers.some((f) => BOUQUET_FLOWERS.find((x) => x.id === f.id)?.group.endsWith("flowers"))) {
    return { error: "Add at least one flower." };
  }
  if (stems > size.maxStems) return { error: `A ${size.label} bouquet holds up to ${size.maxStems} stems.` };
  if (wrap.price) lines.push({ label: `${wrap.label} wrapping`, amount: wrap.price });
  if (inner.price) lines.push({ label: `${inner.label} layer`, amount: inner.price });
  if (ribbon.price) lines.push({ label: ribbon.label, amount: ribbon.price });
  return { total: lines.reduce((s, l) => s + l.amount, 0), stems, lines };
}

// ─── Arranger ─────────────────────────────────────────────────────────────

function rng(seed: number) {
  let s = seed % 2147483647 || 1;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

/** Per-piece random stream: a piece keeps its tilt/flip however others move or change. */
const jitterFor = (key: string) => rng([...key].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 2147483647, 7) + 1);

type Role = "focal" | "bloom" | "mini" | "tall" | "topper";
const roleOf = (a: FloraAsset): Role => {
  if (a.kind === "butterfly") return "topper";
  if (a.group === "Focal flowers") return "focal";
  if (a.group === "Mini flowers" && a.kind !== "babysbreath") return "mini";
  if (a.group === "Greenery" || a.group === "Extras" || ["lavender", "branch", "babysbreath"].includes(a.kind)) return "tall";
  return "bloom";
};
const HEAD_SCALE: Record<string, number> = { lily: 1.5, sunflower: 1.3, rose: 1.05, tulip: 0.95, carnation: 0.9, daisy: 0.8, mini: 0.5 };

/** Where the wrap is gathered and tied (canvas px, at full size). Every paper layer is drawn around it. */
export const BOUQUET_GATHER = [500, 900] as const;
/** Gift tag artwork: its string starts at the image's top-left; the message sits on `body`. */
export const BOUQUET_TAG = { w: 340, h: 520, body: { x: 50, y: 150, w: 280, h: 360 } } as const;

/** Bigger bouquets get a bigger wrap: layers are scaled about the bottom centre. */
const WRAP_SCALE: Record<BouquetSize, number> = { mini: 0.8, classic: 0.91, grand: 1 };
/** The flower dome inside the wrap's opening (full-size coordinates). */
const DOME = { cx: 500, cy: 462, rx: 285, ry: 212 };

/** Places an asset so that `head` (in image px) lands on (px, py), rotated about that point. */
function placeHead(asset: FloraAsset, d: number, px: number, py: number, rot: number, over: Partial<ImageNode> & { id: string; name: string }): ImageNode {
  const k = d / asset.head.d;
  const w = asset.w * k;
  const h = asset.h * k;
  const hx = asset.head.x * k;
  const hy = asset.head.y * k;
  const a = (rot * Math.PI) / 180;
  return {
    type: "image",
    src: asset.src,
    flipX: false,
    opacity: 1,
    locked: true,
    shadow: false,
    ...over,
    rotation: rot,
    x: Math.round(px - (hx * Math.cos(a) - hy * Math.sin(a))),
    y: Math.round(py - (hx * Math.sin(a) + hy * Math.cos(a))),
    width: Math.round(w),
    height: Math.round(h),
  };
}

const layer = (id: string, src: string, s = 1): ImageNode => ({
  id,
  name: id,
  type: "image",
  src,
  flipX: false,
  opacity: 1,
  locked: true,
  shadow: false,
  rotation: 0,
  x: Math.round((BOUQUET_CANVAS.width * (1 - s)) / 2),
  y: Math.round(BOUQUET_CANVAS.height * (1 - s)),
  width: Math.round(BOUQUET_CANVAS.width * s),
  height: Math.round(BOUQUET_CANVAS.height * s),
});

/** The key a piece is known by in `recipe.layout` (stable while counts change). */
export const pieceKey = (flowerId: string, n: number) => `${flowerId}-${n}`;

/** Builds the picture of a bouquet from its recipe. Deterministic: the same recipe always looks the same. */
export function buildBouquetDoc(recipe: BouquetRecipe): DesignDoc {
  const { width: W, height: H } = BOUQUET_CANVAS;
  const doc = emptyDoc(W, H);
  doc.background = { color: "#fbf6ef", imageUrl: null, locked: true };
  doc.meta = { bouquet: recipe };
  const s = WRAP_SCALE[recipe.size] ?? WRAP_SCALE.classic;
  const wrap = WRAPS.find((w) => w.id === recipe.wrap) ?? WRAPS[0];
  const layout = recipe.layout ?? {};
  // Full-size coordinates → this bouquet's (scaled about the bottom centre).
  const X = (x: number) => W / 2 + (x - W / 2) * s;
  const Y = (y: number) => H + (y - H) * s;
  const { cx, cy, rx, ry } = DOME;

  // Expand counts into individual pieces, each with a stable key.
  const pieces = recipe.flowers.flatMap((f) => {
    const asset = FLORA[f.id];
    return asset ? Array.from({ length: f.count }, (_, n) => ({ id: f.id, key: pieceKey(f.id, n), asset, role: roleOf(asset) })) : [];
  });
  const blooms = pieces.filter((p) => p.role === "focal" || p.role === "bloom").sort((a, b) => (a.role === b.role ? 0 : a.role === "focal" ? -1 : 1));
  const minis = pieces.filter((p) => p.role === "mini");
  // Tall pieces alternate ends-in, so two of a kind never bunch on one side.
  const tall = pieces
    .filter((p) => p.role === "tall")
    .map((p, i, all) => ({ p, slot: i % 2 ? all.length - 1 - (i >> 1) : i >> 1 }))
    .sort((a, b) => a.slot - b.slot)
    .map(({ p }) => p);
  const toppers = pieces.filter((p) => p.role === "topper");

  // Head size from how many blooms share the dome, so the opening is always full.
  const n = Math.max(1, blooms.length + minis.length * 0.3);
  const base = Math.min(330, Math.sqrt((Math.PI * rx * ry) / n) * 1.85);

  const nodes: DesignNode[] = [layer("bq-back", `${PAPER}/back-${wrap.id}.webp`, s)];
  if (recipe.inner && recipe.inner !== "none") nodes.push(layer("bq-inner", `${PAPER}/inner-${recipe.inner}.webp`, s));

  const put = (p: (typeof pieces)[number], d: number, x: number, y: number, rot: number, flipX = false) => {
    const o = layout[p.key];
    nodes.push(placeHead(p.asset, d * s, X(x) + (o?.[0] ?? 0), Y(y) + (o?.[1] ?? 0), rot, { id: `bq-${p.key}`, name: p.asset.name, flipX }));
  };

  // Tall pieces (greenery, sprays, pompoms) rise behind the blooms, fanned gently.
  tall.forEach((p, i) => {
    const rand = jitterFor(p.key);
    const t = tall.length === 1 ? 0.5 : i / (tall.length - 1);
    const deg = 232 + t * 76 + (rand() - 0.5) * 8; // left → right across the top
    const a = (deg * Math.PI) / 180;
    const reach = 0.92 + rand() * 0.16;
    const kind = p.asset.kind;
    const d = kind === "pompom" ? base * 0.6 : kind === "babysbreath" ? base * 1.2 : kind === "curl" ? base * 0.7 : Math.min(base * 1.1, 300);
    put(p, d, cx + Math.cos(a) * rx * reach, cy + Math.sin(a) * ry * reach - 30, (deg - 270) * 0.75 + (rand() - 0.5) * 8, rand() > 0.5);
  });

  // Blooms: sunflower-seed spiral from the centre out, back rows drawn first;
  // front rows a little larger, as the bouquet leans towards you.
  blooms
    .map((p, i) => {
      const r = Math.sqrt((i + 0.5) / blooms.length);
      const t = i * 2.39996323;
      return { p, x: cx + Math.cos(t) * r * rx * 0.9, y: cy + Math.sin(t) * r * ry * 0.88 - (1 - r) * 18 };
    })
    .sort((a, b) => a.y - b.y)
    .forEach(({ p, x, y }) => {
      const rand = jitterFor(p.key);
      const depth = 0.9 + 0.18 * ((y - (cy - ry)) / (2 * ry));
      put(p, base * (HEAD_SCALE[p.asset.kind] ?? 1) * depth * (0.95 + rand() * 0.1), x, y, (rand() - 0.5) * 26, rand() > 0.5);
    });

  // Mini flowers tucked into the gaps and around the rim, on top.
  minis.forEach((p, i) => {
    const rand = jitterFor(p.key);
    const t = i * 2.39996323 + 1.2;
    const r = 0.5 + ((i * 0.37) % 0.5);
    put(p, base * 0.5 * (0.92 + rand() * 0.16), cx + Math.cos(t) * r * rx, cy + Math.sin(t) * r * ry, (rand() - 0.5) * 40);
  });

  // Butterflies perch near the upper edge.
  toppers.forEach((p, i) => {
    const side = i % 2 ? -1 : 1;
    put(p, base * 0.8, cx + side * rx * (0.62 + i * 0.08), cy - ry * 0.7 + i * 30, side * 14);
  });

  nodes.push(layer("bq-front", `${PAPER}/front-${wrap.id}.webp`, s));
  nodes.push({ ...layer("bq-ribbon", `${PAPER}/ribbon-${recipe.ribbon}.webp`, s), name: "Ribbon" });

  // Gift tag on a string tied at the knot, hanging to the right.
  if (recipe.message.trim() || recipe.from.trim()) {
    const T = BOUQUET_TAG;
    const tagW = Math.round(215 * s);
    const k = tagW / T.w;
    const rot = 7;
    const a = (rot * Math.PI) / 180;
    const tagX = Math.round(X(BOUQUET_GATHER[0]) + 14 * s);
    const tagY = Math.round(Y(BOUQUET_GATHER[1]) + 16 * s);
    nodes.push({ ...layer("bq-tag", `${PAPER}/tag.webp`), x: tagX, y: tagY, width: tagW, height: Math.round(T.h * k), rotation: rot, name: "Gift tag" });
    const at = (ox: number, oy: number) => ({ x: Math.round(tagX + ox * Math.cos(a) - oy * Math.sin(a)), y: Math.round(tagY + ox * Math.sin(a) + oy * Math.cos(a)) });
    const text = (id: string, value: string, oy: number, fontSize: number, height: number): TextNode => ({
      id,
      type: "text",
      name: id === "bq-msg" ? "Tag message" : "Tag signature",
      text: value,
      fontFamily: "dancing",
      fontSize: Math.round(fontSize * s),
      fill: "#4a2e17",
      align: "center",
      bold: false,
      italic: false,
      underline: false,
      lineHeight: 1.15,
      letterSpacing: 0,
      stroke: "#000000",
      strokeWidth: 0,
      opacity: 1,
      locked: true,
      shadow: false,
      rotation: rot,
      width: Math.round((T.body.w - 40) * k),
      height: Math.round(height * k),
      ...at((T.body.x + 20) * k, oy * k),
    });
    if (recipe.message.trim()) nodes.push(text("bq-msg", recipe.message.trim(), T.body.y + 104, recipe.message.length > 40 ? 22 : 28, 200));
    if (recipe.from.trim()) nodes.push(text("bq-from", `— ${recipe.from.trim()}`, T.body.y + 300, 21, 44));
  }

  doc.nodes = nodes;
  return doc;
}
