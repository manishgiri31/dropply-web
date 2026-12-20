import { prisma } from "@/lib/db/prisma";

const GRAPH_API_VERSION =
  process.env.WHATSAPP_GRAPH_API_VERSION?.trim() || "v25.0";
const DEFAULT_OTP_TEMPLATE =
  process.env.WHATSAPP_TEMPLATE_NAME?.trim() || "login_otp";
const OTP_TEMPLATE_LANG =
  process.env.WHATSAPP_TEMPLATE_LANGUAGE?.trim() || "en";
const ORDER_TEMPLATE_LANG =
  process.env.WHATSAPP_ORDER_TEMPLATE_LANGUAGE?.trim() || "en";
const REQUEST_TIMEOUT_MS = 10_000;

export function toWhatsAppPhone(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 10 && /^[6-9]/.test(digits)) return `91${digits}`;
  if (digits.length >= 11 && digits.length <= 15) return digits;
  return null;
}

/**
 * Sends OTP via Meta WhatsApp Cloud API using an approved Authentication
 * template with a Copy Code button.
 */
export async function sendWhatsAppOtp(
  mobile: string,
  otp: string,
  templateName = DEFAULT_OTP_TEMPLATE
): Promise<{ success: boolean; messageId?: string; error?: string }> {
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN?.trim() || "";
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim() || "";

  if (!accessToken || !phoneNumberId) {
    return { success: false, error: "WhatsApp credentials not configured" };
  }

  const toPhone = toWhatsAppPhone(mobile);
  if (!toPhone) {
    return { success: false, error: "Invalid mobile number for WhatsApp" };
  }

  const url = `https://graph.facebook.com/${GRAPH_API_VERSION}/${phoneNumberId}/messages`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to: toPhone,
        type: "template",
        template: {
          name: templateName,
          language: { code: OTP_TEMPLATE_LANG },
          components: [
            { type: "body", parameters: [{ type: "text", text: otp }] },
            {
              type: "button",
              sub_type: "url",
              index: "0",
              parameters: [{ type: "text", text: otp }],
            },
          ],
        },
      }),
      signal: controller.signal,
    });

    const data = (await res.json().catch(() => undefined)) as
      | { messages?: Array<{ id?: string }>; error?: { message?: string } }
      | undefined;

    if (res.ok && data?.messages?.[0]?.id) {
      return { success: true, messageId: data.messages[0].id };
    }
    return {
      success: false,
      error: data?.error?.message || "WhatsApp API request failed",
    };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "WhatsApp API error",
    };
  } finally {
    clearTimeout(timeout);
  }
}

export type OrderWhatsAppEvent =
  | "ORDER_CONFIRMED"
  | "ORDER_CANCELLED"
  | "ORDER_SHIPPED";

const TEMPLATE_BY_EVENT: Record<OrderWhatsAppEvent, string> = {
  ORDER_CONFIRMED: "order_confirmed",
  ORDER_CANCELLED: "order_cancelled",
  ORDER_SHIPPED: "order_shipped",
};

const FLAG_BY_EVENT = {
  ORDER_CONFIRMED: "confirmationSentAt",
  ORDER_CANCELLED: "cancelNotifiedAt",
  ORDER_SHIPPED: "shippedNotifiedAt",
} as const;

export async function notifyOrderWhatsApp(
  orderId: string,
  event: OrderWhatsAppEvent
): Promise<void> {
  if (process.env.WHATSAPP_ORDER_NOTIFICATIONS !== "true") return;

  const token = process.env.WHATSAPP_ACCESS_TOKEN?.trim() || "";
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim() || "";
  if (!token || !phoneNumberId) return;

  const flag = FLAG_BY_EVENT[event];
  let claimed = false;

  try {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        items: true,
        subOrders: { select: { waybill: true, expectedDelivery: true } },
        cancellation: { select: { reason: true } },
      },
    });
    if (!order || order[flag]) return;

    const phone = toWhatsAppPhone(order.shippingPhone);
    if (!phone) return;

    const claim = await prisma.order.updateMany({
      where: { id: orderId, [flag]: null },
      data: { [flag]: new Date() },
    });
    if (claim.count === 0) return;
    claimed = true;

    const itemsSummary = order.items
      .map((i) => `${i.productName} x${i.packsQty}`)
      .join(", ")
      .slice(0, 280);

    let values: string[];
    if (event === "ORDER_CONFIRMED") {
      values = [
        order.shippingName,
        order.orderNumber,
        itemsSummary || "Wholesale Boxes",
        "To be confirmed",
      ];
    } else if (event === "ORDER_CANCELLED") {
      values = [
        order.shippingName,
        order.orderNumber,
        order.cancellation?.reason || "Order cancelled",
      ];
    } else {
      const awb = order.subOrders.find((s) => s.waybill)?.waybill || "-";
      values = [
        order.shippingName,
        order.orderNumber,
        "Shiprocket",
        awb,
        "To be confirmed",
      ];
    }

    const res = await fetch(
      `https://graph.facebook.com/${GRAPH_API_VERSION}/${phoneNumberId}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          recipient_type: "individual",
          to: phone,
          type: "template",
          template: {
            name: TEMPLATE_BY_EVENT[event],
            language: { code: ORDER_TEMPLATE_LANG },
            components: [
              {
                type: "body",
                parameters: values.map((v) => ({
                  type: "text",
                  text: String(v).replace(/\s+/g, " ").trim().slice(0, 1024) || "-",
                })),
              },
            ],
          },
        }),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      }
    );

    if (!res.ok) {
      throw new Error(`WhatsApp order template HTTP ${res.status}`);
    }
  } catch (err) {
    console.error("[WhatsApp] Order notification error:", err);
    if (claimed) {
      await prisma.order
        .updateMany({ where: { id: orderId }, data: { [flag]: null } })
        .catch(() => undefined);
    }
  }
}
