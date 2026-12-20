import { Prisma } from "@prisma/client";

export interface StockLineItem {
  variantId: string;
  packsQty: number;
}

export class InsufficientStockError extends Error {
  constructor(public readonly variantId: string) {
    super(`Insufficient box/pack stock for variant ${variantId}`);
  }
}

export async function decrementVariantStock(
  tx: Prisma.TransactionClient,
  items: StockLineItem[]
): Promise<void> {
  for (const item of items) {
    const result = await tx.productVariant.updateMany({
      where: { id: item.variantId, stockPacks: { gte: item.packsQty } },
      data: { stockPacks: { decrement: item.packsQty } },
    });
    if (result.count === 0) throw new InsufficientStockError(item.variantId);
  }
}

export async function restockVariants(
  tx: Prisma.TransactionClient,
  items: StockLineItem[]
): Promise<void> {
  for (const item of items) {
    await tx.productVariant.update({
      where: { id: item.variantId },
      data: { stockPacks: { increment: item.packsQty } },
    });
  }
}
