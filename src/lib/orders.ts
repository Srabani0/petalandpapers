import { Prisma, type OrderStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  getOrCreateCart,
  computeCartTotals,
  selectCartItems,
  RUSH_ORDER_FEE,
  GIFT_WRAP_FEE,
} from "@/lib/cart";
import { ORDER_STATUS_LABEL } from "@/lib/order-status";
import { sendEmail } from "@/lib/email/brevo";
import { orderStatusEmail } from "@/lib/email/templates";
import { getAppUrl } from "@/lib/app-url";

type OrderWithPaymentAndItems = Prisma.OrderGetPayload<{
  include: { payment: true; items: true };
}>;
type OrderWithItems = Prisma.OrderGetPayload<{ include: { items: true } }>;

// Derived from the highest existing order number for the year, not a COUNT —
// a COUNT permanently desyncs from reality the moment any order row is ever
// deleted (a gap left behind still collides forever after). Zero-padding to
// a fixed width means lexicographic desc order matches numeric desc order.
export async function generateOrderNumber() {
  const year = new Date().getFullYear();
  const prefix = `PP-${year}-`;
  const latest = await prisma.order.findFirst({
    where: { orderNumber: { startsWith: prefix } },
    orderBy: { orderNumber: "desc" },
    select: { orderNumber: true },
  });
  const lastSeq = latest ? parseInt(latest.orderNumber.slice(prefix.length), 10) : 0;
  return `${prefix}${(lastSeq + 1).toString().padStart(5, "0")}`;
}

export interface CheckoutExtras {
  giftMessage?: string;
  scheduledDeliveryDate?: string;
  isRushOrder?: boolean;
  giftWrap?: boolean;
  /** Check out only these cart lines; omitted means the whole cart. */
  itemIds?: string[];
}

/**
 * Creates a PENDING order + payment record from the customer's cart — the
 * whole cart, or just the lines in `extras.itemIds` when the customer ticked
 * only some items. Unticked items stay in the cart for later.
 */
export async function createPendingOrder(
  userId: string,
  addressId: string,
  extras: CheckoutExtras = {},
): Promise<{ error: string } | { order: OrderWithPaymentAndItems }> {
  const address = await prisma.address.findUnique({ where: { id: addressId } });
  if (!address || address.userId !== userId) {
    return { error: "Delivery address not found." as const };
  }

  const cart = await getOrCreateCart(userId);
  if (cart.items.length === 0) return { error: "Your cart is empty." as const };

  const items = selectCartItems(cart, extras.itemIds);
  if (items.length === 0) return { error: "Select at least one item to check out." as const };
  if (extras.itemIds && items.length !== new Set(extras.itemIds).size) {
    // Something selected was removed (another tab, an earlier order…).
    return { error: "Your cart has changed. Please review it and try again." as const };
  }

  for (const item of items) {
    if (item.design) {
      // Studio designs are made to order (no stock), but must have a print
      // file that matches the saved canvas before anyone can pay for them.
      if (!item.design.printUrl) {
        return {
          error: `Please open and save your "${item.design.template.name}" design before checking out.` as const,
        };
      }
      continue;
    }
    if (item.quantity > item.product.stock) {
      return { error: `"${item.product.name}" only has ${item.product.stock} left in stock.` as const };
    }
  }

  const totals = computeCartTotals(cart, extras.itemIds);
  const rushFee = extras.isRushOrder ? RUSH_ORDER_FEE : 0;
  const giftWrapFee = extras.giftWrap ? GIFT_WRAP_FEE : 0;
  const totalAmount = totals.totalAmount + rushFee + giftWrapFee;

  // generateOrderNumber() derives the next number from a COUNT, which isn't
  // atomic — two checkouts landing close together (a double-click, a retry,
  // two different customers) can compute the same number. Retry on the
  // resulting unique-constraint conflict instead of letting it 500.
  let order: OrderWithPaymentAndItems | undefined;
  for (let attempt = 0; attempt < 5; attempt++) {
    const orderNumber = await generateOrderNumber();
    try {
      order = await prisma.order.create({
        data: {
          orderNumber,
          customerId: userId,
          addressId,
          addressSnapshot: {
            label: address.label,
            fullName: address.fullName,
            phone: address.phone,
            addressLine1: address.addressLine1,
            addressLine2: address.addressLine2,
            city: address.city,
            state: address.state,
            pincode: address.pincode,
          },
          // Only claim the coupon if it actually discounted these items.
          couponId: totals.couponDiscount > 0 ? cart.couponId : null,
          subtotal: totals.subtotal,
          discountAmount: totals.discountAmount,
          couponDiscount: totals.couponDiscount,
          deliveryCharge: totals.deliveryCharge,
          totalAmount,
          giftMessage: extras.giftMessage || null,
          scheduledDeliveryDate: extras.scheduledDeliveryDate
            ? new Date(extras.scheduledDeliveryDate)
            : null,
          isRushOrder: Boolean(extras.isRushOrder),
          rushFee,
          giftWrap: Boolean(extras.giftWrap),
          giftWrapFee,
          status: "PENDING",
          items: {
            create: items.map((item) => ({
              productId: item.productId,
              productSnapshot: item.design
                ? {
                    name: `${item.design.template.name} (${item.design.template.sizeLabel})`,
                    sku: item.product.sku,
                    price: item.unitPrice.toString(),
                    finalPrice: item.unitPrice.toString(),
                    imageUrl: item.design.previewUrl,
                    designId: item.design.id,
                    designPrintUrl: item.design.printUrl,
                  }
                : {
                    name: item.product.name,
                    sku: item.product.sku,
                    price: item.product.price.toString(),
                    finalPrice: item.product.finalPrice.toString(),
                    imageUrl: item.product.images[0]?.url ?? null,
                  },
              quantity: item.quantity,
              unitPrice: item.unitPrice,
              customizationId: item.customizationId,
              designId: item.designId,
            })),
          },
          payment: {
            create: {
              amount: totalAmount,
              status: "PENDING",
            },
          },
        },
        include: { payment: true, items: true },
      });
      break;
    } catch (err) {
      const isDuplicateOrderNumber =
        err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002";
      if (!isDuplicateOrderNumber || attempt === 4) throw err;
    }
  }
  if (!order) throw new Error("Couldn't generate a unique order number.");

  // Lock every design in this order: its print file is now part of an order
  // record and must never change. Further edits go into a copy.
  const designIds = items.flatMap((item) => (item.designId ? [item.designId] : []));
  if (designIds.length > 0) {
    await prisma.design.updateMany({ where: { id: { in: designIds } }, data: { status: "ORDERED" } });
  }

  return { order };
}

