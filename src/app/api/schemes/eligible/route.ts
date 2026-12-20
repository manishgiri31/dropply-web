import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireAuth } from "@/lib/auth/rbac";
import { resolveSlabPrice } from "@/lib/pricing/slab";
import { computeSchemeBenefitPool } from "@/lib/schemes/pricing";

export async function GET() {
  const guard = await requireAuth(["BUYER"]);
  if (!guard.ok) return guard.response;

  const buyer = await prisma.buyer.findUnique({ where: { userId: guard.auth.userId } });
  if (!buyer) return NextResponse.json({ schemes: [] });

  const cart = await prisma.cart.findUnique({
    where: { buyerId: buyer.id },
    include: {
      items: {
        where: { isSchemeItem: false },
        include: {
          variant: {
            include: {
              product: { select: { categoryId: true } },
              pricingSlabs: { orderBy: { minPacks: "asc" } },
            },
          },
        },
      },
    },
  });

  const taxableSubtotal = (cart?.items || []).reduce((acc, item) => {
    const resolved = resolveSlabPrice(
      { moqPacks: item.variant.moqPacks, baseBuyerPrice: item.variant.baseBuyerPrice },
      item.variant.pricingSlabs,
      item.packsQty
    );
    return acc + resolved.buyerUnitPrice * item.packsQty;
  }, 0);

  const now = new Date();
  const schemes = await prisma.scheme.findMany({
    where: {
      isActive: true,
      startsAt: { lte: now },
      endsAt: { gte: now },
    },
    include: { eligibleCategories: { select: { categoryId: true } } },
  });

  return NextResponse.json({
    taxableSubtotal,
    activeSchemeId: cart?.schemeId || null,
    schemes: schemes.map((s) => ({
      id: s.id,
      name: s.name,
      code: s.code,
      benefitPercent: s.benefitPercent,
      minOrderValue: s.minOrderValue,
      maxBenefitValue: s.maxBenefitValue,
      eligible: taxableSubtotal >= s.minOrderValue,
      benefitPool: computeSchemeBenefitPool(taxableSubtotal, s),
    })),
  });
}
