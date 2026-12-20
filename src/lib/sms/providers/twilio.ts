import type { SMSProvider, SMSSendResult } from "../types";

export class TwilioProvider implements SMSProvider {
  async sendOTP(mobile: string, otp: string): Promise<SMSSendResult> {
    return this.sendSMS(mobile, `Your Dropply verification OTP is ${otp}. Valid for 10 minutes.`);
  }

  async sendSMS(mobile: string, message: string): Promise<SMSSendResult> {
    const sid = process.env.TWILIO_ACCOUNT_SID;
    const token = process.env.TWILIO_AUTH_TOKEN;
    const from = process.env.TWILIO_FROM_NUMBER;
    if (!sid || !token || !from) {
      return { success: false, error: "Twilio credentials missing" };
    }
    const form = new URLSearchParams({ To: mobile, From: from, Body: message });
    const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
      method: "POST",
      headers: {
        Authorization: `Basic ${Buffer.from(`${sid}:${token}`).toString("base64")}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: form.toString(),
    });
    return { success: res.ok, error: res.ok ? undefined : `Twilio ${res.status}` };
  }
}
