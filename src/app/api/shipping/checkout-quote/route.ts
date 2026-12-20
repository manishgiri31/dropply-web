import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { requireAuth } from "@/lib/auth/rbac";
import {
  calculateCartonsWeightKg,
  calculateShippingRate,
  checkServiceability,
  getDefaultPickupPincode,
} from "@/lib/shiprocket";

const schema = z.object({
  destinationPincode: z.string().regex(/^\d{6}$/),
  destinationState: z.string().min(2).optional(),
  paymentMode: z.enum(["FULL_100", "ADVANCE_20", "UPI_MANUAL"]).default("FULL_100"),
});

export async function POST(req: NextRequest) {
  const guard = await requireAuth(["BUYER"]);
  if (!guard.ok) return guard.response;

  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Valid 6-digit destination PIN required" }, { status: 400 });
    }

    const buyer = await prisma.buyer.findUnique({ where: { userId: guard.auth.userId } });
    if (!buyer) return NextResponse.json({ error: "Buyer not found" }, { status: 404 });

    const cart = await prisma.cart.findUnique({
      where: { buyerId: buyer.id },
      include: { items: { include: { variant: true } } },
    });

    const items = cart?.items || [];
    const totalWeightKg = calculateCartonsWeightKg(
      items.map((it) => ({
        weightGrams: it.variant.weightGrams,
        lengthCm: it.variant.lengthCm,
        breadthCm: it.variant.breadthCm,
        heightCm: it.variant.heightCm,
        packsQty: it.packsQty,
      }))
    );

    const originPin = getDefaultPickupPincode();
    const serviceability = await checkServiceability(parsed.data.destinationPincode, {
      pickupPincode: originPin,
      weightKg: Math.max(0.5, totalWeightKg),
      cod: parsed.data.paymentMode === "ADVANCE_20",
    });
    const rate = await calculateShippingRate({
      originPincode: originPin,
      destinationPincode: parsed.data.destinationPincode,
      weightKg: Math.max(0.5, totalWeightKg),
      paymentMode: parsed.data.paymentMode === "ADVANCE_20" ? "COD" : "Prepaid",
      placeOfSupply: buyer.stateCode,
    });

    return NextResponse.json({
      serviceability,
      totalWeightKg,
      shippingCost: rate.shippingCost,
      provider: rate.source,
    });
  } catch (err) {
    console.error("Checkout quote error:", err);
    return NextResponse.json({ error: "Failed to quote shipping" }, { status: 500 });
  }
}
