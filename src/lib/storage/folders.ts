import { randomUUID } from "crypto";

export const folders = {
  productImage(
    productId: string | undefined,
    uuid: string,
    variant: "orig" | "med" | "thumb"
  ): string {
    const base = productId ? `products/${productId}` : "products";
    const suffix = variant === "orig" ? "" : `_${variant}`;
    return `${base}/${uuid}${suffix}.webp`;
  },
  buyerDocument(buyerId: string, type: string, uuid: string, ext: string): string {
    return `buyers/${buyerId}/${type}_${uuid}.${ext}`;
  },
  supplierDocument(supplierId: string, type: string, uuid: string, ext: string): string {
    return `suppliers/${supplierId}/${type}_${uuid}.${ext}`;
  },
  companyAsset(subfolder: string, uuid: string, ext: string): string {
    return `company/${subfolder}/${uuid}.${ext}`;
  },
  invoice(year: number, invoiceNumber: string): string {
    return `invoices/${year}/${invoiceNumber}.pdf`;
  },
  catalog(uuid: string, originalName: string): string {
    const safe = originalName.replace(/[^a-zA-Z0-9._-]/g, "_");
    return `catalogs/${uuid}_${safe}`;
  },
  paymentScreenshot(orderId: string, uuid: string, ext: string): string {
    return `payments/screenshots/${orderId}/${uuid}.${ext}`;
  },
  temp(uuid: string, ext: string): string {
    return `temp/${uuid}.${ext}`;
  },
};

export function newUUID(): string {
  return randomUUID();
}

export function extFromMime(mime: string): string {
  const map: Record<string, string> = {
    "image/jpeg": "jpg",
    "image/jpg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "application/pdf": "pdf",
  };
  return map[mime] ?? "bin";
}
