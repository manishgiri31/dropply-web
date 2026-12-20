export function sanitizeReturnUrl(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed.startsWith("/")) return null;
  if (trimmed.startsWith("//") || trimmed.startsWith("/\\")) return null;
  if (/^https?:\/\//i.test(trimmed) || /^javascript:/i.test(trimmed)) return null;
  return trimmed;
}

export function normalizeIndianMobile10(input: string): string {
  const digits = input.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) return digits.slice(1);
  return digits.slice(-10);
}

export function isValidIndianMobile10(input: string): boolean {
  return /^[6-9]\d{9}$/.test(normalizeIndianMobile10(input));
}

export function resolveRoleRedirect(params: {
  role: string;
  next?: string | null;
  buyerStatus?: string | null;
  supplierStatus?: string | null;
  supplierOnboardingComplete?: boolean;
}): string {
  const safeNext = sanitizeReturnUrl(params.next);
  if (safeNext) return safeNext;

  const role = params.role.toUpperCase();
  if (
    role === "ADMIN" ||
    role === "SUPER_ADMIN" ||
    role === "STAFF" ||
    role === "SALES" ||
    role === "SUPPORT" ||
    role === "PRODUCTION" ||
    role === "DISPATCH" ||
    role === "ACCOUNTS" ||
    role === "MARKETING"
  ) {
    return "/admin";
  }

  if (role === "SUPPLIER") {
    if (params.supplierOnboardingComplete === false) {
      return "/supplier/onboarding";
    }
    return "/supplier";
  }

  if (role === "BUYER") {
    if (params.buyerStatus === "PENDING") {
      return "/pending-approval";
    }
    return "/buyer";
  }

  return "/";
}
