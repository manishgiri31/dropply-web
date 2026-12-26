import { Resend } from "resend";
import { getCompanySellerInfo } from "@/lib/tax/seller-config";

export const DEFAULT_EMAIL_FROM = "info@dropply.in";
export const DEFAULT_ACCOUNTS_EMAIL = "accounts@dropply.in";

export interface SendEmailOptions {
  to: string | string[];
  subject: string;
  html: string;
  from?: string;
  replyTo?: string;
  idempotencyKey?: string;
}

export interface SendEmailResult {
  id: string;
  skipped?: boolean;
}

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (ch) => {
    const map: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return map[ch] ?? ch;
  });
}

export function baseEmailTemplate(title: string, bodyHtml: string): string {
  const company = getCompanySellerInfo();
  const accountsEmail = process.env.ACCOUNTS_EMAIL?.trim() || DEFAULT_ACCOUNTS_EMAIL;

  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8" /><title>${escapeHtml(title)}</title></head>
<body style="margin:0;padding:0;background:#f5f5f7;font-family:Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#1d1d1f;">
  <div style="max-width:600px;margin:24px auto;background:#ffffff;border:1px solid #e0e0e0;border-radius:18px;overflow:hidden;">
    <div style="padding:24px 28px;border-bottom:1px solid #f0f0f0;">
      <div style="font-size:18px;font-weight:600;letter-spacing:-0.02em;color:#1d1d1f;">
        Dropply<span style="color:#7c4a2d;">.</span>
      </div>
      <div style="font-size:12px;color:#6e6e73;margin-top:2px;">
        ${escapeHtml(company.displayName)} · Yamuna Nagar, Haryana (${escapeHtml(company.stateCode)})
      </div>
    </div>
    <div style="padding:28px;">
      ${bodyHtml}
    </div>
    <div style="padding:18px 28px;background:#f5f5f7;border-top:1px solid #e0e0e0;font-size:11px;line-height:1.5;color:#6e6e73;">
      ${escapeHtml(company.displayName)} · GSTIN ${escapeHtml(company.gstin)}<br/>
      ${escapeHtml(company.address)}<br/>
      Support: ${escapeHtml(company.email)} · Accounts: ${escapeHtml(accountsEmail)} · ${escapeHtml(company.phone)}
    </div>
  </div>
</body>
</html>`;
}

export async function sendEmail(
  opts: SendEmailOptions
): Promise<SendEmailResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const company = getCompanySellerInfo();
  const rawFrom =
    opts.from?.trim() ||
    process.env.EMAIL_FROM?.trim() ||
    DEFAULT_EMAIL_FROM;

  const formattedFrom = rawFrom.includes("<")
    ? rawFrom
    : `${company.displayName} <${rawFrom}>`;

  if (!apiKey || /^your_|^replace_with|^re_XXX/i.test(apiKey)) {
    console.info(
      `[Email:CONSOLE_FALLBACK] from="${formattedFrom}" to=${Array.isArray(opts.to) ? opts.to.join(",") : opts.to} subject="${opts.subject}"`
    );
    return { id: "skipped", skipped: true };
  }

  const resend = new Resend(apiKey);
  const { data, error } = await resend.emails.send({
    from: formattedFrom,
    to: opts.to,
    subject: opts.subject,
    html: opts.html,
    ...(opts.replyTo ? { replyTo: opts.replyTo } : {}),
    ...(opts.idempotencyKey ? { idempotencyKey: opts.idempotencyKey } : {}),
  });

  if (error) {
    console.error("[Email] Resend API error:", error);
    throw new Error(error.message);
  }

  return { id: data?.id ?? "sent" };
}

/** Convenience sender for invoices, UPI receipts, and billing notices from `accounts@dropply.in`. */
export async function sendAccountEmail(
  opts: Omit<SendEmailOptions, "from">
): Promise<SendEmailResult> {
  const accountsEmail = process.env.ACCOUNTS_EMAIL?.trim() || DEFAULT_ACCOUNTS_EMAIL;
  return sendEmail({
    ...opts,
    from: `Dropply Accounts <${accountsEmail}>`,
    replyTo: opts.replyTo || accountsEmail,
  });
}
