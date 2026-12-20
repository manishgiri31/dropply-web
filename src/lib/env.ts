/**
 * Runtime environment validation for Dropply Enterprises.
 */

const RAZORPAY_ENABLED = process.env.NEXT_PUBLIC_RAZORPAY_ENABLED === "true";

const REQUIRED_SERVER: string[] = [
  "DATABASE_URL",
  "NEXTAUTH_URL",
  "NEXTAUTH_SECRET",
  "R2_ACCOUNT_ID",
  "R2_ACCESS_KEY_ID",
  "R2_SECRET_ACCESS_KEY",
  "R2_BUCKET_NAME",
  "R2_PUBLIC_URL",
  "JWT_SECRET",
  "ENCRYPTION_KEY",
  ...(RAZORPAY_ENABLED ? ["RAZORPAY_KEY_ID", "RAZORPAY_KEY_SECRET", "RAZORPAY_WEBHOOK_SECRET"] : []),
];

const REQUIRED_PUBLIC: string[] = [
  "NEXT_PUBLIC_APP_URL",
  ...(RAZORPAY_ENABLED ? ["NEXT_PUBLIC_RAZORPAY_KEY_ID"] : []),
];

export function getMissingEnvVars(): string[] {
  const missing: string[] = [];

  for (const key of REQUIRED_SERVER) {
    const val = process.env[key];
    if (!val || val.trim() === "" || val.startsWith("replace_with") || val.startsWith("your_")) {
      missing.push(key);
    }
  }

  for (const key of REQUIRED_PUBLIC) {
    const val = process.env[key];
    if (!val || val.trim() === "") {
      missing.push(key);
    }
  }

  return missing;
}

function validateEnv() {
  const missing = getMissingEnvVars();
  if (missing.length > 0) {
    throw new Error(
      `[env] Missing or placeholder environment variable(s):\n  ${missing.join("\n  ")}\n\n` +
        `Copy .env.example to .env and fill in real values.\n`
    );
  }
}

if (typeof window === "undefined" && process.env.NODE_ENV !== "test") {
  try {
    validateEnv();
  } catch (err) {
    if (process.env.NODE_ENV === "production") {
      throw err;
    } else {
      console.warn(String(err));
    }
  }
}

export const env = {
  DATABASE_URL: process.env.DATABASE_URL ?? "",
  NEXTAUTH_URL: process.env.NEXTAUTH_URL ?? "http://localhost:3000",
  NEXTAUTH_SECRET: process.env.NEXTAUTH_SECRET ?? "",
  RAZORPAY_ENABLED,
  RAZORPAY_KEY_ID: process.env.RAZORPAY_KEY_ID ?? "",
  RAZORPAY_KEY_SECRET: process.env.RAZORPAY_KEY_SECRET ?? "",
  R2_ACCOUNT_ID: process.env.R2_ACCOUNT_ID ?? "",
  R2_ACCESS_KEY_ID: process.env.R2_ACCESS_KEY_ID ?? "",
  R2_SECRET_ACCESS_KEY: process.env.R2_SECRET_ACCESS_KEY ?? "",
  R2_BUCKET_NAME: process.env.R2_BUCKET_NAME ?? "dropply-media",
  R2_PUBLIC_URL: process.env.R2_PUBLIC_URL ?? "",
  JWT_SECRET: process.env.JWT_SECRET ?? "",
  RESEND_API_KEY: process.env.RESEND_API_KEY ?? "",
  EMAIL_FROM: process.env.EMAIL_FROM ?? "Dropply <orders@dropply.in>",
  ENCRYPTION_KEY: process.env.ENCRYPTION_KEY ?? "",
  NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL ?? "https://dropply.in",
};
