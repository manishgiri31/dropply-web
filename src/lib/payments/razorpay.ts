import crypto from "node:crypto";
import Razorpay from "razorpay";
import { timingSafeEqualHex } from "@/lib/crypto/encryption";

let razorpayInstance: Razorpay | null = null;

export function isRazorpayEnabled(): boolean {
  if (process.env.NEXT_PUBLIC_RAZORPAY_ENABLED !== "true") {
    return false;
  }
  return Boolean(
    process.env.RAZORPAY_KEY_ID?.trim() &&
      process.env.RAZORPAY_KEY_SECRET?.trim() &&
      !process.env.RAZORPAY_KEY_ID.startsWith("rzp_test_XXXX")
  );
}

export function getRazorpayClient(): Razorpay {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) {
    throw new Error("RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET must be configured");
  }
  if (!razorpayInstance) {
    razorpayInstance = new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    });
  }
  return razorpayInstance;
}

export async function refundPayment(
  razorpayPaymentId: string,
  amountInPaise: number,
  notes?: Record<string, string>
): Promise<{ refundId: string; status: string }> {
  const refund = await getRazorpayClient().payments.refund(razorpayPaymentId, {
    amount: amountInPaise,
    speed: "normal",
    notes,
  });
  return { refundId: refund.id, status: refund.status };
}

export function verifyRazorpayCheckoutSignature(params: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}): boolean {
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) {
    throw new Error("RAZORPAY_KEY_SECRET is not configured");
  }

  const expected = crypto
    .createHmac("sha256", secret)
    .update(`${params.razorpayOrderId}|${params.razorpayPaymentId}`, "utf8")
    .digest("hex");

  return timingSafeEqualHex(expected, params.razorpaySignature);
}

export function verifyRazorpayWebhookSignature(
  rawBody: string,
  signatureHeader: string
): boolean {
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!webhookSecret) {
    throw new Error("RAZORPAY_WEBHOOK_SECRET is not configured");
  }

  const expected = crypto
    .createHmac("sha256", webhookSecret)
    .update(rawBody, "utf8")
    .digest("hex");

  return timingSafeEqualHex(expected, signatureHeader);
}
