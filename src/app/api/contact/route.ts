import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { checkIPRateLimit, getClientIP } from "@/lib/auth/rate-limit";
import { baseEmailTemplate, escapeHtml, sendEmail } from "@/lib/email";

const contactSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  phone: z.string().optional(),
  subject: z.string().optional(),
  message: z.string().min(5).max(3000),
});

export async function POST(req: NextRequest) {
  const ip = getClientIP(req);
  if (!(await checkIPRateLimit(ip, 5, 60))) {
    return NextResponse.json(
      { error: "Too many requests. Please try again later." },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const parsed = contactSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Name, valid email, and message are required" },
        { status: 400 }
      );
    }

    const { name, email, phone, subject, message } = parsed.data;
    const to =
      process.env.CONTACT_EMAIL?.trim() ||
      process.env.NEXT_PUBLIC_COMPANY_EMAIL?.trim() ||
      process.env.EMAIL_FROM?.trim() ||
      "trade@dropply.in";

    const subjectLine = `Dropply Enquiry — ${subject || "General"}`;
    const html = baseEmailTemplate(
      subjectLine,
      `<h2 style="margin:0 0 12px;font-size:18px;">New Website Enquiry</h2>
       <p style="margin:4px 0;font-size:13px;"><strong>Name:</strong> ${escapeHtml(name)}</p>
       <p style="margin:4px 0;font-size:13px;"><strong>Email:</strong> ${escapeHtml(email)}</p>
       ${phone ? `<p style="margin:4px 0;font-size:13px;"><strong>Phone:</strong> ${escapeHtml(phone)}</p>` : ""}
       <hr style="border:none;border-top:1px solid #E8E8ED;margin:16px 0;" />
       <p style="font-size:13px;white-space:pre-wrap;">${escapeHtml(message)}</p>`
    );

    await sendEmail({ to, subject: subjectLine, html });
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[Contact] Error:", err);
    return NextResponse.json(
      { error: "Failed to send enquiry" },
      { status: 500 }
    );
  }
}
