import { prisma } from "@/lib/db/prisma";
import { getCompanySellerInfo } from "@/lib/tax/seller-config";

/**
 * Creates (idempotently) the GST Tax Invoice for an order.
 * Only populates `buyerGstin` when `buyer.gstVerified` is strictly true.
 */
export async function createInvoiceForOrder(orderId: string) {
  const existing = await prisma.invoice.findUnique({ where: { orderId } });
  if (existing) return existing;

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { buyer: true },
  });
  if (!order) throw new Error(`Order ${orderId} not found`);

  const seller = getCompanySellerInfo();
  const yr = new Date().getFullYear();
  const seqSetting = await prisma.setting.upsert({
    where: { key: "invoice.nextSeq" },
    update: {},
    create: { key: "invoice.nextSeq", value: "1" },
  });
  const nextSeq = Number(seqSetting.value) || 1;
  const invoiceNumber = `DRP-${yr}-${String(nextSeq).padStart(5, "0")}`;

  const buyerGstin =
    order.buyer.gstVerified && order.buyer.gstNumber
      ? order.buyer.gstNumber
      : null;

  const created = await prisma.$transaction(async (tx) => {
    await tx.setting.update({
      where: { key: "invoice.nextSeq" },
      data: { value: String(nextSeq + 1) },
    });

    return tx.invoice.create({
      data: {
        invoiceNumber,
        orderId: order.id,
        buyerId: order.buyerId,
        sellerGstin: seller.gstin,
        buyerGstin,
        placeOfSupply: order.placeOfSupply,
        subtotal: order.subtotal,
        cgstAmount: order.cgstAmount,
        sgstAmount: order.sgstAmount,
        igstAmount: order.igstAmount,
        shippingCost: order.shippingCost,
        schemeBenefitValue: order.schemeBenefitValue,
        grandTotal: order.grandTotal,
      },
    });
  });

  return created;
}
