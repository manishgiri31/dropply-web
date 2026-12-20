import { baseTemplate } from "./base";

export function loginOtpTemplate(name: string, otp: string): string {
  return baseTemplate(
    "Login Verification Code — Dropply",
    `
    <h1 class="title">One-Time Login Passcode</h1>
    <p class="text">Hello ${name},</p>
    <p class="text">Enter this 6-digit OTP to complete signing into your Dropply trade account:</p>
    <div class="otp-box">
      <div class="otp">${otp}</div>
      <div class="otp-label">Valid for 10 minutes</div>
    </div>
    <p class="small">Do not share this passcode with anyone. Dropply staff will never ask for your OTP.</p>
    `
  );
}
