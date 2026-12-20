import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { requireAuth } from "@/lib/auth/rbac";
import { computeOrderLines, resolveSlabPrice } from "@/lib/pricing/slab";
import { splitGstByPlaceOfSupply } from "@/lib/tax/gst-split";
import { roundToPaise } from "@/lib/pricing/round";
import { calculateCartonsWeightKg, calculateShippingRate } from "@/lib/shiprocket";

const upsertCartSchema = z.object({
  variantId: z.string().min(1),
  packsQty: z.number().int().min(1),
});

async function buildLiveCartPayload(
  buyerId: string,
  stateCode: string,
  destPincode: string
) {
  const cart = await prisma.cart.findUnique({
    where: { buyerId },
    include: {
      items: {
        include: {
          variant: {
            include: {
              pricingSlabs: { orderBy: { minPacks: "asc" } },
              product: {
                include: {
                  supplier: {
                    select: {
                      id: true,
                      firmName: true,
                      supplierCode: true,
                      warehouses: {
                        orderBy: [{ isActive: "desc" }, { createdAt: "asc" }],
                        take: 1,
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
    return {
      items: [],
      supplierGroups: [],
      subtotal: 0,
      gstAmount: 0,
      cgstAmount: 0,
      sgstAmount: 0,
      igstAmount: 0,
      shippingCost: 0,
      grandTotal: 0,
      totalSavings: 0,
      totalWeightKg: 0,
    };
  }

  let totalSavings = 0;
  const resolvedItems = cart.items.map((ci) => {
    const v = ci.variant;
    const slab = resolveSlabPrice(v, v.pricingSlabs, ci.packsQty);
    totalSavings = roundToPaise(totalSavings + slab.savingsPerPack * ci.packsQty);

    return {
      cartItemId: ci.id,
      variantId: v.id,
      variantSku: v.variantSku,
      productId: v.product.id,
      productSlug: v.product.slug,
      productName: v.product.name,
      supplierId: v.product.supplierId,
      supplierName: v.product.supplier.firmName,
      supplierCode: v.product.supplier.supplierCode,
      originPincode:
        v.product.supplier.warehouses[0]?.pincode ||
        process.env.SHIPROCKET_ORIGIN_PINCODE ||
        "135001",
      packLabel: v.packLabel,
      sizeSpec: v.sizeSpec,
      unitsPerPack: v.unitsPerPack,
      moqPacks: v.moqPacks,
      stockPacks: v.stockPacks,
      hsnCode: v.product.hsnCode,
      gstRate: v.product.gstRate,
      packsQty: ci.packsQty,
      supplierUnitPrice: v.supplierPrice,
      buyerUnitPrice: slab.buyerUnitPrice,
      baseBuyerPrice: slab.baseBuyerPrice,
      tierLabel: slab.tierLabel,
      savingsPercent: slab.savingsPercent,
      weightGrams: v.weightGrams,
      lengthCm: v.lengthCm,
      breadthCm: v.breadthCm,
      heightCm: v.heightCm,
      image: v.product.images[0] ?? null,
    };
  });

  const computed = computeOrderLines(resolvedItems);
  const gstSplit = splitGstByPlaceOfSupply(computed.gstAmount, stateCode);

  const supplierGroupMap = new Map<
    string,
    {
      supplierId: string;
      supplierCode: string;
      supplierName: string;
      originPincode: string;
      itemsCount: number;
      subtotal: number;
      weightKg: number;
      shippingCost: number;
    }
  >();

  for (const item of resolvedItems) {
    const line = computed.lines.find((l) => l.variantId === item.variantId)!;
    const existing = supplierGroupMap.get(item.supplierId);
    const weightKg = roundToPaise((item.weightGrams * item.packsQty) / 1000);
    if (existing) {
      existing.itemsCount += 1;
      existing.subtotal = roundToPaise(existing.subtotal + line.lineSubtotal);
      existing.weightKg = roundToPaise(existing.weightKg + weightKg);
    } else {
      supplierGroupMap.set(item.supplierId, {
        supplierId: item.supplierId,
        supplierCode: item.supplierCode,
        supplierName: item.supplierName,
        originPincode: item.originPincode,
        itemsCount: 1,
        subtotal: line.lineSubtotal,
        weightKg,
        shippingCost: 0,
      });
    }
  }

  let totalShippingCost = 0;
  let totalWeightKg = 0;
  for (const [supplierId, group] of supplierGroupMap.entries()) {
    const supItems = resolvedItems.filter((i) => i.supplierId === supplierId);
    const chargeableKg = calculateCartonsWeightKg(supItems);
    const rate = await calculateShippingRate({
      originPincode: group.originPincode,
      destinationPincode: destPincode,
      weightKg: chargeableKg,
      paymentMode: "Prepaid",
      placeOfSupply: stateCode,
    });
    group.weightKg = chargeableKg;
    group.shippingCost = rate.shippingCost;
    totalShippingCost = roundToPaise(totalShippingCost + rate.shippingCost);
    totalWeightKg = roundToPaise(totalWeightKg + chargeableKg);
  }

  const grandTotal = roundToPaise(
    computed.subtotal + computed.gstAmount + totalShippingCost
  );

  return {
    items: resolvedItems.map((item) => {
      const line = computed.lines.find((l) => l.variantId === item.variantId)!;
      return {
        ...item,
        lineSubtotal: line.lineSubtotal,
        lineGstAmount: line.lineGstAmount,
        lineTotal: line.lineTotal,
      };
    }),
    supplierGroups: Array.from(supplierGroupMap.values()),
    subtotal: computed.subtotal,
    gstAmount: computed.gstAmount,
    cgstAmount: gstSplit.cgstAmount,
    sgstAmount: gstSplit.sgstAmount,
    igstAmount: gstSplit.igstAmount,
    placeOfSupply: gstSplit.placeOfSupply,
    isIntraState: gstSplit.isIntraState,
    shippingCost: totalShippingCost,
    grandTotal,
    totalSavings,
    totalWeightKg,
  };
}

export async function GET(req: NextRequest) {
  const guard = await requireAuth(["BUYER"]);
  if (!guard.ok) return guard.response;

  const buyer = await prisma.buyer.findUnique({
    where: { userId: guard.auth.userId },
  });
  if (!buyer) {
    return NextResponse.json({ error: "Buyer profile not found" }, { status: 404 });
  }

  const stateCode =
    new URL(req.url).searchParams.get("stateCode") || buyer.stateCode;

  const cartPayload = await buildLiveCartPayload(
    buyer.id,
    stateCode,
    buyer.pincode
  );
  return NextResponse.json(cartPayload);
}

export async function POST(req: NextRequest) {
  const guard = await requireAuth(["BUYER"]);
  if (!guard.ok) return guard.response;

  try {
    const buyer = await prisma.buyer.findUnique({
      where: { userId: guard.auth.userId },
    });
    if (!buyer) {
      return NextResponse.json({ error: "Buyer profile not found" }, { status: 404 });
    }

    const body = await req.json();
    const parsed = upsertCartSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const variant = await prisma.productVariant.findUnique({
      where: { id: parsed.data.variantId },
      include: { pricingSlabs: true, product: true },
    });

    if (!variant || !variant.isActive || !variant.product.isActive) {
      return NextResponse.json({ error: "Variant unavailable" }, { status: 404 });
    }

    const cart = await prisma.cart.upsert({
      where: { buyerId: buyer.id },
      update: {},
      create: { buyerId: buyer.id },
    });

    const existing = await prisma.cartItem.findUnique({
      where: { cartId_variantId: { cartId: cart.id, variantId: variant.id } },
    });

    const targetQty = (existing?.packsQty ?? 0) + parsed.data.packsQty;
    if (targetQty > variant.stockPacks) {
      return NextResponse.json(
        { error: `Only ${variant.stockPacks} pack(s) currently in stock` },
        { status: 409 }
      );
    }

    try {
      resolveSlabPrice(variant, variant.pricingSlabs, targetQty);
    } catch (e) {
      return NextResponse.json(
        { error: e instanceof Error ? e.message : "Invalid MOQ quantity" },
        { status: 400 }
      );
    }

    await prisma.cartItem.upsert({
      where: { cartId_variantId: { cartId: cart.id, variantId: variant.id } },
      update: { packsQty: targetQty },
      create: { cartId: cart.id, variantId: variant.id, packsQty: targetQty },
    });

    const cartPayload = await buildLiveCartPayload(
      buyer.id,
      buyer.stateCode,
      buyer.pincode
    );
    return NextResponse.json(cartPayload, { status: 201 });
  } catch (err) {
    console.error("Add to cart error:", err);
    return NextResponse.json({ error: "Failed to update cart" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const guard = await requireAuth(["BUYER"]);
  if (!guard.ok) return guard.response;

  try {
    const buyer = await prisma.buyer.findUnique({
      where: { userId: guard.auth.userId },
    });
    if (!buyer) {
      return NextResponse.json({ error: "Buyer profile not found" }, { status: 404 });
    }

    const body = await req.json();
    const parsed = upsertCartSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const cart = await prisma.cart.findUnique({ where: { buyerId: buyer.id } });
    if (!cart) {
      return NextResponse.json({ error: "Cart not found" }, { status: 404 });
    }

    const variant = await prisma.productVariant.findUnique({
      where: { id: parsed.data.variantId },
      include: { pricingSlabs: true },
    });
    if (!variant || !variant.isActive) {
      return NextResponse.json({ error: "Variant unavailable" }, { status: 404 });
    }

    if (parsed.data.packsQty > variant.stockPacks) {
      return NextResponse.json(
        { error: `Only ${variant.stockPacks} pack(s) currently in stock` },
        { status: 409 }
      );
    }

    try {
      resolveSlabPrice(variant, variant.pricingSlabs, parsed.data.packsQty);
    } catch (e) {
      return NextResponse.json(
        { error: e instanceof Error ? e.message : "Invalid MOQ quantity" },
        { status: 400 }
      );
    }

    await prisma.cartItem.update({
      where: {
        cartId_variantId: { cartId: cart.id, variantId: variant.id },
      },
      data: { packsQty: parsed.data.packsQty },
    });

    const cartPayload = await buildLiveCartPayload(
      buyer.id,
      buyer.stateCode,
      buyer.pincode
    );
    return NextResponse.json(cartPayload);
  } catch (err) {
    console.error("Patch cart error:", err);
    return NextResponse.json(
      { error: "Failed to update cart quantity" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const guard = await requireAuth(["BUYER"]);
  if (!guard.ok) return guard.response;

  const buyer = await prisma.buyer.findUnique({
    where: { userId: guard.auth.userId },
  });
  if (!buyer) {
    return NextResponse.json({ error: "Buyer profile not found" }, { status: 404 });
  }

  const cart = await prisma.cart.findUnique({ where: { buyerId: buyer.id } });
  if (!cart) {
    return NextResponse.json({ items: [], grandTotal: 0 });
  }

  const variantId = new URL(req.url).searchParams.get("variantId");
  if (variantId) {
    await prisma.cartItem.deleteMany({
      where: { cartId: cart.id, variantId },
    });
  } else {
    await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
  }

  const cartPayload = await buildLiveCartPayload(
    buyer.id,
    buyer.stateCode,
    buyer.pincode
  );
  return NextResponse.json(cartPayload);
}
