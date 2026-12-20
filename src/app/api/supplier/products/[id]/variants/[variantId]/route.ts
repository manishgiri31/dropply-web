import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { requireAuth } from "@/lib/auth/rbac";
import { generateDefaultMarginPricing } from "@/lib/pricing/slab";

const patchVariantSchema = z.object({
  stockPacks: z.number().int().min(0).optional(),
  supplierPrice: z.number().positive().optional(),
  moqPacks: z.number().int().min(1).optional(),
  isActive: z.boolean().optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string; variantId: string }> }
) {
  const guard = await requireAuth(["SUPPLIER", "ADMIN", "SUPER_ADMIN"]);
  if (!guard.ok) return guard.response;

  try {
    const { id: productId, variantId } = await context.params;
    const body = await req.json();
    const parsed = patchVariantSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const variant = await prisma.productVariant.findUnique({
      where: { id: variantId },
      include: {
        product: { include: { supplier: true } },
      },
    });

    if (!variant || variant.productId !== productId) {
      return NextResponse.json({ error: "Variant not found" }, { status: 404 });
    }

    if (
      guard.auth.role === "SUPPLIER" &&
      variant.product.supplier.userId !== guard.auth.userId
    ) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const data = parsed.data;
    const updated = await prisma.$transaction(async (tx) => {
      let baseBuyerPrice = variant.baseBuyerPrice;

      if (data.supplierPrice !== undefined) {
        const marginPricing = generateDefaultMarginPricing(
          data.supplierPrice,
          variant.product.supplier.defaultMarginPercent
        );
        baseBuyerPrice = marginPricing.baseBuyerPrice;

        await tx.pricingSlab.deleteMany({ where: { variantId } });
        await tx.pricingSlab.createMany({
          data: marginPricing.slabs.map((s) => ({ ...s, variantId })),
        });
      }

      return tx.productVariant.update({
        where: { id: variantId },
        data: {
          ...(data.stockPacks !== undefined ? { stockPacks: data.stockPacks } : {}),
          ...(data.supplierPrice !== undefined
            ? { supplierPrice: data.supplierPrice, baseBuyerPrice }
            : {}),
          ...(data.moqPacks !== undefined ? { moqPacks: data.moqPacks } : {}),
          ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
        },
        include: { pricingSlabs: { orderBy: { minPacks: "asc" } } },
      });
    });

    return NextResponse.json({ variant: updated });
  } catch (err) {
    console.error("Patch variant error:", err);
    return NextResponse.json({ error: "Failed to update variant" }, { status: 500 });
  }
}
