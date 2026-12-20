import { baseTemplate } from "./base";

export function welcomeTemplate(firmName: string, role: "BUYER" | "SUPPLIER"): string {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://dropply.in";
  return baseTemplate(
    "Welcome to Dropply B2B",
    `
    <h1 class="title">Welcome to Dropply, ${firmName}!</h1>
    <p class="text">
      ${
        role === "SUPPLIER"
          ? "Your factory/supplier onboarding application has been received. Once KYC and Shiprocket pickup warehouse checks complete, you can list building material cartons with instant margin pricing."
          : "Your B2B buyer account is ready for wholesale hardware, fasteners, plywood, sanitaryware, and plumbing sourcing across India."
      }
    </p>
    <a class="btn" href="${appUrl}/login">Open Trade Portal</a>
    `
  );
}
