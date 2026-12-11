import { describe, expect, it, vi } from "vitest";

// cart.ts imports the Prisma client at module load; totals math is pure, so stub it.
vi.mock("@/lib/prisma", () => ({ prisma: {} }));

import { computeCartTotals, selectCartItems, type CartWithItems } from "@/lib/cart";
import { orderedCartLineFilters } from "@/lib/orders";
import { parseItemIds } from "@/lib/cart-totals";
import { DELIVERY_CHARGE, FREE_DELIVERY_THRESHOLD } from "@/lib/cart-constants";

type Coupon = {
  type: "PERCENTAGE" | "FLAT_AMOUNT";
  value: number;
  maxDiscountAmount: number | null;
};

function cart(
  items: { price: number; unitPrice: number; quantity: number; designId?: string; id?: string }[],
  coupon: (Coupon & { minOrderValue?: number }) | null = null,
) {
  return {
    items: items.map((i, n) => ({
      id: i.id ?? `line-${n}`,
      product: { price: i.price },
      unitPrice: i.unitPrice,
      quantity: i.quantity,
      designId: i.designId ?? null,
    })),
    coupon,
  } as unknown as CartWithItems;
}

describe("computeCartTotals", () => {
  it("empty cart costs nothing, including delivery", () => {
    expect(computeCartTotals(cart([]))).toMatchObject({ subtotal: 0, deliveryCharge: 0, totalAmount: 0 });
  });

  it("separates MRP subtotal from product discount", () => {
    const t = computeCartTotals(cart([{ price: 1000, unitPrice: 900, quantity: 2 }]));
    expect(t.subtotal).toBe(2000);
    expect(t.discountAmount).toBe(200);
    expect(t.totalAmount).toBe(1800); // above free-delivery threshold
    expect(t.deliveryCharge).toBe(0);
  });

  it("adds the delivery charge below the free-delivery threshold", () => {
    const t = computeCartTotals(cart([{ price: 500, unitPrice: 500, quantity: 1 }]));
    expect(t.deliveryCharge).toBe(DELIVERY_CHARGE);
    expect(t.totalAmount).toBe(500 + DELIVERY_CHARGE);
  });

  it("free delivery applies exactly at the threshold", () => {
    const t = computeCartTotals(cart([{ price: FREE_DELIVERY_THRESHOLD, unitPrice: FREE_DELIVERY_THRESHOLD, quantity: 1 }]));
    expect(t.deliveryCharge).toBe(0);
  });

  it("percentage coupons respect the max-discount cap", () => {
    const t = computeCartTotals(
      cart([{ price: 2000, unitPrice: 2000, quantity: 1 }], { type: "PERCENTAGE", value: 50, maxDiscountAmount: 300 }),
    );
    expect(t.couponDiscount).toBe(300);
    expect(t.totalAmount).toBe(1700);
  });

  it("flat coupons never exceed the cart value", () => {
    const t = computeCartTotals(
      cart([{ price: 100, unitPrice: 100, quantity: 1 }], { type: "FLAT_AMOUNT", value: 500, maxDiscountAmount: null }),
    );
    expect(t.couponDiscount).toBe(100);
    expect(t.totalAmount).toBe(DELIVERY_CHARGE); // goods are free, delivery still charged
  });

  it("studio designs are priced by their template, not the linked product's MRP", () => {
    // Linked product MRP 300, template price 1299 → no fake 'discount', no negative maths.
    const t = computeCartTotals(cart([{ price: 300, unitPrice: 1299, quantity: 2, designId: "d1" }]));
    expect(t.subtotal).toBe(2598);
    expect(t.discountAmount).toBe(0);
    expect(t.totalAmount).toBe(2598);
  });

  it("mixes design and regular items correctly", () => {
    const t = computeCartTotals(
      cart([
        { price: 1000, unitPrice: 800, quantity: 1 },
        { price: 50, unitPrice: 499, quantity: 1, designId: "d1" },
      ]),
    );
    expect(t.subtotal).toBe(1499);
    expect(t.discountAmount).toBe(200);
    expect(t.totalAmount).toBe(1299);
  });

  it("coupon discount is applied BEFORE the free-delivery check", () => {
    // 1050 qualifies for free delivery on its own, but a 100 coupon drops it below 999.
    const t = computeCartTotals(
      cart([{ price: 1050, unitPrice: 1050, quantity: 1 }], { type: "FLAT_AMOUNT", value: 100, maxDiscountAmount: null }),
    );
    expect(t.deliveryCharge).toBe(DELIVERY_CHARGE); // 950 < 999, matches the shipping policy
    expect(t.totalAmount).toBe(950 + DELIVERY_CHARGE);
  });
});

describe("checking out only some of the cart", () => {
  const two = (coupon: (Coupon & { minOrderValue?: number }) | null = null) =>
    cart(
      [
        { id: "a", price: 600, unitPrice: 526.15, quantity: 1 },
        { id: "b", price: 500, unitPrice: 500, quantity: 1, designId: "d1" },
      ],
      coupon,
    );

  it("totals only the selected lines", () => {
    const t = computeCartTotals(two(), ["b"]);
    expect(t.subtotal).toBe(500);
    expect(t.deliveryCharge).toBe(DELIVERY_CHARGE);
    expect(t.totalAmount).toBe(500 + DELIVERY_CHARGE);
  });

  it("no selection list means the whole cart", () => {
    expect(computeCartTotals(two()).subtotal).toBe(1100);
    expect(selectCartItems(two()).map((i) => i.id)).toEqual(["a", "b"]);
  });

  it("drops the coupon when the selection alone is below its minimum", () => {
    const coupon = { type: "PERCENTAGE" as const, value: 10, maxDiscountAmount: null, minOrderValue: 600 };
    const whole = computeCartTotals(two(coupon));
    expect(whole.couponDiscount).toBeGreaterThan(0);
    const part = computeCartTotals(two(coupon), ["b"]);
    expect(part.couponDiscount).toBe(0);
    expect(part.couponShortBy).toBe(100);
  });

  it("parses the ?items= query", () => {
    expect(parseItemIds(undefined)).toBeUndefined();
    expect(parseItemIds("")).toBeUndefined();
    expect(parseItemIds("a, b,,")).toEqual(["a", "b"]);
    expect(parseItemIds(["a", "b"])).toEqual(["a", "b"]);
  });

  it("removes only the ordered lines from the cart afterwards", () => {
    const filters = orderedCartLineFilters([
      { productId: "p1", designId: null, customizationId: null },
      { productId: "p2", designId: "d1", customizationId: null },
      { productId: "p3", designId: null, customizationId: "c1" },
    ]);
    expect(filters).toEqual([
      { designId: { in: ["d1"] } },
      { customizationId: { in: ["c1"] } },
      { productId: { in: ["p1"] }, designId: null, customizationId: null },
    ]);
  });
});
