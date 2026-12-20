import { NextRequest, NextResponse } from "next/server";
import { checkServiceability } from "@/lib/shiprocket";
import { enforceRateLimit } from "@/lib/auth/rate-limit";

export async function GET(req: NextRequest) {
  const limited = await enforceRateLimit(req, "PUBLIC_API");
  if (limited) return limited;

  const pincode = req.nextUrl.searchParams.get("pincode");
  if (!pincode) {
    return NextResponse.json({ error: "pincode is required" }, { status: 400 });
  }

  const result = await checkServiceability(pincode);
  return NextResponse.json(result);
}
