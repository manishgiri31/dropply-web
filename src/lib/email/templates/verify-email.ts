import { baseTemplate } from "./base";

export function verifyEmailTemplate(name: string, otp: string): string {
  return baseTemplate(
    "Verify Your Email — Dropply",
    `
    <h1 class="title">Verify Your Trade Email</h1>
    <p class="text">Namaste ${name},</p>
    <p class="text">Use the verification code below to confirm your email address on Dropply B2B Building Materials Portal:</p>
    <div class="otp-box">
      <div class="otp">${otp}</div>
      <div class="otp-label">Expires in 10 minutes</div>
    </div>
    <p class="small">If you did not request this verification, you can safely ignore this email.</p>
    `
  );
}
