import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

let r2Client: S3Client | null = null;

function requireEnv(key: string): string {
  const val = process.env[key]?.trim();
  if (!val || /^your[_-]|^replace_with/i.test(val)) {
    throw new Error(`[R2] Missing or placeholder environment variable: ${key}`);
  }
  return val;
}

export function getR2Endpoint(): string {
  const explicit = process.env.R2_ENDPOINT?.trim();
  if (explicit && !/^your[_-]|^replace_with/i.test(explicit)) {
    return explicit.replace(/\/$/, "");
  }
  const accountId = requireEnv("R2_ACCOUNT_ID");
  return `https://${accountId}.r2.cloudflarestorage.com`;
}

export function getR2Client(): S3Client {
  if (!r2Client) {
    const accessKeyId = requireEnv("R2_ACCESS_KEY_ID");
    const secretAccessKey = requireEnv("R2_SECRET_ACCESS_KEY");

    r2Client = new S3Client({
      region: "auto",
      endpoint: getR2Endpoint(),
      credentials: { accessKeyId, secretAccessKey },
    });
  }
  return r2Client;
}

export function getR2Bucket(): string {
  return process.env.R2_BUCKET_NAME?.trim() || "dropply-media";
}

export function getR2PrivateBucket(): string {
  return process.env.R2_PRIVATE_BUCKET_NAME?.trim() || getR2Bucket();
}

export function getR2PublicUrl(): string {
  const raw =
    process.env.R2_PUBLIC_URL?.trim() ||
    process.env.R2_PUBLIC_BASE_URL?.trim() ||
    "https://cdn.dropply.in";
  return raw.replace(/\/$/, "");
}

export function getPublicMediaUrl(key: string): string {
  return `${getR2PublicUrl()}/${key.replace(/^\/+/, "")}`;
}

export interface UploadResult {
  key: string;
  url: string;
  size: number;
}

export async function uploadBuffer(
  buffer: Buffer,
  key: string,
  contentType: string,
  cacheControl = "public, max-age=31536000, immutable",
  bucket = getR2Bucket()
): Promise<UploadResult> {
  await getR2Client().send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: buffer,
      ContentType: contentType,
      CacheControl: cacheControl,
    })
  );

  return {
    key,
    url: getPublicMediaUrl(key),
    size: buffer.byteLength,
  };
}

export const uploadFile = uploadBuffer;

/**
 * Optimizes a product/carton image using Sharp into WebP (2400px original,
 * 900px medium, 300px thumbnail) and uploads all 3 variants to Cloudflare R2.
 */
export async function uploadProductImage(
  inputBuffer: Buffer,
  keys: { orig: string; med: string; thumb: string }
): Promise<{
  original: UploadResult;
  medium: UploadResult;
  thumbnail: UploadResult;
}> {
  let sharp: (typeof import("sharp"))["default"];
  try {
    sharp = (await import("sharp")).default;
  } catch {
    const [original, medium, thumbnail] = await Promise.all([
      uploadBuffer(inputBuffer, keys.orig, "image/webp"),
      uploadBuffer(inputBuffer, keys.med, "image/webp"),
      uploadBuffer(inputBuffer, keys.thumb, "image/webp"),
    ]);
    return { original, medium, thumbnail };
  }

  const [origBuf, medBuf, thumbBuf] = await Promise.all([
    sharp(inputBuffer)
      .resize({
        width: 2400,
        height: 2400,
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({ quality: 90 })
      .toBuffer(),
    sharp(inputBuffer)
      .resize({
        width: 900,
        height: 900,
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({ quality: 85 })
      .toBuffer(),
    sharp(inputBuffer)
      .resize({ width: 300, height: 300, fit: "cover" })
      .webp({ quality: 80 })
      .toBuffer(),
  ]);

  const [original, medium, thumbnail] = await Promise.all([
    uploadBuffer(origBuf, keys.orig, "image/webp"),
    uploadBuffer(medBuf, keys.med, "image/webp"),
    uploadBuffer(thumbBuf, keys.thumb, "image/webp"),
  ]);

  return { original, medium, thumbnail };
}

export async function uploadPrivateDocument(
  buffer: Buffer,
  key: string,
  contentType: string
): Promise<{ key: string; storedUrl: string; size: number }> {
  const bucket = getR2PrivateBucket();
  await getR2Client().send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: buffer,
      ContentType: contentType,
      CacheControl: "private, no-store",
    })
  );
  return {
    key,
    storedUrl: `r2-private://${key}`,
    size: buffer.byteLength,
  };
}

export async function uploadPdf(
  buffer: Buffer,
  key: string
): Promise<UploadResult> {
  return uploadBuffer(
    buffer,
    key,
    "application/pdf",
    "private, no-cache",
    getR2PrivateBucket()
  );
}

export async function createPresignedUpload(params: {
  bucketType: "PUBLIC" | "PRIVATE";
  key: string;
  contentType: string;
  expiresInSeconds?: number;
}) {
  const client = getR2Client();
  const bucket =
    params.bucketType === "PUBLIC" ? getR2Bucket() : getR2PrivateBucket();

  const command = new PutObjectCommand({
    Bucket: bucket,
    Key: params.key,
    ContentType: params.contentType,
  });

  const uploadUrl = await getSignedUrl(client, command, {
    expiresIn: params.expiresInSeconds ?? 300,
  });

  return {
    uploadUrl,
    bucket,
    key: params.key,
    publicUrl:
      params.bucketType === "PUBLIC" ? getPublicMediaUrl(params.key) : null,
  };
}

export async function createPresignedPrivateDownload(
  key: string,
  expiresInSeconds = 900
): Promise<string> {
  const client = getR2Client();
  const command = new GetObjectCommand({
    Bucket: getR2PrivateBucket(),
    Key: key,
  });
  return getSignedUrl(client, command, { expiresIn: expiresInSeconds });
}

export async function deleteR2Object(
  key: string,
  bucket = getR2Bucket()
): Promise<void> {
  await getR2Client().send(
    new DeleteObjectCommand({
      Bucket: bucket,
      Key: key,
    })
  );
}

export const deleteFile = deleteR2Object;
