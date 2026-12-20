import { baseTemplate } from "./base";

export function passwordResetTemplate(name: string, resetUrlOrOtp: string): string {
  return baseTemplate(
    "Reset Password — Dropply",
    `
    <h1 class="title">Password Reset Request</h1>
    <p class="text">Hi ${name},</p>
    <p class="text">Use the reset verification token/code below to set a new password for your Dropply account:</p>
    <div class="otp-box">
      <div class="otp">${resetUrlOrOtp}</div>
      <div class="otp-label">Valid for 15 minutes</div>
    </div>
    <p class="small">If you did not request a password reset, secure your account immediately.</p>
    `
  );
}
