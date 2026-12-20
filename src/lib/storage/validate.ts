const PDF_MAGIC = Buffer.from("%PDF-", "ascii");

export function looksLikePdf(buffer: Buffer): boolean {
  return buffer.subarray(0, PDF_MAGIC.length).equals(PDF_MAGIC);
}

const SHARP_FORMAT_TO_MIME: Record<string, string> = {
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

export async function detectImageMimeType(buffer: Buffer): Promise<string | null> {
  try {
    const sharp = (await import("sharp")).default;
    const metadata = await sharp(buffer).metadata();
    if (!metadata.format) return null;
    return SHARP_FORMAT_TO_MIME[metadata.format] ?? null;
  } catch {
    return null;
  }
}
