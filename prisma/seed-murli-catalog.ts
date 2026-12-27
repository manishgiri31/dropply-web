import { PrismaClient, ProductSource, ProductStockStatus } from "@prisma/client";

const prisma = new PrismaClient();

const MOQ_PCS = 500;

interface VariantInput {
  suffix?: string;
  packLabel?: string;
  sizeSpec?: string;
  price: number;
  weightGrams?: number;
}

interface ProductInput {
  sku: string;
  name: string;
  categorySlug: string;
  hsnCode: string;
  material?: string;
  finish?: string;
  image?: string;
  description: string;
  variants: VariantInput[];
}

const SEGMENTS = [
  {
    name: "Waste Coupling",
    slug: "waste-coupling",
    hsnDefault: "8481",
    sortOrder: 1,
    image: "/images/catalog/waste-coupling.jpg",
    description: "SS waste couplings with brass nut, heavy-duty thread, and single-piece box packing.",
  },
  {
    name: "Square Gratings",
    slug: "square-gratings",
    hsnDefault: "7324",
    sortOrder: 2,
    image: "/images/catalog/square-gratings.jpg",
    description: "Lock Jali & Premium square floor gratings in 5x5 and 6x6 sizes.",
  },
  {
    name: "Round Gratings",
    slug: "round-gratings",
    hsnDefault: "7324",
    sortOrder: 3,
    image: "/images/catalog/round-gratings.jpg",
    description: "Lock Jali & heavy round floor gratings in 3 to 5 inch sizes.",
  },
  {
    name: "Anti-Cockroach Traps",
    slug: "anti-cockroach-traps",
    hsnDefault: "7324",
    sortOrder: 4,
    image: "/images/catalog/anti-cockroach.jpg",
    description: "Square and round stainless steel anti-cockroach floor drain traps.",
  },
  {
    name: "Shower Channel",
    slug: "shower-channel",
    hsnDefault: "7324",
    sortOrder: 5,
    image: "/images/catalog/shower-channel.jpg",
    description: "SS 304 linear shower drain channels and tile drainers.",
  },
  {
    name: "SS Soap Dishes",
    slug: "ss-soap-dishes",
    hsnDefault: "7324",
    sortOrder: 6,
    image: "/images/catalog/ss-soap-dishes.jpg",
    description: "Single-piece and flange-mounted stainless steel soap dishes.",
  },
  {
    name: "Tumbler Holders",
    slug: "tumbler-holders",
    hsnDefault: "7324",
    sortOrder: 7,
    image: "/images/catalog/tumbler-holders.jpg",
    description: "Wall-mounted stainless steel tumbler and toothbrush holders.",
  },
  {
    name: "Double Soap Dish & Shelves",
    slug: "double-soap-dish-shelves",
    hsnDefault: "7324",
    sortOrder: 8,
    image: "/images/catalog/double-soap-dish-shelves.jpg",
    description: "Double soap dishes and multi-purpose SS bathroom shelves.",
  },
  {
    name: "Soap Dish with Tumbler",
    slug: "soap-dish-with-tumbler",
    hsnDefault: "7324",
    sortOrder: 9,
    image: "/images/catalog/soap-dish-with-tumbler.jpg",
    description: "SS multi holders and combination soap dish with tumbler sets.",
  },
  {
    name: "SS Corner",
    slug: "ss-corner",
    hsnDefault: "7324",
    sortOrder: 10,
    image: "/images/catalog/ss-corner.jpg",
    description: "9x9 stainless steel corner racks and glass/SS corner shelves.",
  },
  {
    name: "Full SS Towel Rings",
    slug: "ss-towel-rings",
    hsnDefault: "7324",
    sortOrder: 11,
    image: "/images/catalog/ss-towel-rings.jpg",
    description: "Diplomat, Solid Wire, Classy, Zinc Bracket, and Chrome towel rings.",
  },
  {
    name: "Towel Rods & Racks",
    slug: "towel-rods-racks",
    hsnDefault: "7324",
    sortOrder: 12,
    image: "/images/catalog/towel-rods-racks.jpg",
    description: "Full SS towel rods and multi-bar folding towel racks with hooks.",
  },
  {
    name: "Flanges",
    slug: "flanges",
    hsnDefault: "7307",
    sortOrder: 13,
    image: "/images/catalog/flanges.jpg",
    description: "Heavy-gauge stainless steel plumbing wall flanges.",
  },
  {
    name: "Allied Products",
    slug: "allied-products",
    hsnDefault: "7324",
    sortOrder: 14,
    image: "/images/catalog/allied-products.jpg",
    description: "SS khunti robe hooks, toilet paper holders, and grab bars.",
  },
];

