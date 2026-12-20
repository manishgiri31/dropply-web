import type { SMSProvider, SMSSendResult } from "../types";

export class Fast2SMSProvider implements SMSProvider {
  async sendOTP(mobile: string, otp: string): Promise<SMSSendResult> {
    const apiKey = process.env.FAST2SMS_API_KEY;
    if (!apiKey) return { success: false, error: "FAST2SMS_API_KEY missing" };

    const res = await fetch("https://www.fast2sms.com/dev/bulkV2", {
      method: "POST",
      headers: { authorization: apiKey, "Content-Type": "application/json" },
      body: JSON.stringify({
        route: "otp",
        variables_values: otp,
        numbers: mobile.replace(/\D/g, "").slice(-10),
      }),
    });
    return { success: res.ok, error: res.ok ? undefined : `Fast2SMS ${res.status}` };
  }

  async sendSMS(mobile: string, message: string): Promise<SMSSendResult> {
    const apiKey = process.env.FAST2SMS_API_KEY;
    if (!apiKey) return { success: false, error: "FAST2SMS_API_KEY missing" };
    const res = await fetch("https://www.fast2sms.com/dev/bulkV2", {
      method: "POST",
      headers: { authorization: apiKey, "Content-Type": "application/json" },
      body: JSON.stringify({
        route: "q",
        message,
        numbers: mobile.replace(/\D/g, "").slice(-10),
      }),
    });
    return { success: res.ok };
  }
}
