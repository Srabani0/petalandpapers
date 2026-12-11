// Pure cart-totals math, shared by the server (orders, API) and the cart page
// (which re-totals live as the customer ticks items in and out). No Prisma
// import, so client components can use it.
import { FREE_DELIVERY_THRESHOLD, DELIVERY_CHARGE } from "@/lib/cart-constants";

type Num = number | { toString(): string };

export interface TotalsLine {
  /** Price the customer pays per unit (after product discount). */
  unitPrice: Num;
  /** Price before product discount, per unit. */
  mrp: Num;
  quantity: number;
}

export interface TotalsCoupon {
  type: "PERCENTAGE" | "FLAT_AMOUNT";
  value: Num;
  maxDiscountAmount: Num | null;
  /** Coupons only kick in once the (discounted) items reach this amount. */
  minOrderValue?: Num | null;
}

export interface Totals {
  subtotal: number;
  discountAmount: number;
  couponDiscount: number;
  deliveryCharge: number;
  totalAmount: number;
  /** The cart has a coupon, but these items don't reach its minimum. */
  couponShortBy: number;
}

export function computeTotals(lines: TotalsLine[], coupon: TotalsCoupon | null): Totals {
  let subtotal = 0;
  let afterProductDiscount = 0;
  for (const line of lines) {
    subtotal += Number(line.mrp) * line.quantity;
    afterProductDiscount += Number(line.unitPrice) * line.quantity;
  }
  const discountAmount = Math.max(0, subtotal - afterProductDiscount);

  let couponDiscount = 0;
  let couponShortBy = 0;
  if (coupon && lines.length > 0) {
    const min = Number(coupon.minOrderValue ?? 0);
    if (afterProductDiscount >= min) {
      couponDiscount = couponDiscountFor(coupon, afterProductDiscount);
    } else {
      couponShortBy = min - afterProductDiscount;
    }
  }

  const afterCoupon = Math.max(0, afterProductDiscount - couponDiscount);
  const deliveryCharge =
    lines.length === 0 || afterCoupon >= FREE_DELIVERY_THRESHOLD ? 0 : DELIVERY_CHARGE;

  return {
    subtotal: round2(subtotal),
    discountAmount: round2(discountAmount),
    couponDiscount: round2(couponDiscount),
    deliveryCharge,
    totalAmount: round2(afterCoupon + deliveryCharge),
    couponShortBy: round2(couponShortBy),
  };
}

function couponDiscountFor(coupon: TotalsCoupon, amount: number) {
  const value = Number(coupon.value);
  if (coupon.type === "PERCENTAGE") {
    let discount = (amount * value) / 100;
    if (coupon.maxDiscountAmount !== null) {
      discount = Math.min(discount, Number(coupon.maxDiscountAmount));
    }
    return Math.min(discount, amount);
  }
  return Math.min(value, amount);
}

function round2(n: number) {
  return Math.round(n * 100) / 100;
}

/** Query-string form of a partial selection: `?items=a,b`. */
export function parseItemIds(raw: string | string[] | undefined): string[] | undefined {
  const value = Array.isArray(raw) ? raw.join(",") : raw;
  if (!value) return undefined;
  const ids = value.split(",").map((s) => s.trim()).filter(Boolean);
  return ids.length > 0 ? ids : undefined;
}