const PRODUCTS: ProductInput[] = [
  // 1. Waste Coupling (Page 4)
  {
    sku: "MWC-201",
    name: "SS Waste Coupling MWC-201 (With Brass Nut)",
    categorySlug: "waste-coupling",
    hsnCode: "8481",
    material: "Stainless Steel & Brass Nut",
    finish: "Mirror Polish",
    description: "Packing: Single Pc. Box Packing\nNut: Heavy Brass Nut\nApplication: Wash Basin & Sink Drain",
    variants: [
      { suffix: "3IN-105G", sizeSpec: '3" (105 gm)', price: 41, weightGrams: 105 },
      { suffix: "3IN-140G", sizeSpec: '3" (140 gm)', price: 46, weightGrams: 140 },
      { suffix: "3IN-160G", sizeSpec: '3" (160 gm)', price: 54, weightGrams: 160 },
      { suffix: "3IN-220G", sizeSpec: '3" (220 gm)', price: 82, weightGrams: 220 },
      { suffix: "5IN-140G", sizeSpec: '5" (140 gm)', price: 55, weightGrams: 140 },
      { suffix: "6IN-180G", sizeSpec: '6" (180 gm)', price: 65, weightGrams: 180 },
      { suffix: "9IN-200G", sizeSpec: '9" (200 gm)', price: 105, weightGrams: 200 },
      { suffix: "12IN-300G", sizeSpec: '12" (300 gm)', price: 150, weightGrams: 300 },
    ],
  },
  {
    sku: "MWC-202",
    name: "SS Waste Coupling MWC-202",
    categorySlug: "waste-coupling",
    hsnCode: "8481",
    material: "Stainless Steel",
    finish: "Mirror Polish",
    description: "Packing: Single Pc. Box Packing\nWasher: Heavy EPDM Rubber\nApplication: Wash Basin",
    variants: [
      { suffix: "3IN", sizeSpec: '3" Standard', price: 46, weightGrams: 140 },
      { suffix: "6IN", sizeSpec: '6" Long', price: 65, weightGrams: 180 },
    ],
  },
  {
    sku: "MWC-203",
    name: "SS Waste Coupling MWC-203",
    categorySlug: "waste-coupling",
    hsnCode: "8481",
    material: "Stainless Steel",
    finish: "Mirror Polish",
    description: "Packing: Single Pc. Box Packing\nGrade: Corrosion-Resistant SS\nApplication: Basin & Sink",
    variants: [
      { suffix: "3IN", sizeSpec: '3" Standard', price: 54, weightGrams: 160 },
      { suffix: "6IN", sizeSpec: '6" Long', price: 65, weightGrams: 180 },
    ],
  },
  {
    sku: "MWC-204",
    name: "SS Waste Coupling MWC-204 (Half Thread)",
    categorySlug: "waste-coupling",
    hsnCode: "8481",
    material: "Stainless Steel",
    finish: "Mirror Polish",
    description: "Packing: Single Pc. Box Packing\nType: Half-Thread Drain Coupling\nApplication: Wash Basin",
    variants: [{ sizeSpec: '3" Heavy', price: 82, weightGrams: 220 }],
  },
  {
    sku: "MWC-205",
    name: "SS Waste Coupling MWC-205 (Perforated)",
    categorySlug: "waste-coupling",
    hsnCode: "8481",
    material: "Stainless Steel",
    finish: "Mirror Polish",
    description: "Packing: Single Pc. Box Packing\nTop: Multi-Hole Strainer\nApplication: Wash Basin",
    variants: [{ sizeSpec: "Standard", price: 62, weightGrams: 160 }],
  },
  {
    sku: "MWC-206",
    name: "SS Waste Coupling MWC-206 (Slotted)",
    categorySlug: "waste-coupling",
    hsnCode: "8481",
    material: "Stainless Steel",
    finish: "Mirror Polish",
    description: "Packing: Single Pc. Box Packing\nTop: Slotted Drain Cap\nApplication: Wash Basin",
    variants: [{ sizeSpec: "Standard", price: 62, weightGrams: 160 }],
  },
  {
    sku: "MWC-207",
    name: "SS Waste Coupling MWC-207 (Pop-Up Cap)",
    categorySlug: "waste-coupling",
    hsnCode: "8481",
    material: "Stainless Steel",
    finish: "Chrome Mirror",
    description: "Packing: Single Pc. Box Packing\nType: Pop-Up Dome Cap\nApplication: Designer Basin",
    variants: [{ sizeSpec: "Heavy Duty", price: 125, weightGrams: 240 }],
  },
  {
    sku: "MWC-208",
    name: "SS Waste Coupling MWC-208 (Push-Button)",
    categorySlug: "waste-coupling",
    hsnCode: "8481",
    material: "Stainless Steel",
    finish: "Chrome Mirror",
    description: "Packing: Single Pc. Box Packing\nType: Push-Button Strainer\nApplication: Premium Basin",
    variants: [{ sizeSpec: "Heavy Duty", price: 185, weightGrams: 280 }],
  },
  {
    sku: "MSC-209",
    name: "SS Sink Coupling MSC-209",
    categorySlug: "waste-coupling",
    hsnCode: "8481",
    material: "Stainless Steel",
    finish: "Mirror Polish",
    description: "Packing: Single Pc. Box Packing\nSize: 3\" / 4\" Kitchen Sink\nApplication: Kitchen Sink",
    variants: [{ sizeSpec: '3" / 4"', price: 85, weightGrams: 210 }],
  },

  // 2. Square Gratings (Page 5)
  ...[
    { sku: "MSG-301", p5: 43, p6: 55 },
    { sku: "MSG-302", p5: 43, p6: 55 },
    { sku: "MSG-303", p5: 43, p6: 55 },
    { sku: "MSG-304", p5: 29, p6: 40 },
    { sku: "MSG-305", p5: 43, p6: 55 },
    { sku: "MSG-306", p5: 41, p6: 53 },
    { sku: "MSG-307", p5: 34, p6: 46 },
  ].map((g) => ({
    sku: g.sku,
    name: `Lock Jali Square Grating ${g.sku}`,
    categorySlug: "square-gratings",
    hsnCode: "7324",
    material: "Stainless Steel",
    finish: "Mirror Polish",
    description: "Type: Lock Jali Floor Grating\nSizes: 5\"x5\" and 6\"x6\"\nFeature: Twist-Lock Center",
    variants: [
      { suffix: "5X5", sizeSpec: '5" x 5"', price: g.p5, weightGrams: 140 },
      { suffix: "6X6", sizeSpec: '6" x 6"', price: g.p6, weightGrams: 190 },
    ],
  })),
  ...["MFG-401", "MFG-402", "MFG-403", "MFG-404", "MFG-405", "MFG-406", "MFG-407", "MFG-408"].map((sku) => ({
    sku,
    name: `Premium Square Grating ${sku}`,
    categorySlug: "square-gratings",
    hsnCode: "7324",
    material: "Stainless Steel",
    finish: "Satin / Mirror",
    description: "Series: Premium Gratings\nSizes: 5\"x5\" and 6\"x6\"\nGrades: Light (L) & Heavy (H)",
    variants: [
      { suffix: "5X5-L", sizeSpec: '5" x 5" (Light)', price: 50, weightGrams: 150 },
      { suffix: "5X5-H", sizeSpec: '5" x 5" (Heavy)', price: 55, weightGrams: 190 },
      { suffix: "6X6-L", sizeSpec: '6" x 6" (Light)', price: 80, weightGrams: 220 },
      { suffix: "6X6-H", sizeSpec: '6" x 6" (Heavy)', price: 85, weightGrams: 260 },
    ],
  })),
  ...["MGGS-409", "MGGS-410", "MGGS-411"].map((sku) => ({
    sku,
    name: `Heavy Gauge Square Grating ${sku}`,
    categorySlug: "square-gratings",
    hsnCode: "7324",
    material: "Stainless Steel",
    finish: "Brushed Satin",
    description: "Thickness Options: 0.70mm / 1mm / 1.5mm\nSizes: 3x3 to 12x12 Inch\nApplication: Heavy-Duty Floor Drain",
    variants: [
      { suffix: "5X5-1MM", sizeSpec: '5" x 5" (1 mm)', price: 27, weightGrams: 140 },
      { suffix: "6X6-1MM", sizeSpec: '6" x 6" (1 mm)', price: 34, weightGrams: 180 },
      { suffix: "8X8-1MM", sizeSpec: '8" x 8" (1 mm)', price: 65, weightGrams: 280 },
    ],
  })),

  // 3. Round Gratings (Page 6)
  ...[
    { sku: "MRG-502", price: 28, gsm: "90 Gsm" },
    { sku: "MRG-503", price: 28, gsm: "90 Gsm" },
    { sku: "MRG-504", price: 28, gsm: "90 Gsm" },
    { sku: "MRG-508", price: 28, gsm: "90 Gsm" },
  ].map((r) => ({
    sku: r.sku,
    name: `Lock Jali Round Grating ${r.sku}`,
    categorySlug: "round-gratings",
    hsnCode: "7324",
    material: "Stainless Steel",
    finish: "Mirror Polish",
    description: `Type: Lock Jali Round\nWeight: ${r.gsm}\nFeature: Secure Lock Fit`,
    variants: [{ sizeSpec: r.gsm, price: r.price, weightGrams: 90 }],
  })),
  ...["MRG-506", "MRG-507"].map((sku) => ({
    sku,
    name: `Lock Jali Round Grating ${sku}`,
    categorySlug: "round-gratings",
    hsnCode: "7324",
    material: "Stainless Steel",
    finish: "Mirror Polish",
    description: "Type: Lock Jali Round\nWeights: 80 Gsm / 90 Gsm / 100 Gsm\nApplication: Bathroom Floor Drain",
    variants: [
      { suffix: "80G", sizeSpec: "80 Gsm", price: 21, weightGrams: 80 },
      { suffix: "90G", sizeSpec: "90 Gsm", price: 23, weightGrams: 90 },
      { suffix: "100G", sizeSpec: "100 Gsm", price: 27, weightGrams: 100 },
    ],
  })),
  {
    sku: "MRG-601",
    name: "Heavy Round Grating MRG-601",
    categorySlug: "round-gratings",
    hsnCode: "7324",
    material: "Stainless Steel",
    finish: "Mirror Polish",
    description: "Type: Heavy Round Grating\nSizes: 3.5\", 4\", and 5\" Inch\nDesign: Parallel Slotted",
    variants: [
      { suffix: "3.5IN", sizeSpec: '3.5"', price: 160, weightGrams: 220 },
      { suffix: "4IN", sizeSpec: '4"', price: 180, weightGrams: 280 },
      { suffix: "5IN", sizeSpec: '5"', price: 200, weightGrams: 340 },
    ],
  },
  {
    sku: "MRG-602",
    name: "Round Grating MRG-602 (1mm)",
    categorySlug: "round-gratings",
    hsnCode: "7324",
    material: "Stainless Steel",
    finish: "Satin Polish",
    description: "Thickness: 1 mm Gauge\nSizes: 3\", 4\", and 5\" Inch\nDesign: Linear Slots",
    variants: [
      { suffix: "3IN", sizeSpec: '3" (1mm)', price: 13, weightGrams: 60 },
      { suffix: "4IN", sizeSpec: '4" (1mm)', price: 20, weightGrams: 85 },
      { suffix: "5IN", sizeSpec: '5" (1mm)', price: 27, weightGrams: 110 },
    ],
  },
  {
    sku: "MRG-603",
    name: "Heavy Cast Round Grating MRG-603",
    categorySlug: "round-gratings",
    hsnCode: "7324",
    material: "Stainless Steel",
    finish: "Mirror Polish",
    description: "Weights: 165 Gm / 400 Gm / 575 Gm\nSizes: 3\", 4\", and 5\" Inch\nDesign: Perforated Holes",
    variants: [
      { suffix: "3IN", sizeSpec: '3" (165 Gm)', price: 75, weightGrams: 165 },
      { suffix: "4IN", sizeSpec: '4" (400 Gm)', price: 120, weightGrams: 400 },
      { suffix: "5IN", sizeSpec: '5" (575 Gm)', price: 160, weightGrams: 575 },
    ],
  },
  {
    sku: "MRG-604",
    name: "Extra Heavy Round Grating MRG-604",
    categorySlug: "round-gratings",
    hsnCode: "7324",
    material: "Stainless Steel",
    finish: "Mirror Polish",
    description: "Weights: 300 Gm / 600 Gm / 800 Gm\nSizes: 3\", 4\", and 5\" Inch\nApplication: Commercial & Bath Drain",
    variants: [
      { suffix: "3IN", sizeSpec: '3" (300 Gm)', price: 100, weightGrams: 300 },
      { suffix: "4IN", sizeSpec: '4" (600 Gm)', price: 150, weightGrams: 600 },
      { suffix: "5IN", sizeSpec: '5" (800 Gm)', price: 190, weightGrams: 800 },
    ],
  },

  // 4. Anti-Cockroach Traps (Page 7)
  ...["MACS-701", "MACS-702", "MACS-703", "MACS-706"].map((sku) => ({
    sku,
    name: `Anti-Cockroach Square Trap ${sku}`,
    categorySlug: "anti-cockroach-traps",
    hsnCode: "7324",
    material: "Stainless Steel",
    finish: "Mirror Polish",
    description: "Type: Anti-Cockroach Square Trap\nSize: 5\"x5\" / 6\"x6\"\nFeature: Removable Pest Cup",
    variants: [{ sizeSpec: '5"x5" / 6"x6"', price: 85, weightGrams: 260 }],
  })),
  {
    sku: "MACS-704",
    name: "Anti-Cockroach Square Trap MACS-704",
    categorySlug: "anti-cockroach-traps",
    hsnCode: "7324",
    material: "Stainless Steel",
    finish: "Mirror Polish",
    description: "Type: Anti-Cockroach Square Trap\nGrades: Light (L) & Heavy (H)\nFeature: Perforated Top",
    variants: [
      { suffix: "L", sizeSpec: '5"x5" / 6"x6" (Light)', price: 75, weightGrams: 220 },
      { suffix: "H", sizeSpec: '5"x5" / 6"x6" (Heavy)', price: 85, weightGrams: 260 },
    ],
  },
  ...["MACR-801", "MACR-802", "MACR-803", "MACR-804", "MACR-805"].map((sku) => ({
    sku,
    name: `Anti-Cockroach Round Trap ${sku}`,
    categorySlug: "anti-cockroach-traps",
    hsnCode: "7324",
    material: "Stainless Steel",
    finish: "Mirror Polish",
    description: "Type: Anti-Cockroach Round Trap\nFeature: Odor & Pest Seal Cup\nApplication: Bathroom Floor",
    variants: [{ sizeSpec: "Standard Round", price: 70, weightGrams: 210 }],
  })),

  // 5. Shower Channel (Page 8)
  {
    sku: "MCD-901",
    name: "SS 304 Tile Drainer Shower Channel MCD-901",
    categorySlug: "shower-channel",
    hsnCode: "7324",
    material: "SS 304",
    finish: "Brushed Satin",
    description: "Grade: SS 304\nDesign: Wave-Slot Linear Grate\nSizes: 5x5\" up to 24\" Inch",
    variants: [
      { suffix: "5X5", sizeSpec: '5" x 5"', price: 280, weightGrams: 350 },
      { suffix: "6X6", sizeSpec: '6" x 6"', price: 310, weightGrams: 420 },
      { suffix: "12IN", sizeSpec: '12" Linear', price: 450, weightGrams: 750 },
      { suffix: "18IN", sizeSpec: '18" Linear', price: 550, weightGrams: 1050 },
      { suffix: "24IN", sizeSpec: '24" Linear', price: 650, weightGrams: 1350 },
    ],
  },
  {
    sku: "MCD-902",
    name: "SS 304 Linear Shower Drainer MCD-902",
    categorySlug: "shower-channel",
    hsnCode: "7324",
    material: "SS 304",
    finish: "Brushed Satin",
    description: "Grade: SS 304\nDesign: Perforated Square-Hole Grate\nSizes: 12\" to 36\" Inch",
    variants: [
      { suffix: "12IN", sizeSpec: '12" Linear', price: 400, weightGrams: 750 },
      { suffix: "18IN", sizeSpec: '18" Linear', price: 500, weightGrams: 1050 },
      { suffix: "24IN", sizeSpec: '24" Linear', price: 600, weightGrams: 1350 },
      { suffix: "30IN", sizeSpec: '30" Linear', price: 1260, weightGrams: 1700 },
      { suffix: "36IN", sizeSpec: '36" Linear', price: 1512, weightGrams: 2050 },
    ],
  },

  // 6. SS Soap Dishes (Pages 9-10)
  ...Array.from({ length: 20 }, (_, i) => `MSSD-${1001 + i}`).map((sku) => ({
    sku,
    name: `Single Piece SS Soap Dish ${sku}`,
    categorySlug: "ss-soap-dishes",
    hsnCode: "7324",
    material: "Stainless Steel",
    finish: "Mirror Polish",
    description: "Type: Single Piece Wall-Mounted\nMaterial: Heavy Gauge SS\nFeature: Quick-Drain Slots",
    variants: [{ sizeSpec: "Standard", price: 28, weightGrams: 120 }],
  })),
  ...Array.from({ length: 7 }, (_, i) => `MFSD-${1201 + i}`).map((sku) => ({
    sku,
    name: `Flange SS Soap Dish ${sku}`,
    categorySlug: "ss-soap-dishes",
    hsnCode: "7324",
    material: "Stainless Steel",
    finish: "Mirror Polish",
    description: "Type: Concealed Flange Mount\nMaterial: Stainless Steel\nApplication: Bathroom Wall",
    variants: [{ sizeSpec: "Flange Mount", price: 38, weightGrams: 150 }],
  })),

  // 7. Tumbler Holders (Page 10)
  ...[
    { sku: "MSTH-1301", price: 38 },
    { sku: "MSTH-1303", price: 48 },
    { sku: "MSTH-1304", price: 48 },
    { sku: "MSTH-1305", price: 38 },
  ].map((t) => ({
    sku: t.sku,
    name: `SS Tumbler Holder ${t.sku}`,
    categorySlug: "tumbler-holders",
    hsnCode: "7324",
    material: "Stainless Steel",
    finish: "Mirror Polish",
    description: "Type: Wall-Mounted Tumbler & Brush Holder\nCup: Included SS Tumbler\nMount: Concealed Screw Fit",
    variants: [{ sizeSpec: "With SS Cup", price: t.price, weightGrams: 180 }],
  })),

  // 8. Double Soap Dish & Shelves (Page 11)
  ...[
    { sku: "MDSD-1401", price: 45 },
    { sku: "MDSD-1402", price: 45 },
    { sku: "MDSD-1403", price: 45 },
    { sku: "MDSD-1404", price: 40 },
    { sku: "MDSD-1405", price: 40 },
  ].map((d) => ({
    sku: d.sku,
    name: `SS Double Soap Dish ${d.sku}`,
    categorySlug: "double-soap-dish-shelves",
    hsnCode: "7324",
    material: "Stainless Steel",
    finish: "Mirror Polish",
    description: "Type: Twin-Tray Double Soap Dish\nMaterial: Stainless Steel\nMount: Wall Mounted",
    variants: [{ sizeSpec: "Double Tray", price: d.price, weightGrams: 220 }],
  })),
  ...[
    { sku: "MMS-1501", size: '16"', price: 120 },
    { sku: "MMS-1502", size: '16"', price: 130 },
    { sku: "MMS-1503", size: '16"', price: 75 },
    { sku: "MMS-1504", size: '16"', price: 70 },
    { sku: "MMS-1505", size: '16"', price: 170 },
    { sku: "MMS-1506", size: '20"', price: 300 },
    { sku: "MMS-1507", size: '16"', price: 75 },
    { sku: "MMS-1509", size: '16"', price: 85 },
    { sku: "MMS-1510", size: '16"', price: 260 },
    { sku: "MMS-1511", size: "Standard", price: 55 },
  ].map((s) => ({
    sku: s.sku,
    name: `S.S. Bathroom Shelf ${s.sku}`,
    categorySlug: "double-soap-dish-shelves",
    hsnCode: "7324",
    material: "Stainless Steel",
    finish: "Mirror Polish",
    description: `Type: S.S. Multi Shelf\nSize: ${s.size}\nFeature: Guard Rail & Drainage Slots`,
    variants: [{ sizeSpec: s.size, price: s.price, weightGrams: 420 }],
  })),

  // 9. Soap Dish with Tumbler & Multi Holder (Page 12)
  ...[
    { sku: "MMH-1601", price: 70 },
    { sku: "MMH-1602", price: 48 },
    { sku: "MMH-1603", price: 48 },
    { sku: "MMH-1604", price: 48 },
    { sku: "MMH-1605", price: 48 },
    { sku: "MMH-1606", price: 70 },
  ].map((m) => ({
    sku: m.sku,
    name: `SS Multi Holder ${m.sku}`,
    categorySlug: "soap-dish-with-tumbler",
    hsnCode: "7324",
    material: "Stainless Steel",
    finish: "Mirror Polish",
    description: "Type: Soap Dish + Tumbler Multi Holder\nMaterial: Stainless Steel\nMount: Wall Mounted",
    variants: [{ sizeSpec: "Combo Holder", price: m.price, weightGrams: 260 }],
  })),
  ...[
    { sku: "MDST-1701", price: 55 },
    { sku: "MDST-1702", price: 50 },
    { sku: "MDST-1705", price: 55 },
    { sku: "MDST-1706", price: 55 },
    { sku: "MDST-1707", price: 50 },
    { sku: "MDST-1708", price: 50 },
  ].map((m) => ({
    sku: m.sku,
    name: `SS Soap Dish with Tumbler ${m.sku}`,
    categorySlug: "soap-dish-with-tumbler",
    hsnCode: "7324",
    material: "Stainless Steel",
    finish: "Mirror Polish",
    description: "Type: Soap Dish with Tumbler Slot\nMaterial: Stainless Steel\nFeature: Brush & Paste Slots",
    variants: [{ sizeSpec: "Standard Combo", price: m.price, weightGrams: 240 }],
  })),

  // 10. SS Corner (Page 13)
  {
    sku: "MSC-1801",
    name: "SS Corner Shelf MSC-1801 (9x9)",
    categorySlug: "ss-corner",
    hsnCode: "7324",
    material: "Stainless Steel",
    finish: "Mirror Polish",
    description: "Size: 9\" x 9\" Triangular Corner\nMaterial: Stainless Steel\nFeature: Front Guard Rail",
    variants: [{ sizeSpec: "9x9 Inch", price: 100, weightGrams: 380 }],
  },
  {
    sku: "MSC-1802",
    name: "SS Corner Shelf MSC-1802 (Heavy)",
    categorySlug: "ss-corner",
    hsnCode: "7324",
    material: "Stainless Steel",
    finish: "Mirror Polish",
    description: "Weights: 700 Gsm & 1 Kg Heavy\nDesign: Triangular Corner Rack\nMount: Concealed Wall Brackets",
    variants: [
      { suffix: "700G", sizeSpec: "700 Gsm", price: 195, weightGrams: 700 },
      { suffix: "1KG", sizeSpec: "1 Kg Heavy", price: 270, weightGrams: 1000 },
    ],
  },
  {
    sku: "MSC-1803",
    name: "SS Corner Shelf MSC-1803 (9x9)",
    categorySlug: "ss-corner",
    hsnCode: "7324",
    material: "Stainless Steel",
    finish: "Mirror Polish",
    description: "Size: 9\" x 9\"\nMaterial: Stainless Steel\nApplication: Shower & Vanity Corner",
    variants: [{ sizeSpec: "9x9 Inch", price: 150, weightGrams: 450 }],
  },
  {
    sku: "MSC-1804",
    name: "SS Corner Shelf MSC-1804 (9x9)",
    categorySlug: "ss-corner",
    hsnCode: "7324",
    material: "Stainless Steel",
    finish: "Mirror Polish",
    description: "Size: 9\" x 9\"\nMaterial: Stainless Steel\nFeature: Smooth Curved Front",
    variants: [{ sizeSpec: "9x9 Inch", price: 100, weightGrams: 380 }],
  },
  {
    sku: "MSC-1805",
    name: "SS Rectangular Corner Basket MSC-1805",
    categorySlug: "ss-corner",
    hsnCode: "7324",
    material: "Stainless Steel",
    finish: "Mirror Polish",
    description: "Type: Deep Rectangular Rail Shelf\nMaterial: Stainless Steel\nHardware: Fixing Screws Included",
    variants: [{ sizeSpec: "Standard", price: 135, weightGrams: 420 }],
  },
  {
    sku: "MSC-1806",
    name: "SS Deep Corner Basket MSC-1806",
    categorySlug: "ss-corner",
    hsnCode: "7324",
    material: "Stainless Steel",
    finish: "Mirror Polish",
    description: "Type: Deep Guard Corner Rack\nMaterial: Stainless Steel\nApplication: Shampoo & Bottle Storage",
    variants: [{ sizeSpec: "Standard", price: 150, weightGrams: 460 }],
  },
  ...[
    { sku: "MSC-1807", price: 220 },
    { sku: "MSC-1808", price: 220 },
    { sku: "MSC-1809", price: 220 },
  ].map((c) => ({
    sku: c.sku,
    name: `SS Plate Shelf ${c.sku}`,
    categorySlug: "ss-corner",
    hsnCode: "7324",
    material: "Stainless Steel",
    finish: "Mirror Polish",
    description: "Type: Heavy Plate Soap & Dispenser Shelf\nMaterial: Stainless Steel\nMount: Wall Mounted",
    variants: [{ sizeSpec: "Heavy Plate", price: c.price, weightGrams: 520 }],
  })),

  // 11. Full SS Towel Rings (Pages 14-15)
  ...["MDTR-2001", "MDTR-2002", "MDTR-2003", "MDTR-2004"].map((sku) => ({
    sku,
    name: `Diplomat SS Towel Ring ${sku}`,
    categorySlug: "ss-towel-rings",
    hsnCode: "7324",
    material: "Stainless Steel",
    finish: "Mirror Polish",
    description: "Series: Diplomat Towel Rings\nMaterial: Full Stainless Steel\nMount: Round Flange Bracket",
    variants: [{ sizeSpec: "Standard", price: 35, weightGrams: 140 }],
  })),
  ...["MSTR-2101", "MSTR-2102", "MSTR-2103", "MSTR-2104"].map((sku) => ({
    sku,
    name: `SS Solid Wire Towel Ring ${sku}`,
    categorySlug: "ss-towel-rings",
    hsnCode: "7324",
    material: "Stainless Steel",
    finish: "Mirror Polish",
    description: "Series: SS Solid Wire Towel Rings\nMaterial: Solid SS Rod\nMount: Wall Mounted",
    variants: [{ sizeSpec: "Solid Wire", price: 42, weightGrams: 165 }],
  })),
  ...Array.from({ length: 12 }, (_, i) => `MCTR-${2201 + i}`).map((sku) => ({
    sku,
    name: `Classy SS Towel Ring ${sku}`,
    categorySlug: "ss-towel-rings",
    hsnCode: "7324",
    material: "Stainless Steel",
    finish: "Mirror Polish",
    description: "Series: Classy Towel Rings\nMaterial: Heavy Gauge SS\nDesign: Open & Closed Profiles",
    variants: [{ sizeSpec: "Classy Series", price: 65, weightGrams: 210 }],
  })),
  ...["MZR-2301", "MZR-2302"].map((sku) => ({
    sku,
    name: `SS Towel Ring with Zinc Bracket ${sku}`,
    categorySlug: "ss-towel-rings",
    hsnCode: "7324",
    material: "SS Ring & Zinc Bracket",
    finish: "Chrome Plated",
    description: "Series: SS Rings with Zinc Bracket\nBracket: Heavy Cast Zinc\nFinish: High-Gloss Chrome",
    variants: [{ sizeSpec: "Zinc Bracket", price: 180, weightGrams: 320 }],
  })),
  ...["CPTR-2401", "CPTR-2402"].map((sku) => ({
    sku,
    name: `Chrome Plated Towel Ring ${sku}`,
    categorySlug: "ss-towel-rings",
    hsnCode: "7324",
    material: "Brass / Zinc Alloy",
    finish: "100% Chrome Plated",
    description: "Series: Chrome Plated Towel Rings\nFinish: 100% Chrome Plated\nMount: Concealed Wall Bracket",
    variants: [{ sizeSpec: "Chrome Plated", price: 100, weightGrams: 260 }],
  })),

  // 12. Towel Rods & Racks (Pages 16-17)
  ...[
    { sku: "MSTR-2502", price: 70, desc: "Single SS Towel Rod" },
    { sku: "MSTR-2503", price: 130, desc: "Heavy SS Towel Rod with Hooks" },
    { sku: "MSTR-2508", price: 80, desc: "Curved SS Towel Rod" },
    { sku: "MSTR-2509", price: 120, desc: "Double Bar SS Towel Rod with Hooks" },
    { sku: "MSTR-2510", price: 150, desc: "Twin SS Towel Rod with Sliding Hooks" },
    { sku: "MSTR-2511", price: 250, desc: "Heavy Double SS Towel Rod" },
  ].map((r) => ({
    sku: r.sku,
    name: `Full SS Towel Rod ${r.sku}`,
    categorySlug: "towel-rods-racks",
    hsnCode: "7324",
    material: "Stainless Steel",
    finish: "Mirror Polish",
    description: `Type: ${r.desc}\nMaterial: Full Stainless Steel\nMount: Twin Wall Flanges`,
    variants: [{ sizeSpec: '24" Standard', price: r.price, weightGrams: 380 }],
  })),
  ...[
    { sku: "MTR-2701", price: 550 },
    { sku: "MTR-2702", price: 650 },
    { sku: "MTR-2703", price: 750 },
    { sku: "MTR-2704", price: 400 },
    { sku: "MTR-2705", price: 240 },
    { sku: "MTR-2706", price: 350 },
  ].map((r) => ({
    sku: r.sku,
    name: `SS Towel Rack ${r.sku}`,
    categorySlug: "towel-rods-racks",
    hsnCode: "7324",
    material: "Stainless Steel",
    finish: "Mirror Polish",
    description: "Type: Multi-Bar Bathroom Towel Rack\nMaterial: Heavy Gauge SS\nFeature: Integrated Bottom Hooks",
    variants: [{ sizeSpec: '24" Multi-Bar', price: r.price, weightGrams: 950 }],
  })),

  // 13. Flanges (Page 18)
  ...[
    { sku: "MF-2801", weight: "170 Gm", g: 170 },
    { sku: "MF-2802", weight: "240 Gm", g: 240 },
    { sku: "MF-2803", weight: "240 Gm", g: 240 },
    { sku: "MF-2804", weight: "180 Gm", g: 180 },
  ].map((f) => ({
    sku: f.sku,
    name: `SS Plumbing Flange ${f.sku}`,
    categorySlug: "flanges",
    hsnCode: "7307",
    material: "Stainless Steel",
    finish: "Mirror Polish",
    description: `Weight: ${f.weight}\nMaterial: Stainless Steel\nApplication: Wall Pipe Escutcheon`,
    variants: [{ sizeSpec: f.weight, price: 55, weightGrams: f.g }],
  })),

  // 14. Allied Products (Page 18)
  ...[
    { sku: "MKH-3001", price: 10 },
    { sku: "MKH-3002", price: 10 },
    { sku: "MKH-3003", price: 14 },
    { sku: "MKH-3004", price: 14 },
    { sku: "MKH-3005", price: 14 },
  ].map((k) => ({
    sku: k.sku,
    name: `SS Khunti Robe Hook Rail ${k.sku}`,
    categorySlug: "allied-products",
    hsnCode: "7324",
    material: "Stainless Steel",
    finish: "Mirror Polish",
    description: `Rate: ₹${k.price}/- Per Point\nType: Multi-Hook Khunti Rail\nMaterial: Stainless Steel`,
    variants: [
      { suffix: "5PT", sizeSpec: "5 Points", price: k.price * 5, weightGrams: 180 },
      { suffix: "6PT", sizeSpec: "6 Points", price: k.price * 6, weightGrams: 210 },
    ],
  })),
  {
    sku: "MPH-3301",
    name: "SS Toilet Paper Holder MPH-3301",
    categorySlug: "allied-products",
    hsnCode: "7324",
    material: "Stainless Steel",
    finish: "Mirror Polish",
    image: "/images/catalog/mph-3301.png",
    description: "Type: Wall-Mounted Paper Holder with Flap\nMaterial: Stainless Steel\nApplication: Bathroom",
    variants: [{ sizeSpec: "Standard", price: 75, weightGrams: 240 }],
  },
  {
    sku: "MGB-3302",
    name: "SS Bathroom Grab Bar MGB-3302",
    categorySlug: "allied-products",
    hsnCode: "7324",
    material: "Stainless Steel",
    finish: "100% Chrome Plated",
    image: "/images/catalog/mgb-3302.jpg",
    description: "Sizes: 9\", 12\", and 15\" Inch\nFinish: 100% Chrome Plated\nApplication: Safety Support Grab Bar",
    variants: [
      { suffix: "9IN", sizeSpec: '9"', price: 95, weightGrams: 320 },
      { suffix: "12IN", sizeSpec: '12"', price: 110, weightGrams: 400 },
      { suffix: "15IN", sizeSpec: '15"', price: 125, weightGrams: 480 },
    ],
  },
];

