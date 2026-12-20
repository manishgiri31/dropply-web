export function baseTemplate(title: string, content: string): string {
  const company = process.env.NEXT_PUBLIC_COMPANY_NAME || "Dropply Enterprises";
  const address =
    process.env.NEXT_PUBLIC_COMPANY_ADDRESS ||
    "Industrial Area, Jagadhri Road, Yamunanagar, Haryana 135001";
  const gst = process.env.NEXT_PUBLIC_COMPANY_GST || "06ELJPG1958P1Z5";
  const email = process.env.NEXT_PUBLIC_COMPANY_EMAIL || "support@dropply.in";
  const phone = process.env.NEXT_PUBLIC_COMPANY_PHONE || "+91 98120 00000";

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { background: #0a0a0a; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #e5e5e5; }
    .wrapper { max-width: 600px; margin: 40px auto; padding: 0 16px; }
    .card { background: #111111; border: 1px solid #1f1f1f; border-radius: 2px; overflow: hidden; }
    .header { background: #0f0f0f; border-bottom: 1px solid #1f1f1f; padding: 28px; text-align: center; }
    .logo-text { font-size: 22px; font-weight: 900; color: #ffffff; letter-spacing: 2px; }
    .logo-text span { color: #DC2626; }
    .tagline { font-size: 10px; color: #6b7280; letter-spacing: 3px; margin-top: 6px; text-transform: uppercase; }
    .body { padding: 36px 28px; }
    .title { font-size: 20px; font-weight: 800; color: #ffffff; margin-bottom: 12px; }
    .text { font-size: 14px; color: #9ca3af; line-height: 1.7; margin-bottom: 16px; }
    .otp-box { background: #1a1a1a; border: 1px solid #DC2626; border-radius: 4px; padding: 20px; text-align: center; margin: 20px 0; }
    .otp { font-size: 36px; font-weight: 900; letter-spacing: 10px; color: #ffffff; font-family: monospace; }
    .otp-label { font-size: 11px; color: #6b7280; letter-spacing: 2px; text-transform: uppercase; margin-top: 8px; }
    .btn { display: inline-block; background: #DC2626; color: #ffffff; text-decoration: none; padding: 12px 28px; border-radius: 2px; font-weight: 700; font-size: 13px; letter-spacing: 1px; text-transform: uppercase; margin: 14px 0; }
    .divider { border: none; border-top: 1px solid #1f1f1f; margin: 20px 0; }
    .small { font-size: 12px; color: #6b7280; line-height: 1.6; }
    .footer { background: #0a0a0a; border-top: 1px solid #1f1f1f; padding: 20px 28px; text-align: center; }
    .footer-text { font-size: 11px; color: #6b7280; line-height: 1.6; }
  </style>
</head>
<body>
  <div class="wrapper">
    <div class="card">
      <div class="header">
        <div class="logo-text">DROPPLY<span>.IN</span></div>
        <div class="tagline">B2B Building Materials &amp; Dropshipping</div>
      </div>
      <div class="body">${content}</div>
      <div class="footer">
        <div class="footer-text">
          ${company}<br/>
          ${address}<br/>
          GSTIN: ${gst} &nbsp;|&nbsp; ${email} &nbsp;|&nbsp; ${phone}<br/><br/>
          Automated notification from Dropply Trade Portal.
        </div>
      </div>
    </div>
  </div>
</body>
</html>`;
}
