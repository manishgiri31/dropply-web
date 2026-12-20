import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { requireAuth } from "@/lib/auth/rbac";
import { enforceRateLimit } from "@/lib/auth/rate-limit";
import { computeOrderLines, resolveSlabPrice } from "@/lib/pricing/slab";
import { splitGstByPlaceOfSupply } from "@/lib/tax/gst-split";
import { roundToPaise } from "@/lib/pricing/round";
import { calculateCartonsWeightKg, calculateShippingRate } from "@/lib/shiprocket";

const createOrderSchema = z.object({
  paymentMode: z.enum(["FULL_100", "ADVANCE_20", "UPI_MANUAL"]),
  shippingName: z.string().min(2).optional(),
  shippingPhone: z.string().regex(/^[6-9]\d{9}$/).optional(),
  shippingAddress: z.string().min(5).optional(),
  shippingCity: z.string().min(2).optional(),
  shippingState: z.string().min(2).optional(),
  placeOfSupply: z.string().regex(/^\d{2}$/).optional(),
  shippingPincode: z.string().regex(/^\d{6}$/).optional(),
});

export async function GET() {
  const guard = await requireAuth(["BUYER"]);
  if (!guard.ok) return guard.response;

  const buyer = await prisma.buyer.findUnique({
    where: { userId: guard.auth.userId },
  });
  if (!buyer) {
    return NextResponse.json({ error: "Buyer profile not found" }, { status: 404 });
  }

  const orders = await prisma.order.findMany({
    where: { buyerId: buyer.id },
    orderBy: { createdAt: "desc" },
    include: {
      items: true,
      subOrders: {
        select: {
          id: true,
          subOrderNumber: true,
          status: true,
          waybill: true,
          courierName: true,
          trackingUrl: true,
          dispatchedAt: true,
          deliveredAt: true,
        },
      },
      invoice: true,
      cancellation: true,
      payments: {
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          provider: true,
          amount: true,
          status: true,
          utrNumber: true,
          createdAt: true,
        },
      },
    },
  });

  return NextResponse.json({ orders });
}

