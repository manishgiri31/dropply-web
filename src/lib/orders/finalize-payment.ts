import { PaymentStatus } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { roundToPaise } from "@/lib/pricing/round";
import { getCompanySellerInfo } from "@/lib/tax/seller-config";
import { autoCreateShiprocketShipmentsForOrder } from "@/lib/shiprocket";
import { notifyOrderWhatsApp } from "@/lib/whatsapp/client";

export interface FinalizePaymentParams {
  orderId: string;
  paymentId: string;
  amountPaid: number;
  verifiedByAdminId?: string;
}

export interface FinalizePaymentResult {
  alreadyProcessed: boolean;
  orderId: string;
  orderNumber: string;
  invoiceNumber: string | null;
  subOrderIds: string[];
}

function getIndianFinancialYearCode(date = new Date()): string {
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const fyStart = month >= 4 ? year % 100 : (year - 1) % 100;
  const fyEnd = (fyStart + 1) % 100;
  return `${String(fyStart).padStart(2, "0")}-${String(fyEnd).padStart(2, "0")}`;
}

/**
 * Atomically finalizes a captured Razorpay or Admin-verified UPI payment inside
 * a single PostgreSQL transaction guarded by `stockReserved: false`.
 * Post-commit triggers Shiprocket auto-shipment & WhatsApp confirmation safely.
 */
export async function finalizeCapturedPayment(
  params: FinalizePaymentParams
): Promise<FinalizePaymentResult> {
  const txResult = await prisma.$transaction(async (tx) => {
    const claim = await tx.order.updateMany({
      where: {
        id: params.orderId,
        stockReserved: false,
      },
      data: {
        stockReserved: true,
      },
    });

    const order = await tx.order.findUnique({
      where: { id: params.orderId },
      include: {
        buyer: true,
        items: true,
        invoice: true,
        subOrders: { select: { id: true } },
      },
    });

    if (!order) {
      throw new Error(`Order not found: ${params.orderId}`);
    }

    if (claim.count === 0) {
      return {
        alreadyProcessed: true,
        orderId: order.id,
        orderNumber: order.orderNumber,
        invoiceNumber: order.invoice?.invoiceNumber ?? null,
        subOrderIds: order.subOrders.map((s) => s.id),
      };
    }

    for (const item of order.items) {
      const dec = await tx.productVariant.updateMany({
        where: {
          id: item.variantId,
          stockPacks: { gte: item.packsQty },
        },
        data: {
          stockPacks: { decrement: item.packsQty },
        },
      });

      if (dec.count === 0) {
        throw new Error(
          `Insufficient stock for variant ${item.variantId} (${item.productName})`
        );
      }
    }

    const newAmountPaid = roundToPaise(order.amountPaid + params.amountPaid);
    const remainingDue = roundToPaise(
      Math.max(0, order.grandTotal - newAmountPaid)
    );
    const paymentStatus: PaymentStatus =
      remainingDue <= 0.01 ? "PAID" : "PARTIAL";

    await tx.order.update({
      where: { id: order.id },
      data: {
        status: "CONFIRMED",
        paymentStatus,
        amountPaid: newAmountPaid,
        amountDue: remainingDue,
      },
    });

    await tx.payment.update({
      where: { id: params.paymentId },
      data: {
        status: paymentStatus,
        ...(params.verifiedByAdminId
          ? { verifiedByAdminId: params.verifiedByAdminId }
          : {}),
      },
    });

    const company = getCompanySellerInfo();
    const sellerGstinSetting = await tx.setting.findUnique({
      where: { key: "seller.gstin" },
    });
    const sellerGstin = sellerGstinSetting?.value || company.gstin;

    const seqSetting = await tx.setting.upsert({
      where: { key: "invoice.nextSeq" },
      update: {},
      create: { key: "invoice.nextSeq", value: "1" },
    });
    const seqNum = Math.max(1, parseInt(seqSetting.value, 10) || 1);
    await tx.setting.update({
      where: { key: "invoice.nextSeq" },
      data: { value: String(seqNum + 1) },
    });

    const fyCode = getIndianFinancialYearCode();
    const invoiceNumber = `INV/${fyCode}/${String(seqNum).padStart(4, "0")}`;

    const invoice = await tx.invoice.create({
      data: {
        invoiceNumber,
        orderId: order.id,
        sellerGstin,
        buyerGstin:
          order.buyer.gstVerified && order.buyer.gstNumber
            ? order.buyer.gstNumber
            : null,
        placeOfSupply: order.placeOfSupply,
        subtotal: order.subtotal,
        cgstAmount: order.cgstAmount,
        sgstAmount: order.sgstAmount,
        igstAmount: order.igstAmount,
        shippingCost: order.shippingCost,
        grandTotal: order.grandTotal,
      },
    });

    const itemsBySupplier = new Map<string, typeof order.items>();
    for (const item of order.items) {
      const list = itemsBySupplier.get(item.supplierId) ?? [];
      list.push(item);
      itemsBySupplier.set(item.supplierId, list);
    }

    const subOrderIds: string[] = [];
    let supplierIdx = 1;

    for (const [supplierId, supplierItems] of itemsBySupplier.entries()) {
      const warehouse = await tx.pickupWarehouse.findFirst({
        where: { supplierId },
        orderBy: [{ isActive: "desc" }, { createdAt: "asc" }],
      });

      if (!warehouse) {
        throw new Error(
          `Supplier ${supplierId} has no registered PickupWarehouse`
        );
      }

      const supplierPayable = roundToPaise(
        supplierItems.reduce((sum, item) => {
          const exGst = roundToPaise(item.supplierUnitPrice * item.packsQty);
          const gst = roundToPaise((exGst * item.gstRate) / 100);
          return sum + exGst + gst;
        }, 0)
      );

      const subOrder = await tx.supplierSubOrder.create({
        data: {
          subOrderNumber: `${order.orderNumber}-S${supplierIdx}`,
          orderId: order.id,
          supplierId,
          warehouseId: warehouse.id,
          pickupLocationName: warehouse.delhiveryName,
          status: "PENDING_PACKING",
          supplierPayable,
        },
      });

      await tx.orderItem.updateMany({
        where: { id: { in: supplierItems.map((i) => i.id) } },
        data: { subOrderId: subOrder.id },
      });

      subOrderIds.push(subOrder.id);
      supplierIdx += 1;
    }

    await tx.orderEvent.create({
      data: {
        orderId: order.id,
        type: "ORDER_CONFIRMED",
        reason: `Payment captured (${paymentStatus}); Invoice ${invoice.invoiceNumber} issued`,
      },
    });

    return {
      alreadyProcessed: false,
      orderId: order.id,
      orderNumber: order.orderNumber,
      invoiceNumber: invoice.invoiceNumber,
      subOrderIds,
    };
  });

  if (!txResult.alreadyProcessed) {
    // Fire-and-forget post-commit Shiprocket booking + WhatsApp notification
    void autoCreateShiprocketShipmentsForOrder(txResult.orderId);
    void notifyOrderWhatsApp(txResult.orderId, "ORDER_CONFIRMED");
  }

  return txResult;
}
