const MOBILE_REGEX = /^[6-9]\d{9}$/;

export function normalizeIndianMobile(input: string): string | null {
  if (!input) return null;
  let digits = input.trim().replace(/[\s-]/g, "");

  if (digits.startsWith("+91")) {
    digits = digits.slice(3);
  } else if (digits.startsWith("91") && digits.length === 12) {
    digits = digits.slice(2);
  } else if (digits.startsWith("0") && digits.length === 11) {
    digits = digits.slice(1);
  }

  return MOBILE_REGEX.test(digits) ? digits : null;
}

export function toWhatsAppPhone(input: string | null | undefined): string | null {
  if (!input) return null;
  let digits = input.replace(/[\s+\-.()]/g, "");
  if (!/^\d+$/.test(digits)) return null;

  if (digits.length === 10) digits = `91${digits}`;
  else if (digits.length === 11 && digits.startsWith("0")) digits = `91${digits.slice(1)}`;

  if (digits.length < 11 || digits.length > 15) return null;
  if (digits.startsWith("91") && digits.length === 12 && !MOBILE_REGEX.test(digits.slice(2))) return null;
  return digits;
}

const PLACEHOLDER_EMAIL_DOMAIN = "phone.dropply.invalid";

export function placeholderEmailForMobile(mobile: string): string {
  return `${mobile}@${PLACEHOLDER_EMAIL_DOMAIN}`;
}

export function isPlaceholderEmail(email: string): boolean {
  return email.endsWith(`@${PLACEHOLDER_EMAIL_DOMAIN}`);
}
