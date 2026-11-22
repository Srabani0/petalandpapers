import { describe, expect, it } from "vitest";
import { BOUQUET_CANVAS, BOUQUET_FLOWERS, BOUQUET_PRESETS, DEFAULT_RECIPE, buildBouquetDoc, pieceKey, priceRecipe } from "@/lib/studio/bouquet";
import { bouquetRecipeSchema, parseDesignDoc, type BouquetRecipe } from "@/lib/studio/doc";

const recipe = (over: Partial<BouquetRecipe> = {}): BouquetRecipe => ({ ...DEFAULT_RECIPE, ...over });

describe("bouquet pricing", () => {
  it("adds up size, stems, wrap, inner layer and ribbon", () => {
    const priced = priceRecipe(
      recipe({ size: "classic", flowers: [{ id: "rose-red", count: 2 }, { id: "fern", count: 1 }], wrap: "blush-gold", inner: "book", ribbon: "organza-pink" }),
    );
    if (!("total" in priced)) throw new Error(priced.error);
    // 249 base + 2×49 roses + 20 fern + 49 Korean wrap + 20 book page + 20 organza
    expect(priced.total).toBe(249 + 98 + 20 + 49 + 20 + 20);
    expect(priced.stems).toBe(3);
  });

  it("enforces the size's stem limit", () => {
    expect(priceRecipe(recipe({ size: "mini", flowers: [{ id: "rose-red", count: 9 }] }))).toEqual({
      error: "A Mini bouquet holds up to 8 stems.",
    });
  });

  it("needs at least one flower (greenery alone isn't a bouquet)", () => {
    expect("error" in priceRecipe(recipe({ flowers: [{ id: "fern", count: 3 }] }))).toBe(true);
  });

  it("rejects unknown pieces, duplicates and unknown wraps", () => {
    expect("error" in priceRecipe(recipe({ flowers: [{ id: "cactus-green", count: 1 }] }))).toBe(true);
    expect("error" in priceRecipe(recipe({ flowers: [{ id: "rose-red", count: 1 }, { id: "rose-red", count: 1 }] }))).toBe(true);
    expect("error" in priceRecipe(recipe({ wrap: "gold-leaf" }))).toBe(true);
    expect("error" in priceRecipe(recipe({ inner: "velvet" }))).toBe(true);
  });

  it("prices every preset", () => {
    for (const p of BOUQUET_PRESETS) expect("total" in priceRecipe(p.recipe)).toBe(true);
  });

  it("offers flowers, minis, greenery and extras with pictures", () => {
    const groups = new Set(BOUQUET_FLOWERS.map((f) => f.group));
    expect([...groups].sort()).toEqual(["Extras", "Flowers", "Focal flowers", "Greenery", "Mini flowers"]);
    for (const f of BOUQUET_FLOWERS) expect(f.src).toMatch(/^\/studio\/bouquet\/flora\//);
  });
});

describe("bouquet design", () => {
  it("builds a valid, fully locked design that carries its recipe", () => {
    const r = recipe({ size: "grand", flowers: [{ id: "sunflower", count: 10 }, { id: "tulip-red", count: 10 }, { id: "fern", count: 4 }] });
    const doc = buildBouquetDoc(r);
    expect("doc" in parseDesignDoc(doc)).toBe(true);
    expect(doc.width).toBe(BOUQUET_CANVAS.width);
    expect(doc.meta?.bouquet).toEqual(r);
    expect(doc.nodes.filter((n) => /^bq-(sunflower|tulip-red|fern)-\d+$/.test(n.id))).toHaveLength(24);
    expect(doc.nodes.every((n) => n.locked)).toBe(true);
  });

  it("moves a piece by the customer's nudge", () => {
    const key = pieceKey("sunflower", 0);
    const before = buildBouquetDoc(recipe()).nodes.find((n) => n.id === `bq-${key}`)!;
    const after = buildBouquetDoc(recipe({ layout: { [key]: [40, -25] } })).nodes.find((n) => n.id === `bq-${key}`)!;
    expect([after.x - before.x, after.y - before.y]).toEqual([40, -25]);
  });

  it("is deterministic, so previews don't jump around", () => {
    expect(buildBouquetDoc(DEFAULT_RECIPE)).toEqual(buildBouquetDoc(DEFAULT_RECIPE));
  });

  it("accepts v1 recipes without the new fields", () => {
    const legacy = bouquetRecipeSchema.parse({ size: "mini", flowers: [{ id: "rose-red", count: 1 }], wrap: "kraft", ribbon: "red", message: "", from: "" });
    expect(legacy.fillers).toEqual([]);
  });
});
