import * as cheerio from "cheerio";

export interface ScrapedProductItem {
  sourceUrl: string;
  name: string;
  description: string;
  price: number;
  mrp?: number;
  originalSku?: string;
  material?: string;
  finish?: string;
  weightGrams?: number;
  images: string[];
  categoryHint?: string;
}

export interface ScrapeOptions {
  urls: string[];
  followProductPages?: boolean;
  maxProducts?: number;
  fallbackPrice?: number;
}

const PRIVATE_HOST_RE =
  /^(localhost|127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|0\.0\.0\.0|\[::1?\])/i;

export function assertPublicHttpUrl(raw: string): URL {
  const parsed = new URL(raw.trim());
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error(`Unsupported protocol: ${parsed.protocol}`);
  }
  if (PRIVATE_HOST_RE.test(parsed.hostname)) {
    throw new Error(`Blocked private/local host: ${parsed.hostname}`);
  }
  return parsed;
}

function resolveUrl(base: string, maybeRelative?: string | null): string | null {
  if (!maybeRelative) return null;
  const trimmed = maybeRelative.trim();
  if (!trimmed || trimmed.startsWith("data:") || trimmed.startsWith("javascript:")) {
    return null;
  }
  try {
    const u = new URL(trimmed.startsWith("//") ? `https:${trimmed}` : trimmed, base);
    if (u.protocol !== "http:" && u.protocol !== "https:") return null;
    return u.toString();
  } catch {
    return null;
  }
}

function stripHtml(html?: string | null): string {
  if (!html) return "";
  return cheerio.load(html).text().replace(/\s+/g, " ").trim().slice(0, 1200);
}

export function parsePriceNumber(raw: unknown): number {
  if (typeof raw === "number" && Number.isFinite(raw)) return raw;
  if (typeof raw !== "string") return 0;
  // Match first reasonable decimal number after removing commas
  const cleaned = raw.replace(/,/g, "");
  const match = cleaned.match(/(\d+(?:\.\d{1,2})?)/);
  if (!match) return 0;
  const num = Number(match[1]);
  return Number.isFinite(num) && num > 0 ? num : 0;
}

