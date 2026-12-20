export function cleanIndianMobile(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length >= 12 && digits.startsWith("91")) {
    return digits.slice(2, 12);
  }
  if (digits.length === 11 && digits.startsWith("0")) {
    return digits.slice(1, 11);
  }
  return digits.slice(0, 10);
}

export function isValidIndianMobile(raw: string): boolean {
  return /^[6-9]\d{9}$/.test(cleanIndianMobile(raw));
}

export function isValidEmail(raw: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw.trim().toLowerCase());
}

export function isValidGstin(raw: string): boolean {
  if (!raw.trim()) return true;
  return /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(
    raw.trim().toUpperCase()
  );
}

export function maskMobile(raw: string): string {
  const ten = cleanIndianMobile(raw);
  if (ten.length < 10) return `+91 ${ten}`;
  return `+91 ${ten.slice(0, 5)} •••${ten.slice(8)}`;
}

export function maskEmail(raw: string): string {
  const email = raw.trim().toLowerCase();
  const [local, domain] = email.split("@");
  if (!local || !domain) return email;
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}••••@${domain}`;
}

export function getSafeNextParam(params: { get: (k: string) => string | null }): string | null {
  const candidate = params.get("next") || params.get("redirect");
  if (!candidate) return null;
  const trimmed = candidate.trim();
  if (!trimmed.startsWith("/")) return null;
  if (trimmed.startsWith("//") || trimmed.startsWith("/\\")) return null;
  if (/^https?:\/\//i.test(trimmed) || /^javascript:/i.test(trimmed)) return null;
  return trimmed;
}

export interface PasswordStrength {
  score: 0 | 1 | 2 | 3;
  label: string;
  hasMinLen: boolean;
  hasNumber: boolean;
  hasStrongMix: boolean;
}

export function evaluatePasswordStrength(password: string): PasswordStrength {
  const hasMinLen = password.length >= 8;
  const hasNumber = /\d/.test(password);
  const hasStrongMix =
    password.length >= 10 && /[A-Z]/.test(password) && /[^A-Za-z0-9]/.test(password);

  if (!password) {
    return { score: 0, label: "", hasMinLen, hasNumber, hasStrongMix };
  }
  if (hasMinLen && hasNumber && hasStrongMix) {
    return { score: 3, label: "Strong", hasMinLen, hasNumber, hasStrongMix };
  }
  if (hasMinLen && hasNumber) {
    return { score: 2, label: "Good", hasMinLen, hasNumber, hasStrongMix };
  }
  return { score: 1, label: "Needs 8+ chars & 1 number", hasMinLen, hasNumber, hasStrongMix };
}

export function formatCountdown(seconds: number): string {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${String(secs).padStart(2, "0")}`;
}
