import type { SMSProvider, SMSSendResult } from "../types";
import { toWhatsAppPhone } from "@/lib/phone";

export class WhatsAppProvider implements SMSProvider {
  async sendOTP(mobile: string, otp: string): Promise<SMSSendResult> {
    const token = process.env.WHATSAPP_ACCESS_TOKEN;
    const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
    const version = process.env.WHATSAPP_GRAPH_API_VERSION || "v21.0";
    const template = process.env.WHATSAPP_TEMPLATE_NAME || "otp_verification";
    const lang = process.env.WHATSAPP_TEMPLATE_LANGUAGE || "en_US";

    const to = toWhatsAppPhone(mobile);
    if (!token || !phoneId || !to) {
      return { success: false, error: "WhatsApp configuration or phone invalid" };
    }

    const res = await fetch(`https://graph.facebook.com/${version}/${phoneId}/messages`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to,
        type: "template",
        template: {
          name: template,
          language: { code: lang },
          components: [
            {
              type: "body",
              parameters: [{ type: "text", text: otp }],
            },
          ],
        },
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      return { success: false, error: `WhatsApp ${res.status}: ${errText}` };
    }

    const json = (await res.json()) as { messages?: Array<{ id?: string }> };
    return { success: true, messageId: json.messages?.[0]?.id };
  }

  async sendSMS(mobile: string, message: string): Promise<SMSSendResult> {
    const token = process.env.WHATSAPP_ACCESS_TOKEN;
    const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
    const version = process.env.WHATSAPP_GRAPH_API_VERSION || "v21.0";
    const to = toWhatsAppPhone(mobile);

    if (!token || !phoneId || !to) {
      return { success: false, error: "WhatsApp configuration invalid" };
    }

    const res = await fetch(`https://graph.facebook.com/${version}/${phoneId}/messages`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to,
        type: "text",
        text: { body: message },
      }),
    });

    if (!res.ok) {
      return { success: false, error: `WhatsApp error ${res.status}` };
    }
    const json = (await res.json()) as { messages?: Array<{ id?: string }> };
    return { success: true, messageId: json.messages?.[0]?.id };
  }
}
