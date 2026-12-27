const CATEGORY_IMAGE_BY_SLUG: Record<string, string> = {
  "waste-coupling": "/images/catalog/waste-coupling.jpg",
  "square-gratings": "/images/catalog/square-gratings.jpg",
  "round-gratings": "/images/catalog/round-gratings.jpg",
  "anti-cockroach-traps": "/images/catalog/anti-cockroach.jpg",
  "shower-channel": "/images/catalog/shower-channel.jpg",
  "ss-soap-dishes": "/images/catalog/ss-soap-dishes.jpg",
  "tumbler-holders": "/images/catalog/tumbler-holders.jpg",
  "double-soap-dish-shelves": "/images/catalog/double-soap-dish-shelves.jpg",
  "soap-dish-with-tumbler": "/images/catalog/soap-dish-with-tumbler.jpg",
  "ss-corner": "/images/catalog/ss-corner.jpg",
  "ss-towel-rings": "/images/catalog/ss-towel-rings.jpg",
  "towel-rods-racks": "/images/catalog/towel-rods-racks.jpg",
  "flanges": "/images/catalog/flanges.jpg",
  "allied-products": "/images/catalog/allied-products.jpg",
};

export function getCategoryImage(
  slug: string,
  _hsnDefault?: string | null,
  fallbackImage?: string | null
): string | null {
  return CATEGORY_IMAGE_BY_SLUG[slug] ?? fallbackImage ?? null;
}