/**
 * Marks an order CONFIRMED: deducts stock, logs inventory movement, links
 * approved customization requests, credits coupon usage, and removes the
 * ordered lines from the customer's cart (anything they left unticked stays). Shared by both the online-payment and cash-on-delivery
 * confirmation paths.
 */
async function finalizeConfirmedOrder(tx: Prisma.TransactionClient, order: OrderWithItems) {
  const confirmed = await tx.order.update({
    where: { id: order.id },
    data: { status: "CONFIRMED" },
    include: { items: true },
  });

  for (const item of confirmed.items) {
    if (item.designId) continue; // made-to-order studio design — no stock to deduct

    const product = await tx.product.findUnique({ where: { id: item.productId } });
    if (!product) continue;

    const quantityAfter = Math.max(0, product.stock - item.quantity);
    await tx.product.update({
      where: { id: item.productId },
      data: {
        stock: quantityAfter,
        status: quantityAfter === 0 ? "OUT_OF_STOCK" : product.status,
      },
    });
    await tx.inventoryLog.create({
      data: {
        productId: item.productId,
        changeType: "ORDER_DEDUCTION",
        quantityBefore: product.stock,
        quantityChange: -item.quantity,
        quantityAfter,
        reason: `Order ${confirmed.orderNumber}`,
        orderId: confirmed.id,
        performedBy: confirmed.customerId,
      },
    });

    if (item.customizationId) {
      await tx.customizationRequest.update({
        where: { id: item.customizationId },
        data: { orderId: confirmed.id, status: "RECEIVED" },
      });
    }
  }

  if (confirmed.couponId) {
    await tx.coupon.update({
      where: { id: confirmed.couponId },
      data: { usedCount: { increment: 1 } },
    });
  }

  const cart = await tx.cart.findUnique({ where: { userId: confirmed.customerId } });
  if (cart) {
    await tx.cartItem.deleteMany({
      where: { cartId: cart.id, OR: orderedCartLineFilters(confirmed.items) },
    });
    if (confirmed.couponId) {
      await tx.cart.update({ where: { id: cart.id }, data: { couponId: null } });
    }
  }

  return confirmed;
}

/**
 * Cart lines that an order's items came from. Order items don't keep the cart
 * line id, so match the way cart lines are unique: by design, by
 * customization request, or (for plain products) by product.
 */
export function orderedCartLineFilters(
  items: { productId: string; designId: string | null; customizationId: string | null }[],
): Prisma.CartItemWhereInput[] {
  const designIds = items.flatMap((i) => (i.designId ? [i.designId] : []));
  const customizationIds = items.flatMap((i) =>
    !i.designId && i.customizationId ? [i.customizationId] : [],
  );
  const productIds = items.flatMap((i) => (!i.designId && !i.customizationId ? [i.productId] : []));
  const filters: Prisma.CartItemWhereInput[] = [];
  if (designIds.length) filters.push({ designId: { in: designIds } });
  if (customizationIds.length) filters.push({ customizationId: { in: customizationIds } });
  if (productIds.length) {
    filters.push({ productId: { in: productIds }, designId: null, customizationId: null });
  }
  // An empty OR matches nothing in Prisma — so nothing gets deleted.
  return filters;
}