async function fetchText(url: string, timeoutMs = 12000): Promise<{ text: string; contentType: string; finalUrl: string }> {
  assertPublicHttpUrl(url);
  const res = await fetch(url, {
    signal: AbortSignal.timeout(timeoutMs),
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
      Accept: "text/html,application/json,application/xhtml+xml;q=0.9,*/*;q=0.8",
      "Accept-Language": "en-IN,en;q=0.9",
    },
    redirect: "follow",
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} fetching ${url}`);
  }
  const contentType = res.headers.get("content-type") || "";
  const text = await res.text();
  return { text, contentType, finalUrl: res.url || url };
}

function extractFromShopifyJson(
  data: unknown,
  baseUrl: string,
  fallbackPrice: number
): ScrapedProductItem[] {
  if (!data || typeof data !== "object") return [];
  const obj = data as { products?: unknown[]; product?: unknown };
  const list = Array.isArray(obj.products)
    ? obj.products
    : obj.product
      ? [obj.product]
      : [];

  const origin = new URL(baseUrl).origin;
  const results: ScrapedProductItem[] = [];

  for (const raw of list) {
    if (!raw || typeof raw !== "object") continue;
    const p = raw as Record<string, unknown>;
    const title = String(p.title || "").trim();
    if (!title) continue;

    const variants = Array.isArray(p.variants) ? (p.variants as Array<Record<string, unknown>>) : [];
    const firstVar = variants[0] || {};
    const price = parsePriceNumber(firstVar.price) || fallbackPrice;
    const compareAt = parsePriceNumber(firstVar.compare_at_price);
    const weightGrams = Number(firstVar.grams || 0) || undefined;
    const originalSku = firstVar.sku ? String(firstVar.sku).trim() : undefined;

    const imgs = Array.isArray(p.images)
      ? (p.images as Array<Record<string, unknown> | string>)
          .map((im) =>
            typeof im === "string"
              ? resolveUrl(origin, im)
              : resolveUrl(origin, String(im?.src || ""))
          )
          .filter((u): u is string => Boolean(u))
      : [];

    const handle = String(p.handle || "").trim();
    results.push({
      sourceUrl: handle ? `${origin}/products/${handle}` : baseUrl,
      name: title,
      description: stripHtml(String(p.body_html || "")),
      price,
      mrp: compareAt > price ? compareAt : undefined,
      originalSku,
      weightGrams,
      images: imgs.slice(0, 5),
      categoryHint: p.product_type ? String(p.product_type).trim() : undefined,
    });
  }
  return results;
}

function extractFromJsonLd($: cheerio.CheerioAPI, pageUrl: string, fallbackPrice: number): {
  products: ScrapedProductItem[];
  itemLinks: string[];
} {
  const products: ScrapedProductItem[] = [];
  const itemLinks: string[] = [];

  const handleNode = (node: unknown) => {
    if (!node || typeof node !== "object") return;
    if (Array.isArray(node)) {
      node.forEach(handleNode);
      return;
    }
    const obj = node as Record<string, unknown>;
    if (Array.isArray(obj["@graph"])) {
      handleNode(obj["@graph"]);
    }

    const typeVal = String(obj["@type"] || "").toLowerCase();
    if (typeVal.includes("itemlist") && Array.isArray(obj.itemListElement)) {
      for (const el of obj.itemListElement as Array<Record<string, unknown>>) {
        const item = (el.item as Record<string, unknown>) || el;
        if (item["@type"] && String(item["@type"]).toLowerCase().includes("product")) {
          handleNode(item);
        } else if (typeof item.url === "string") {
          const abs = resolveUrl(pageUrl, item.url);
          if (abs) itemLinks.push(abs);
        } else if (typeof el.url === "string") {
          const abs = resolveUrl(pageUrl, el.url);
          if (abs) itemLinks.push(abs);
        }
      }
      return;
    }

    if (typeVal.includes("product")) {
      const name = String(obj.name || "").trim();
      if (!name) return;

      const offersRaw = Array.isArray(obj.offers) ? obj.offers[0] : obj.offers;
      const offers = (offersRaw && typeof offersRaw === "object" ? offersRaw : {}) as Record<string, unknown>;
      const price =
        parsePriceNumber(offers.price) ||
        parsePriceNumber(offers.lowPrice) ||
        fallbackPrice;

      const imgRaw = obj.image;
      const imgList: string[] = [];
      const pushImg = (val: unknown) => {
        if (typeof val === "string") {
          const abs = resolveUrl(pageUrl, val);
          if (abs && !imgList.includes(abs)) imgList.push(abs);
        } else if (val && typeof val === "object") {
          const u = (val as Record<string, unknown>).url || (val as Record<string, unknown>).contentUrl;
          if (typeof u === "string") {
            const abs = resolveUrl(pageUrl, u);
            if (abs && !imgList.includes(abs)) imgList.push(abs);
          }
        }
      };
      if (Array.isArray(imgRaw)) imgRaw.forEach(pushImg);
      else pushImg(imgRaw);

      products.push({
        sourceUrl: resolveUrl(pageUrl, String(obj.url || "")) || pageUrl,
        name,
        description: stripHtml(String(obj.description || "")),
        price,
        originalSku: obj.sku ? String(obj.sku).trim() : undefined,
        material: obj.material ? String(obj.material).trim() : undefined,
        images: imgList.slice(0, 5),
      });
    }
  };

  $('script[type="application/ld+json"]').each((_, el) => {
    const raw = $(el).contents().text().trim();
    if (!raw) return;
    try {
      handleNode(JSON.parse(raw));
    } catch {
      // Ignore malformed JSON-LD blocks
    }
  });

  return { products, itemLinks };
}

function extractProductDetailFromHtml(
  html: string,
  pageUrl: string,
  fallbackPrice: number
): ScrapedProductItem | null {
  const $ = cheerio.load(html);
  const { products } = extractFromJsonLd($, pageUrl, fallbackPrice);
  if (products.length > 0) {
    const primary = products[0];
    if (primary.images.length === 0) {
      const ogImg = resolveUrl(pageUrl, $('meta[property="og:image"]').attr("content"));
      if (ogImg) primary.images.push(ogImg);
    }
    return primary;
  }

  const name =
    $('meta[property="og:title"]').attr("content")?.trim() ||
    $("h1").first().text().trim() ||
    $("title").text().trim();

  if (!name) return null;

  const priceText =
    $('meta[property="product:price:amount"]').attr("content") ||
    $('[class*="price" i]').first().text() ||
    "";
  const price = parsePriceNumber(priceText) || fallbackPrice;

  const images: string[] = [];
  const addImg = (src?: string | null) => {
    const abs = resolveUrl(pageUrl, src);
    if (abs && !images.includes(abs) && !/logo|icon|sprite|avatar|badge/i.test(abs)) {
      images.push(abs);
    }
  };

  addImg($('meta[property="og:image"]').attr("content"));
  $('img[src], img[data-src]').each((_, el) => {
    if (images.length >= 5) return;
    const src = $(el).attr("data-src") || $(el).attr("src");
    addImg(src);
  });

  const description =
    $('meta[property="og:description"]').attr("content")?.trim() ||
    $('meta[name="description"]').attr("content")?.trim() ||
    "";

  return {
    sourceUrl: pageUrl,
    name: name.slice(0, 180),
    description: description.slice(0, 1200),
    price,
    images: images.slice(0, 5),
  };
}

function extractListingFromHtml(
  html: string,
  pageUrl: string,
  fallbackPrice: number
): { products: ScrapedProductItem[]; candidateLinks: string[] } {
  const $ = cheerio.load(html);
  const { products: ldProducts, itemLinks } = extractFromJsonLd($, pageUrl, fallbackPrice);
  const candidateLinks = new Set<string>(itemLinks);
  const products: ScrapedProductItem[] = [...ldProducts];

  const cardSelectors = [
    ".product-card",
    ".product-item",
    ".grid-product",
    "li.product",
    "[data-product-id]",
    "[class*='product-card' i]",
    "[class*='product_card' i]",
    "article",
  ];

  const seenNames = new Set(products.map((p) => p.name.toLowerCase()));

  for (const selector of cardSelectors) {
    $(selector).each((_, el) => {
      const card = $(el);
      const linkEl = card.find("a[href]").first();
      const href = resolveUrl(pageUrl, linkEl.attr("href"));
      if (href) candidateLinks.add(href);

      const title =
        card.find("h2, h3, h4, [class*='title' i], [class*='name' i]").first().text().trim() ||
        linkEl.attr("title")?.trim() ||
        "";

      if (!title || title.length < 3 || seenNames.has(title.toLowerCase())) return;

      const priceRaw = card.find("[class*='price' i]").first().text().trim();
      const price = parsePriceNumber(priceRaw) || fallbackPrice;

      const imgEl = card.find("img").first();
      const imgSrc =
        resolveUrl(pageUrl, imgEl.attr("data-src")) ||
        resolveUrl(pageUrl, imgEl.attr("src"));

      seenNames.add(title.toLowerCase());
      products.push({
        sourceUrl: href || pageUrl,
        name: title.slice(0, 180),
        description: "",
        price,
        images: imgSrc ? [imgSrc] : [],
      });
    });
    if (products.length >= 12) break;
  }

  // Fallback: collect links matching common product URL patterns
  if (candidateLinks.size === 0) {
    $("a[href]").each((_, el) => {
      const href = resolveUrl(pageUrl, $(el).attr("href"));
      if (!href) return;
      if (/\/(product|products|item|p|goods|catalog)\//i.test(href)) {
        candidateLinks.add(href);
      }
    });
  }

  return { products, candidateLinks: Array.from(candidateLinks) };
}

export function buildPaginatedUrls(
  rawInput: string,
  startPage: number,
  endPage: number
): string[] {
  const lines = rawInput
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const urls: string[] = [];
  const safeStart = Math.max(1, startPage || 1);
  const safeEnd = Math.min(Math.max(safeStart, endPage || safeStart), safeStart + 24);

  for (const line of lines) {
    if (line.includes("{page}")) {
      for (let p = safeStart; p <= safeEnd; p++) {
        urls.push(line.replace(/\{page\}/g, String(p)));
      }
    } else if (lines.length === 1 && endPage > startPage) {
      // Auto-append ?page= or &page= if user provided 1 URL + page range
      for (let p = safeStart; p <= safeEnd; p++) {
        const u = new URL(line);
        u.searchParams.set("page", String(p));
        urls.push(u.toString());
      }
    } else {
      urls.push(line);
    }
  }
  return Array.from(new Set(urls));
}

export async function scrapeMultiPageProducts(options: ScrapeOptions): Promise<{
  products: ScrapedProductItem[];
  pagesScanned: number;
  warnings: string[];
}> {
  const maxProducts = Math.min(Math.max(options.maxProducts || 100, 1), 300);
  const fallbackPrice = options.fallbackPrice && options.fallbackPrice > 0 ? options.fallbackPrice : 0;
  const warnings: string[] = [];
  const collected: ScrapedProductItem[] = [];
  const seenKeys = new Set<string>();
  let pagesScanned = 0;

  const addProduct = (item: ScrapedProductItem) => {
    if (collected.length >= maxProducts) return;
    const key = `${item.name.toLowerCase()}::${item.originalSku || ""}`;
    if (seenKeys.has(key)) return;
    seenKeys.add(key);
    collected.push(item);
  };

  for (const url of options.urls) {
    if (collected.length >= maxProducts) break;
    try {
      const { text, contentType, finalUrl } = await fetchText(url);
      pagesScanned++;

      // 1. Direct JSON response (Shopify products.json or WooCommerce Store API)
      if (contentType.includes("application/json") || url.endsWith(".json")) {
        const parsed = JSON.parse(text);
        if (Array.isArray(parsed)) {
          // WooCommerce store API array
          for (const item of parsed) {
            const p = item as Record<string, unknown>;
            const name = String(p.name || "").trim();
            if (!name) continue;
            const prices = (p.prices || {}) as Record<string, unknown>;
            const minor = Number(prices.currency_minor_unit ?? 2);
            const rawPrice = Number(prices.price || 0);
            const price = rawPrice > 0 ? rawPrice / Math.pow(10, minor) : fallbackPrice;
            const imgs = Array.isArray(p.images)
              ? (p.images as Array<Record<string, unknown>>)
                  .map((im) => resolveUrl(finalUrl, String(im.src || "")))
                  .filter((u): u is string => Boolean(u))
              : [];
            addProduct({
              sourceUrl: String(p.permalink || finalUrl),
              name,
              description: stripHtml(String(p.description || p.short_description || "")),
              price,
              originalSku: p.sku ? String(p.sku) : undefined,
              images: imgs.slice(0, 5),
            });
          }
        } else {
          for (const item of extractFromShopifyJson(parsed, finalUrl, fallbackPrice)) {
            addProduct(item);
          }
        }
        continue;
      }

      // 2. HTML listing or product page
      const { products, candidateLinks } = extractListingFromHtml(text, finalUrl, fallbackPrice);

      if (options.followProductPages && candidateLinks.length > 0) {
        // Crawl individual product pages in small batches of 4
        const toCrawl = candidateLinks.slice(0, maxProducts - collected.length);
        for (let i = 0; i < toCrawl.length; i += 4) {
          if (collected.length >= maxProducts) break;
          const batch = toCrawl.slice(i, i + 4);
          const results = await Promise.allSettled(
            batch.map(async (link) => {
              const res = await fetchText(link, 9000);
              return extractProductDetailFromHtml(res.text, res.finalUrl, fallbackPrice);
            })
          );
          for (const r of results) {
            if (r.status === "fulfilled" && r.value) {
              addProduct(r.value);
            }
          }
        }
      } else if (products.length > 0) {
        for (const item of products) addProduct(item);
      } else {
        // Maybe the URL itself is a single product page
        const single = extractProductDetailFromHtml(text, finalUrl, fallbackPrice);
        if (single) addProduct(single);
        else warnings.push(`No products detected on ${url}`);
      }
    } catch (err) {
      warnings.push(
        `${url}: ${err instanceof Error ? err.message : "Failed to fetch page"}`
      );
    }
  }

  return { products: collected, pagesScanned, warnings };
}
