import { PrismaClient, UserRole } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Dropply Building Materials B2B database...");

  // 1. Primary 5 HSN Building Material Categories
  const categories = [
    {
      name: "Architectural & Furniture Hardware",
      slug: "architectural-furniture-hardware",
      hsnDefault: "8302",
      sortOrder: 1,
      description:
        "Hydraulic soft-close hinges, telescopic drawer channels, cabinet handles, door closers, tower bolts, and mortise locks.",
    },
    {
      name: "Screws, Bolts & Fasteners",
      slug: "screws-bolts-fasteners",
      hsnDefault: "7318",
      sortOrder: 2,
      description:
        "Drywall gypsum screws, chipboard wood screws, wedge anchor fasteners, SS hex bolts, and washers.",
    },
    {
      name: "Plywood & Laminate Boards",
      slug: "plywood-laminate-boards",
      hsnDefault: "4412",
      sortOrder: 3,
      description:
        "IS:710 BWP marine plywood, pine blockboards, flush doors, WPC boards, and edge-banding tapes.",
    },
    {
      name: "Plastic & PVC Sanitaryware",
      slug: "plastic-pvc-sanitaryware",
      hsnDefault: "3922",
      sortOrder: 4,
      description:
        "Dual-flush PVC cisterns, heavy-duty seat covers, PTMT bath accessories, and anti-cockroach floor traps.",
    },
    {
      name: "Taps, Valves & Plumbing Fittings",
      slug: "taps-valves-plumbing-fittings",
      hsnDefault: "8481",
      sortOrder: 5,
      description:
        "Forged brass bib cocks, CP angle valves, quarter-turn pillar taps, CPVC ball valves, and mixers.",
    },
  ];

  for (const cat of categories) {
    await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {
        name: cat.name,
        hsnDefault: cat.hsnDefault,
        description: cat.description,
        sortOrder: cat.sortOrder,
        isActive: true,
      },
      create: {
        name: cat.name,
        slug: cat.slug,
        hsnDefault: cat.hsnDefault,
        description: cat.description,
        sortOrder: cat.sortOrder,
        isActive: true,
      },
    });
  }

  // 2. Super Admin user + Admin record
  const adminEmail = process.env.SEED_ADMIN_EMAIL || "admin@dropply.in";
  const adminMobile = process.env.SEED_ADMIN_MOBILE || "9999999999";
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || "DropplyAdmin@2026!";
  const passwordHash = await bcrypt.hash(adminPassword, 12);

  const adminUser = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      name: "Dropply Super Admin",
      role: UserRole.SUPER_ADMIN,
      isActive: true,
      emailVerified: new Date(),
      mobileVerified: true,
    },
    create: {
      name: "Dropply Super Admin",
      email: adminEmail,
      mobile: adminMobile,
      passwordHash,
      role: UserRole.SUPER_ADMIN,
      isActive: true,
      emailVerified: new Date(),
      mobileVerified: true,
    },
  });

  await prisma.admin.upsert({
    where: { userId: adminUser.id },
    update: { isSuperAdmin: true },
    create: { userId: adminUser.id, isSuperAdmin: true },
  });

  // 3. Cancellation Policy singleton
  await prisma.cancellationPolicy.upsert({
    where: { id: "singleton" },
    update: {},
    create: {
      id: "singleton",
      preShipChargePercent: 2.0,
      postShipChargePercent: 20.0,
    },
  });

  // 4. Default GST Benefit Trade Scheme
  const now = new Date();
  const oneYearLater = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000);
  await prisma.scheme.upsert({
    where: { code: "GST18-HW-BONUS" },
    update: { isActive: true },
    create: {
      name: "GST 18% Trade Bonus Scheme (Free Goods)",
      code: "GST18-HW-BONUS",
      isActive: true,
      benefitPercent: 18,
      minOrderValue: 15000,
      maxBenefitValue: 25000,
      startsAt: now,
      endsAt: oneYearLater,
    },
  });

  // 5. Fallback Zone Shipping Rates (Yamunanagar Origin)
  const existingRates = await prisma.shippingRate.count();
  if (existingRates === 0) {
    await prisma.shippingRate.createMany({
      data: [
        {
          zoneName: "North India Core (HR/PB/DL/UK/UP/RJ)",
          states: ["Haryana", "Punjab", "Delhi", "Uttarakhand", "Uttar Pradesh", "Rajasthan", "Chandigarh", "Himachal Pradesh"],
          minWeight: 0,
          maxWeight: 500,
          baseWeight: 2,
          baseRate: 110,
          perKgRate: 38,
        },
        {
          zoneName: "Rest of India (Pan-India Surface)",
          states: [],
          minWeight: 0,
          maxWeight: 1000,
          baseWeight: 2,
          baseRate: 165,
          perKgRate: 52,
        },
      ],
    });
  }

  // 6. Platform Settings
  const settings = [
    {
      key: "seller.legalName",
      value: process.env.NEXT_PUBLIC_COMPANY_NAME || "Dropply Enterprises",
    },
    { key: "seller.state", value: process.env.SELLER_STATE || "Haryana" },
    { key: "seller.stateCode", value: process.env.SELLER_STATE_CODE || "06" },
    { key: "seller.city", value: "Yamunanagar" },
    {
      key: "seller.gstin",
      value:
        process.env.COMPANY_GST ||
        process.env.NEXT_PUBLIC_COMPANY_GST ||
        "06ELJPG1958P1Z5",
    },
    {
      key: "seller.address",
      value:
        process.env.NEXT_PUBLIC_COMPANY_ADDRESS ||
        "Industrial Area, Jagadhri Road, Yamunanagar, Haryana - 135001",
    },
    { key: "pricing.defaultMarginPercent", value: "12" },
    { key: "invoice.nextSeq", value: "1" },
    { key: "cancellation.preShipChargePercent", value: "2.0" },
    { key: "cancellation.postShipChargePercent", value: "20.0" },
  ];

  for (const s of settings) {
    await prisma.setting.upsert({
      where: { key: s.key },
      update: { value: s.value },
      create: { key: s.key, value: s.value },
    });
  }

  console.log("Dropply seed completed successfully.");
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
