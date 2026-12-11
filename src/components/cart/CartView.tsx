"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ShoppingBag, Tag, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { ComingSoon } from "@/components/ui/ComingSoon";
import { CartItemRow, type CartItemView } from "@/components/cart/CartItemRow";
import { OrderSummary } from "@/components/cart/OrderSummary";
import { FreeShippingProgress } from "@/components/cart/FreeShippingProgress";
import { toCartItemView, type RawCartItem } from "@/lib/cart-view";
import { computeTotals } from "@/lib/cart-totals";
import { useCartSelection } from "@/lib/cart-selection";

export interface CartCouponView {
  code: string;
  type: "PERCENTAGE" | "FLAT_AMOUNT";
  value: number;
  maxDiscountAmount: number | null;
  minOrderValue: number;
}

interface RawCoupon {
  code: string;
  type: "PERCENTAGE" | "FLAT_AMOUNT";
  value: number | string;
  maxDiscountAmount: number | string | null;
  minOrderValue: number | string;
}

interface CartApiResponse {
  cart: { items: RawCartItem[]; coupon: RawCoupon | null };
}

function toCouponView(coupon: RawCoupon | null): CartCouponView | null {
  if (!coupon) return null;
  return {
    code: coupon.code,
    type: coupon.type,
    value: Number(coupon.value),
    maxDiscountAmount: coupon.maxDiscountAmount === null ? null : Number(coupon.maxDiscountAmount),
    minOrderValue: Number(coupon.minOrderValue),
  };
}

