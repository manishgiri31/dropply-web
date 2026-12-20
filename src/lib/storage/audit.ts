import { prisma } from "@/lib/db/prisma";

export async function recordStorageAudit(params: {
  userId?: string;
  action: "UPLOAD" | "DELETE" | "SIGNED_URL" | "PRIVATE_DOWNLOAD";
  fileKey: string;
  fileUrl?: string;
  metadata?: Record<string, unknown>;
}) {
  try {
    await prisma.storageAuditLog.create({
      data: {
        userId: params.userId,
        action: params.action,
        fileKey: params.fileKey,
        fileUrl: params.fileUrl,
        metadata: params.metadata ? JSON.parse(JSON.stringify(params.metadata)) : undefined,
      },
    });
  } catch (err) {
    console.warn("[StorageAudit] failed to write log:", err);
  }
}