export async function POST(req: NextRequest) {
  const guard = await requireAuth(["BUYER"]);
  if (!guard.ok) return guard.response;

  const limited = await enforceRateLimit(req, "ORDER_CREATE", guard.auth.userId);
  if (limited) return limited;

  const idempotencyKey = req.headers.get("idempotency-key")?.trim();
  if (!idempotencyKey) {
    return NextResponse.json(
      { error: "Idempotency-Key header is required" },
      { status: 400 }
    );
  }

  try {
    const buyer = await prisma.buyer.findUnique({
      where: { userId: guard.auth.userId },
      include: { user: { select: { mobile: true } } },
    });
    if (!buyer) {
      return NextResponse.json({ error: "Buyer profile not found" }, { status: 404 });
    }
    if (buyer.status !== "ACTIVE") {
      return NextResponse.json(
        { error: "Buyer account is not active for ordering" },
        { status: 403 }
      );
    }

    const existingOrder = await prisma.order.findUnique({
      where: {
        buyerId_idempotencyKey: {
          buyerId: buyer.id,
          idempotencyKey,
        },
      },
      include: { items: true, payments: true, invoice: true },
    });

    if (existingOrder) {
      return NextResponse.json({ order: existingOrder, replayed: true });
    }

    const body = await req.json();
    const parsed = createOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const cart = await prisma.cart.findUnique({
      where: { buyerId: buyer.id },
      include: {
        items: {
          include: {
            variant: {
              include: {
                pricingSlabs: true,
                product: {
                  include: {
                    supplier: {
                      include: {
                        warehouses: {
                          orderBy: [{ isActive: "desc" }, { createdAt: "asc" }],
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!cart || cart.items.length === 0) {
      return NextResponse.json({ error: "Cart is empty" }, { status: 400 });
    }

    const placeOfSupply = parsed.data.placeOfSupply ?? buyer.stateCode;
    const shippingName = parsed.data.shippingName ?? buyer.firmName;
    const shippingPhone = parsed.data.shippingPhone ?? buyer.user.mobile;
    const shippingAddress =
      parsed.data.shippingAddress ??
      [buyer.addressLine1, buyer.addressLine2].filter(Boolean).join(", ");
    const shippingCity = parsed.data.shippingCity ?? buyer.city;
    const shippingState = parsed.data.shippingState ?? buyer.state;
    const shippingPincode = parsed.data.shippingPincode ?? buyer.pincode;

    const lineInputs = [];
    const packagesBySupplier = new Map<
      string,
      {
        originPincode: string;
        lines: Array<{
          weightGrams: number;
          lengthCm: number;
          breadthCm: number;
          heightCm: number;
          packsQty: number;
        }>;
      }
    >();

    for (const ci of cart.items) {
      const v = ci.variant;
      if (
        !v.isActive ||
        !v.product.isActive ||
        v.product.supplier.status !== "ACTIVE"
      ) {
        return NextResponse.json(
          { error: `${v.product.name} is no longer available` },
          { status: 409 }
        );
      }

      const warehouse = v.product.supplier.warehouses[0];
      if (!warehouse) {
        return NextResponse.json(
          {
            error: `Supplier for ${v.product.name} has not configured a pickup warehouse yet`,
          },
          { status: 409 }
        );
      }

      if (ci.packsQty > v.stockPacks) {
        return NextResponse.json(
          { error: `Insufficient stock for ${v.product.name} (${v.packLabel})` },
          { status: 409 }
        );
      }

      const resolved = resolveSlabPrice(v, v.pricingSlabs, ci.packsQty);

      lineInputs.push({
        variantId: v.id,
        supplierId: v.product.supplierId,
        productName: v.product.name,
        packLabel: v.packLabel,
        hsnCode: v.product.hsnCode,
        gstRate: v.product.gstRate,
        packsQty: ci.packsQty,
        supplierUnitPrice: v.supplierPrice,
        buyerUnitPrice: resolved.buyerUnitPrice,
      });

      const entry = packagesBySupplier.get(v.product.supplierId) ?? {
        originPincode: warehouse.pincode,
        lines: [],
      };
      entry.lines.push({
        weightGrams: v.weightGrams,
        lengthCm: v.lengthCm,
        breadthCm: v.breadthCm,
        heightCm: v.heightCm,
        packsQty: ci.packsQty,
      });
      packagesBySupplier.set(v.product.supplierId, entry);
    }

    const computed = computeOrderLines(lineInputs);
    const gstSplit = splitGstByPlaceOfSupply(computed.gstAmount, placeOfSupply);

    let shippingCost = 0;
    for (const group of packagesBySupplier.values()) {
      const weightKg = calculateCartonsWeightKg(group.lines);
      const rate = await calculateShippingRate({
        originPincode: group.originPincode,
        destinationPincode: shippingPincode,
        weightKg,
        paymentMode: parsed.data.paymentMode === "ADVANCE_20" ? "COD" : "Prepaid",
        placeOfSupply,
      });
      shippingCost = roundToPaise(shippingCost + rate.shippingCost);
    }

    const grandTotal = roundToPaise(
      computed.subtotal + computed.gstAmount + shippingCost
    );

    const amountDueNow =
      parsed.data.paymentMode === "ADVANCE_20"
        ? roundToPaise(grandTotal * 0.2)
        : grandTotal;

    const orderNumber = `DRP-${new Date().getFullYear()}-${crypto.randomInt(
      100000,
      999999
    )}`;

    const order = await prisma.$transaction(async (tx) => {
      const created = await tx.order.create({
        data: {
          orderNumber,
          buyerId: buyer.id,
          idempotencyKey,
          status: "PENDING",
          paymentMode: parsed.data.paymentMode,
          paymentStatus: "UNPAID",
          stockReserved: false,
          subtotal: computed.subtotal,
          gstAmount: computed.gstAmount,
          cgstAmount: gstSplit.cgstAmount,
          sgstAmount: gstSplit.sgstAmount,
          igstAmount: gstSplit.igstAmount,
          shippingCost,
          grandTotal,
          amountPaid: 0,
          amountDue: grandTotal,
          shippingName,
          shippingPhone,
          shippingAddress,
          shippingCity,
          shippingState,
          placeOfSupply: gstSplit.placeOfSupply,
          shippingPincode,
          items: {
            create: computed.lines.map((line) => ({
              variantId: line.variantId,
              supplierId: line.supplierId,
              productName: line.productName,
              packLabel: line.packLabel,
              hsnCode: line.hsnCode,
              gstRate: line.gstRate,
              packsQty: line.packsQty,
              supplierUnitPrice: line.supplierUnitPrice,
              buyerUnitPrice: line.buyerUnitPrice,
              lineSubtotal: line.lineSubtotal,
              lineGstAmount: line.lineGstAmount,
              lineTotal: line.lineTotal,
            })),
          },
          events: {
            create: {
              type: "ORDER_CREATED",
              reason: `Order placed via ${parsed.data.paymentMode}`,
            },
          },
        },
        include: { items: true },
      });

      await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
      return created;
    });

    return NextResponse.json(
      {
        order,
        payableNow: amountDueNow,
        replayed: false,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Create order error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create order" },
      { status: 500 }
    );
  }
}
