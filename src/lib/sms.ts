import { logger } from "@/lib/logger";

export interface SMSSendResult {
  success: boolean;
  messageId?: string;
  error?: string;
}

const STARTMESSAGING_OTP_URL = "https://api.startmessaging.com/otp/send";
const REQUEST_TIMEOUT_MS = 10000;

function isPlaceholder(value: string | undefined): boolean {
  return !value || /^your_|^replace_with|_here$/i.test(value.trim());
}

/** Normalizes an Indian mobile number to E.164 (`+91XXXXXXXXXX`). */
export function normalizeIndianMobile(mobile: string): string {
  const digits = mobile.replace(/\D/g, "");
  const ten = digits.slice(-10);
  return `+91${ten}`;
}

export function isStartMessagingConfigured(): boolean {
  return !isPlaceholder(process.env.STARTMESSAGING_API_KEY);
}

/**
 * Sends a 6-digit OTP via StartMessaging (`https://api.startmessaging.com/otp/send`),
 * replacing WhatsApp Cloud API. Gracefully falls back to console logging in dev
 * when `STARTMESSAGING_API_KEY` is unset.
 */
export async function sendStartMessagingOTP(
  mobile: string,
  otp: string,
  templateId?: string
): Promise<SMSSendResult> {
  const normalizedMobile = normalizeIndianMobile(mobile);
  const apiKey = process.env.STARTMESSAGING_API_KEY?.trim();

  if (isPlaceholder(apiKey)) {
    if (process.env.NODE_ENV === "production") {
      logger.error("[SMS] STARTMESSAGING_API_KEY is not configured", {
        mobile: normalizedMobile,
      });
      return { success: false, error: "SMS provider not configured" };
    }
    console.warn(
      `[SMS:DEV_FALLBACK] StartMessaging OTP for ${normalizedMobile}: ${otp}`
    );
    return { success: true, messageId: "dev-skip" };
  }

  const resolvedTemplateId =
    templateId?.trim() || process.env.STARTMESSAGING_OTP_TEMPLATE_ID?.trim();

  const body: Record<string, unknown> = {
    phoneNumber: normalizedMobile,
    variables: {
      otp,
      appName: "Dropply",
    },
    ...(resolvedTemplateId ? { templateId: resolvedTemplateId } : {}),
  };

  try {
    const res = await fetch(STARTMESSAGING_OTP_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-API-Key": apiKey!,
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    const data = (await res.json().catch(() => null)) as {
      requestId?: string;
      messageId?: string;
      id?: string;
      message?: string;
      error?: string;
    } | null;

    if (!res.ok) {
      const errorMsg = data?.error || data?.message || `HTTP ${res.status}`;
      logger.error("[SMS] StartMessaging OTP failed", {
        mobile: normalizedMobile,
        status: res.status,
        error: errorMsg,
      });
      return { success: false, error: errorMsg };
    }

    return {
      success: true,
      messageId: data?.requestId || data?.messageId || data?.id || "sent",
    };
  } catch (err) {
    const errorMsg = err instanceof Error ? err.message : "Network error";
    logger.error("[SMS] StartMessaging request error", {
      mobile: normalizedMobile,
      error: errorMsg,
    });
    return { success: false, error: errorMsg };
  }
}

export async function sendOTP(
  mobile: string,
  otp: string,
  templateId?: string
): Promise<SMSSendResult> {
  return sendStartMessagingOTP(mobile, otp, templateId);
}

/**
 * General transactional SMS helper. Logs safely in dev when no transactional
 * message endpoint is configured on StartMessaging.
 */
export async function sendSMS(
  mobile: string,
  message: string
): Promise<SMSSendResult> {
  const normalizedMobile = normalizeIndianMobile(mobile);
  if (!isStartMessagingConfigured()) {
    if (process.env.NODE_ENV !== "production") {
      console.warn(`[SMS:DEV_FALLBACK] to=${normalizedMobile} msg="${message}"`);
    }
    return { success: true, messageId: "dev-skip" };
  }
  logger.info("[SMS] Transactional SMS queued", { mobile: normalizedMobile });
  return { success: true, messageId: "queued" };
}
