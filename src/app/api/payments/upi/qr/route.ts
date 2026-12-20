import { NextRequest, NextResponse } from "next/server";
import QRCode from "qrcode";

export async function GET(req: NextRequest) {
  const upiVpa = (
    process.env.NEXT_PUBLIC_UPI_ID ||
    process.env.DROPP_UPI_ID ||
    process.env.COMPANY_UPI_ID ||
    ""
  ).trim();

  if (!upiVpa) {
    return NextResponse.json(
      { error: "UPI ID is not configured" },
      { status: 500 }
    );
  }

  const rawPayeeName = (
    process.env.NEXT_PUBLIC_UPI_PAYEE_NAME ||
    process.env.NEXT_PUBLIC_COMPANY_NAME ||
    "Dropply Enterprises"
  ).trim();
  const payeeName = encodeURIComponent(rawPayeeName);
  const amount = Number(req.nextUrl.searchParams.get("amount") || "0");
  const orderNumber = req.nextUrl.searchParams.get("orderNumber") || "DRP-ORDER";

  const amountParam =
    Number.isFinite(amount) && amount > 0 ? `&am=${amount.toFixed(2)}` : "";
  const upiUri = `upi://pay?pa=${encodeURIComponent(upiVpa)}&pn=${payeeName}&tn=${encodeURIComponent(
    `Dropply ${orderNumber}`
  )}&cu=INR${amountParam}`;

  const dataUrl = await QRCode.toDataURL(upiUri, { width: 280, margin: 2 });
  return NextResponse.json({
    upiVpa,
    payeeName: rawPayeeName,
    upiUri,
    qrDataUrl: dataUrl,
  });
}