function slugify(str: string): string {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

async function main() {
  console.log("Replacing catalog with Murli Steels products (MOQ 500 pcs)...");

  const supplier = await prisma.supplier.findFirst({
    orderBy: { createdAt: "asc" },
  });
  if (!supplier) {
    throw new Error("No supplier record found in database. Run prisma/seed.ts first.");
  }

  // Clear existing cart items, products, and old categories
  await prisma.cartItem.deleteMany({});
  await prisma.product.deleteMany({});
  await prisma.schemeCategory.deleteMany({});
  await prisma.supplierCategory.deleteMany({});
  await prisma.category.deleteMany({});

  // Create 14 Murli Steels segments
  await prisma.category.createMany({
    data: SEGMENTS.map((seg) => ({
      name: seg.name,
      slug: seg.slug,
      hsnDefault: seg.hsnDefault,
      description: seg.description,
      image: seg.image,
      sortOrder: seg.sortOrder,
      isActive: true,
    })),
  });
  const createdCats = await prisma.category.findMany({
    select: { id: true, slug: true, image: true },
  });
  const categoryMap = new Map<string, { id: string; image: string }>(
    createdCats.map((c) => [c.slug, { id: c.id, image: c.image ?? "" }])
  );

  // Create all Murli Steels products with MOQ = 500 pcs in fast parallel batches
  let totalVariants = 0;
  const BATCH_SIZE = 10;
  for (let i = 0; i < PRODUCTS.length; i += BATCH_SIZE) {
    const batch = PRODUCTS.slice(i, i + BATCH_SIZE);
    await Promise.all(
      batch.map((item) => {
        const cat = categoryMap.get(item.categorySlug);
        if (!cat) throw new Error(`Missing segment ${item.categorySlug}`);
        totalVariants += item.variants.length;

        return prisma.product.create({
          data: {
            supplierId: supplier.id,
            categoryId: cat.id,
            sku: item.sku,
            name: item.name,
            slug: slugify(`${item.name}-${item.sku}`),
            brand: "Murli Steels",
            description: item.description,
            hsnCode: item.hsnCode,
            gstRate: 18,
            material: item.material ?? "Stainless Steel",
            finish: item.finish ?? "Mirror Polish",
            warranty: "Manufacturer Standard",
            countryOfOrigin: "India",
            images: [item.image ?? cat.image],
            stockStatus: ProductStockStatus.IN_STOCK,
            source: ProductSource.DROPPLY,
            isActive: true,
            variants: {
              create: item.variants.map((v) => {
                const vSku = v.suffix ? `${item.sku}-${v.suffix}` : item.sku;
                const basePrice = v.price;
                const slab1000 = Math.max(1, Math.round(basePrice * 0.95));
                const slab2500 = Math.max(1, Math.round(basePrice * 0.90));
                return {
                  variantSku: vSku,
                  packLabel: v.packLabel ?? "1 Pc",
                  sizeSpec: v.sizeSpec ?? null,
                  finish: item.finish ?? "Mirror Polish",
                  unitsPerPack: 1,
                  moqPacks: MOQ_PCS,
                  supplierPrice: Math.max(1, Math.round(basePrice * 0.85)),
                  baseBuyerPrice: basePrice,
                  mrp: Math.round(basePrice * 1.15),
                  weightGrams: v.weightGrams ?? 180,
                  stockPacks: 10000,
                  imageUrl: item.image ?? cat.image,
                  isActive: true,
                  pricingSlabs: {
                    create: [
                      { minPacks: MOQ_PCS, maxPacks: 999, buyerUnitPrice: basePrice },
                      { minPacks: 1000, maxPacks: 2499, buyerUnitPrice: slab1000 },
                      { minPacks: 2500, maxPacks: null, buyerUnitPrice: slab2500 },
                    ],
                  },
                };
              }),
            },
          },
        });
      })
    );
  }

  console.log(
    `Done! Seeded ${SEGMENTS.length} segments, ${PRODUCTS.length} products, and ${totalVariants} variants (all MOQ ${MOQ_PCS} pcs).`
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