/**
 * Idempotent (NFR-REL-04): if this order's payment is already marked
 * SUCCESS, returns the existing order rather than re-applying side effects.
 */
export async function confirmOrderPayment(
  orderId: string,
  razorpay: { orderId: string | null; paymentId: string; signature: string | null },
): Promise<{ error: string } | { order: OrderWithPaymentAndItems | OrderWithItems }> {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { payment: true, items: true },
  });
  if (!order || !order.payment) return { error: "Order not found." as const };

  if (order.payment.status === "SUCCESS") {
    return { order };
  }

  const updated = await prisma.$transaction(async (tx) => {
    await tx.payment.update({
      where: { id: order.payment!.id },
      data: {
        status: "SUCCESS",
        razorpayOrderId: razorpay.orderId,
        razorpayPaymentId: razorpay.paymentId,
        razorpaySignature: razorpay.signature,
      },
    });

    return finalizeConfirmedOrder(tx, order);
  });

  return { order: updated };
}

/**
 * Cash on delivery: the order is confirmed immediately — there's no payment
 * gateway step to wait on. The Payment row is tagged `method: COD` and stays
 * `PENDING` (cash hasn't actually changed hands yet); an admin marks it
 * SUCCESS once collected at delivery.
 */
export async function createCodOrder(
  userId: string,
  addressId: string,
  extras: CheckoutExtras = {},
): Promise<{ error: string } | { order: OrderWithItems }> {
  const pending = await createPendingOrder(userId, addressId, extras);
  if ("error" in pending) return pending;

  const updated = await prisma.$transaction(async (tx) => {
    await tx.payment.update({
      where: { id: pending.order.payment!.id },
      data: { method: "COD" },
    });

    return finalizeConfirmedOrder(tx, pending.order);
  });

  return { order: updated };
}

/**
 * Admin-driven status change. Admins can jump directly to any status (not
 * just the next/previous step) — the order detail page exposes the full
 * status list. Restocks items when an order newly enters CANCELLED/REFUNDED,
 * but only if stock was actually deducted for this order (i.e. it had
 * already moved past PENDING — see `confirmOrderPayment`) and it wasn't
 * already in a terminal state, so re-saving the same status (or an
 * already-cancelled/refunded order) can't double-credit inventory.
 */
export async function updateOrderStatus(
  orderId: string,
  adminId: string,
  input: { status: OrderStatus; trackingNumber?: string; courierName?: string; adminNotes?: string },
): Promise<{ error: string } | { order: OrderWithPaymentAndItems }> {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { items: true, customer: { select: { name: true, email: true } } },
  });
  if (!order) return { error: "Order not found." as const };

  const shouldRestock =
    input.status !== order.status &&
    (input.status === "CANCELLED" || input.status === "REFUNDED") &&
    order.status !== "PENDING" &&
    order.status !== "CANCELLED" &&
    order.status !== "REFUNDED";

  const updated = await prisma.$transaction(async (tx) => {
    const result = await tx.order.update({
      where: { id: orderId },
      data: {
        status: input.status,
        trackingNumber: input.trackingNumber ?? order.trackingNumber,
        courierName: input.courierName ?? order.courierName,
        adminNotes: input.adminNotes ?? order.adminNotes,
      },
      include: { payment: true, items: true },
    });

    if (shouldRestock) {
      for (const item of order.items) {
        if (item.designId) continue; // studio designs never deducted stock
        const product = await tx.product.findUnique({ where: { id: item.productId } });
        if (!product) continue;

        const quantityAfter = product.stock + item.quantity;
        await tx.product.update({
          where: { id: item.productId },
          data: {
            stock: quantityAfter,
            status: product.status === "OUT_OF_STOCK" ? "ACTIVE" : product.status,
          },
        });
        await tx.inventoryLog.create({
          data: {
            productId: item.productId,
            changeType: "RETURN",
            quantityBefore: product.stock,
            quantityChange: item.quantity,
            quantityAfter,
            reason: `Order ${order.orderNumber} ${input.status.toLowerCase()}`,
            orderId: order.id,
            performedBy: adminId,
          },
        });
      }
    }

    return result;
  });

  const orderUrl = `${getAppUrl()}/orders/${order.id}`;
  await sendEmail({
    to: order.customer.email,
    toName: order.customer.name,
    subject: `Order ${order.orderNumber} — ${ORDER_STATUS_LABEL[input.status]}`,
    html: orderStatusEmail({
      name: order.customer.name,
      orderNumber: order.orderNumber,
      statusLabel: ORDER_STATUS_LABEL[input.status],
      trackingNumber: updated.trackingNumber,
      courierName: updated.courierName,
      orderUrl,
    }),
  });

  return { order: updated };
}