export function CartView({
  initialItems,
  initialCoupon,
}: {
  initialItems: CartItemView[];
  initialCoupon: CartCouponView | null;
}) {
  const router = useRouter();
  const [items, setItems] = useState(initialItems);
  const [coupon, setCoupon] = useState(initialCoupon);
  const [couponInput, setCouponInput] = useState("");
  const [couponError, setCouponError] = useState<string | null>(null);
  const [couponBusy, setCouponBusy] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const itemIds = useMemo(() => items.map((item) => item.id), [items]);
  const { isSelected, selectedIds, toggle, setAll } = useCartSelection(itemIds);
  const selectedItems = useMemo(() => items.filter((item) => isSelected(item.id)), [items, isSelected]);
  const allSelected = selectedItems.length === items.length;
  const noneSelected = selectedItems.length === 0;
  const selectedUnits = selectedItems.reduce((sum, item) => sum + item.quantity, 0);

  // Totals follow the ticked items only, live, as the customer ticks.
  const totals = useMemo(() => computeTotals(selectedItems, coupon), [selectedItems, coupon]);

  const checkoutHref = allSelected
    ? "/checkout"
    : `/checkout?items=${selectedIds.map(encodeURIComponent).join(",")}`;
  const checkoutLabel = `${selectedUnits} ${selectedUnits === 1 ? "item" : "items"}`;

  function goToCheckout() {
    if (!noneSelected) router.push(checkoutHref);
  }

  function applyResponse(data: CartApiResponse) {
    setItems(data.cart.items.map(toCartItemView));
    setCoupon(toCouponView(data.cart.coupon));
  }

  async function handleQuantityChange(itemId: string, quantity: number) {
    setBusyId(itemId);
    try {
      const res = await fetch(`/api/cart/items/${itemId}`, {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ quantity }),
      });
      const data = await res.json();
      if (res.ok) applyResponse(data);
    } finally {
      setBusyId(null);
      router.refresh();
    }
  }

  async function handleRemove(itemId: string) {
    setBusyId(itemId);
    try {
      const res = await fetch(`/api/cart/items/${itemId}`, { method: "DELETE" });
      const data = await res.json();
      if (res.ok) applyResponse(data);
    } finally {
      setBusyId(null);
      router.refresh();
    }
  }

  async function handleApplyCoupon(e: FormEvent) {
    e.preventDefault();
    if (!couponInput.trim()) return;
    setCouponBusy(true);
    setCouponError(null);
    try {
      const res = await fetch("/api/cart/coupon", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ code: couponInput }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCouponError(data.error ?? "Couldn't apply coupon.");
        return;
      }
      applyResponse(data);
      setCouponInput("");
    } catch {
      setCouponError("Couldn't reach the server. Please try again.");
    } finally {
      setCouponBusy(false);
    }
  }

  async function handleRemoveCoupon() {
    setCouponBusy(true);
    try {
      const res = await fetch("/api/cart/coupon", { method: "DELETE" });
      const data = await res.json();
      if (res.ok) applyResponse(data);
    } finally {
      setCouponBusy(false);
    }
  }

  if (items.length === 0) {
    return (
      <ComingSoon
        icon={ShoppingBag}
        title="Your Cart Is Empty"
        description="Browse our handcrafted collection and add something special."
      />
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {noneSelected ? null : <FreeShippingProgress totals={totals} />}
      <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
        <div className="rounded-xl border border-border bg-paper px-5 pb-1 sm:px-6">
          {items.length > 1 ? (
            <div className="flex items-center justify-between gap-3 border-b border-border py-3.5">
              <label className="-ml-2 flex cursor-pointer items-center gap-3 p-2 text-sm font-medium text-navy">
                <input
                  type="checkbox"
                  checked={allSelected}
                  ref={(el) => {
                    if (el) el.indeterminate = !allSelected && !noneSelected;
                  }}
                  onChange={() => setAll(!allSelected)}
                  className="h-[18px] w-[18px] cursor-pointer accent-gold"
                />
                Select all ({items.length})
              </label>
              <span className="text-xs text-muted sm:text-sm">
                {allSelected
                  ? "All items selected"
                  : `${selectedItems.length} of ${items.length} selected`}
              </span>
            </div>
          ) : null}

          {items.map((item) => (
            <CartItemRow
              key={item.id}
              item={item}
              busy={busyId === item.id}
              selected={isSelected(item.id)}
              onToggleSelected={() => toggle(item.id)}
              onQuantityChange={(quantity) => handleQuantityChange(item.id, quantity)}
              onRemove={() => handleRemove(item.id)}
            />
          ))}

          {!allSelected && !noneSelected ? (
            <p className="border-t border-border py-3 text-xs text-muted">
              Unticked items stay in your cart for later.
            </p>
          ) : null}
        </div>

        <div className="flex flex-col gap-4">
          <form onSubmit={handleApplyCoupon} className="rounded-xl border border-border bg-paper p-5">
            <label className="text-sm font-medium text-navy" htmlFor="coupon">
              Have a coupon?
            </label>
            {coupon ? (
              <div className="mt-2 flex items-center justify-between rounded-md bg-sage/10 px-3 py-2 text-sm text-sage-dark">
                <span className="inline-flex items-center gap-1.5">
                  <Tag className="h-3.5 w-3.5" />
                  {coupon.code}
                </span>
                <button
                  type="button"
                  onClick={handleRemoveCoupon}
                  disabled={couponBusy}
                  aria-label="Remove coupon"
                  className="text-sage-dark hover:opacity-70 disabled:opacity-50"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <div className="mt-2 flex gap-2">
                <Input
                  id="coupon"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  placeholder="CODE"
                  className="flex-1"
                />
                <Button type="submit" variant="outline" disabled={couponBusy}>
                  Apply
                </Button>
              </div>
            )}
            {coupon && totals.couponShortBy > 0 && !noneSelected ? (
              <p className="mt-1.5 text-xs text-gold-dark">
                Select ₹{totals.couponShortBy.toFixed(2)} more to use {coupon.code} on this order.
              </p>
            ) : null}
            {couponError ? <p className="mt-1.5 text-sm text-error">{couponError}</p> : null}
          </form>

          <OrderSummary
            totals={totals}
            couponCode={coupon?.code ?? null}
            title={allSelected ? "Order Summary" : `Order Summary · ${checkoutLabel}`}
          />

          <Button size="lg" className="hidden w-full lg:flex" disabled={noneSelected} onClick={goToCheckout}>
            {noneSelected ? "Select items to checkout" : `Proceed to Checkout (${checkoutLabel})`}
          </Button>
        </div>
      </div>

      {/* Phones: checkout bar pinned to the bottom, like a shopping app. */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-paper/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-10px_24px_-18px_rgba(30,42,74,0.45)] backdrop-blur-md lg:hidden">
        <div className="mx-auto flex max-w-md items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-xs text-muted">
              {noneSelected ? "No items selected" : `Total · ${checkoutLabel}`}
            </p>
            <p className="font-display text-xl leading-tight text-navy">₹{totals.totalAmount.toFixed(2)}</p>
          </div>
          <Button size="lg" className="shrink-0" disabled={noneSelected} onClick={goToCheckout}>
            Checkout
          </Button>
        </div>
      </div>
      <div aria-hidden className="h-16 lg:hidden" />
    </div>
  );
}
