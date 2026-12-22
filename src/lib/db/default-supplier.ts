import { prisma } from "@/lib/db/prisma";

/**
 * Returns the requested supplier (if found), the first existing supplier,
 * or automatically provisions a default in-house "Dropply Enterprises"
 * supplier so admins can create/import products on a fresh database.
 */
export async function resolveOrCreateDefaultSupplier(preferredSupplierId?: string) {
  if (preferredSupplierId) {
    const preferred = await prisma.supplier.findUnique({
      where: { id: preferredSupplierId },
      select: { id: true, defaultMarginPercent: true },
    });
    if (preferred) return preferred;
  }

  const existing = await prisma.supplier.findFirst({
    orderBy: { createdAt: "asc" },
    select: { id: true, defaultMarginPercent: true },
  });
  if (existing) return existing;

  const user = await prisma.user.upsert({
    where: { email: "inhouse@dropply.in" },
    update: {},
    create: {
      email: "inhouse@dropply.in",
      mobile: "9000000001",
      passwordHash: "!",
      name: "Dropply In-House Supply",
      role: "SUPPLIER",
      isActive: true,
      emailVerified: new Date(),
    },
  });

  return prisma.supplier.upsert({
    where: { userId: user.id },
    update: {},
    create: {
      userId: user.id,
      supplierCode: "SUP-DROPPLY-01",
      firmName: "Dropply Enterprises (In-House)",
      ownerName: "Dropply Admin",
      businessType: "Proprietorship",
      gstNumber: "06AAAAA0000A1Z5",
      gstVerified: true,
      panNumber: "AAAAA0000A",
      status: "ACTIVE",
      defaultMarginPercent: 12,
    },
    select: { id: true, defaultMarginPercent: true },
  });
}
