import type { SMSProvider, SMSSendResult } from "../types";

export class MSG91Provider implements SMSProvider {
  async sendOTP(mobile: string, otp: string, templateId?: string): Promise<SMSSendResult> {
    const authKey = process.env.MSG91_AUTH_KEY;
    const tpl = templateId || process.env.MSG91_OTP_TEMPLATE_ID;
    if (!authKey || !tpl) {
      return { success: false, error: "MSG91 not configured" };
    }
    const digits = mobile.replace(/\D/g, "");
    const res = await fetch(
      `https://control.msg91.com/api/v5/otp?template_id=${encodeURIComponent(tpl)}&mobile=${digits}&otp=${encodeURIComponent(otp)}`,
      {
        method: "POST",
        headers: { authkey: authKey, "Content-Type": "application/json" },
      }
    );
    return { success: res.ok, error: res.ok ? undefined : `MSG91 ${res.status}` };
  }

  async sendSMS(): Promise<SMSSendResult> {
    return { success: false, error: "MSG91 generic SMS requires approved DLT flow" };
  }
}
