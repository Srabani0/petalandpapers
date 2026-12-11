import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Container, Section } from "@/components/ui/Container";
import { getCurrentUser } from "@/lib/auth/session";
import { getOrCreateCart, computeCartTotals, selectCartItems } from "@/lib/cart";
import { parseItemIds } from "@/lib/cart-totals";
import { toCartItemView } from "@/lib/cart-view";
import { prisma } from "@/lib/prisma";
import { CheckoutView } from "@/components/cart/CheckoutView";

export const metadata: Metadata = {
  title: "Checkout",
  robots: { index: false, follow: false },
};

export default async function CheckoutPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await getCurrentUser();
  if (!session) redirect("/login?from=/checkout");

  const cart = await getOrCreateCart(session.sub);
  if (cart.items.length === 0) redirect("/cart");

  // `?items=a,b` → the customer ticked only some of their cart. Ids that are
  // no longer in the cart are dropped; if none are left, back to the cart.
  const requested = parseItemIds((await searchParams).items);
  const selected = selectCartItems(cart, requested);
  if (selected.length === 0) redirect("/cart");
  const itemIds = selected.length < cart.items.length ? selected.map((item) => item.id) : undefined;

  const totals = computeCartTotals(cart, itemIds);
  const addresses = await prisma.address.findMany({
    where: { userId: session.sub },
    orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
  });

  return (
    <Section>
      <Container>
        <h1 className="font-display text-3xl text-navy">Checkout</h1>
        <div className="mt-8">
          <CheckoutView
            addresses={addresses}
            totals={totals}
            couponCode={cart.coupon?.code ?? null}
            items={selected.map((item) => toCartItemView({ ...item, unitPrice: item.unitPrice.toString() }))}
            itemIds={itemIds}
            leftInCart={cart.items.length - selected.length}
          />
        </div>
      </Container>
    </Section>
  );
}
