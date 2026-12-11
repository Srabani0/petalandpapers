import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Container, Section } from "@/components/ui/Container";
import { getCurrentUser } from "@/lib/auth/session";
import { getOrCreateCart } from "@/lib/cart";
import { CartView } from "@/components/cart/CartView";
import { toCartItemView } from "@/lib/cart-view";

export const metadata: Metadata = {
  title: "Your Cart",
  robots: { index: false, follow: false },
};

export default async function CartPage() {
  const session = await getCurrentUser();
  if (!session) redirect("/login?from=/cart");

  const cart = await getOrCreateCart(session.sub);

  return (
    <Section>
      <Container>
        <h1 className="font-display text-3xl text-navy">Your Cart</h1>
        <div className="mt-8">
          <CartView
            initialItems={cart.items.map((item) =>
              toCartItemView({
                id: item.id,
                productId: item.productId,
                quantity: item.quantity,
                unitPrice: item.unitPrice.toString(),
                customizationId: item.customizationId,
                product: {
                  name: item.product.name,
                  price: item.product.price.toString(),
                  stock: item.product.stock,
                  images: item.product.images,
                },
                design: item.design,
              }),
            )}
            initialCoupon={
              cart.coupon
                ? {
                    code: cart.coupon.code,
                    type: cart.coupon.type,
                    value: Number(cart.coupon.value),
                    maxDiscountAmount:
                      cart.coupon.maxDiscountAmount === null ? null : Number(cart.coupon.maxDiscountAmount),
                    minOrderValue: Number(cart.coupon.minOrderValue),
                  }
                : null
            }
          />
        </div>
      </Container>
    </Section>
  );
}
