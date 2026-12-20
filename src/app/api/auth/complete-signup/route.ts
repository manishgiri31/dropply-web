import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import { jwtVerify } from "jose";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { createUserSessionTokens } from "@/lib/auth/rbac";
import { setAuthCookies } from "@/lib/auth/cookies";
import { resolveRoleRedirect } from "@/lib/auth/redirect";

const completeSchema = z.object({
  verifiedToken: z.string().min(10),
  role: z.enum(["BUYER", "SUPPLIER"]),
  firmName: z.string().min(2, "Business name is required"),
  ownerName: z.string().min(2, "Contact name is required"),
  email: z.string().email("Valid email address required").transform((v) => v.trim().toLowerCase()),
  gstNumber: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/, "Enter valid 15-character GSTIN")
    .optional()
    .or(z.literal("")),
  next: z.string().optional(),
});

/**
 * 1-step Buyer/Supplier onboarding for NEW mobile numbers verified via passwordless OTP.
 * Never asks for the OTP again — validates the short-lived `verifiedToken` issued by /api/auth/otp/verify.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = completeSchema.safeParse(body);
    if (!parsed.success) {
      const firstErr = Object.values(parsed.error.flatten().fieldErrors)[0]?.[0];
      return NextResponse.json(
        { error: firstErr || "Please complete all required fields." },
        { status: 400 }
      );
    }

    const secret = process.env.JWT_SECRET || process.env.NEXTAUTH_SECRET;
    if (!secret) {
      return NextResponse.json({ error: "Server configuration error" }, { status: 500 });
    }

    let verifiedMobile = "";
    try {
      const { payload } = await jwtVerify(
        parsed.data.verifiedToken,
        new TextEncoder().encode(secret),
        { algorithms: ["HS256"] }
      );
      if (payload.type !== "otp_onboarding" || typeof payload.mobile !== "string") {
        throw new Error("Invalid token type");
      }
      verifiedMobile = payload.mobile;
    } catch {
      return NextResponse.json(
        { error: "Your verification session expired. Please verify your mobile again." },
        { status: 401 }
      );
    }

    const existing = await prisma.user.findFirst({
      where: {
        OR: [{ email: parsed.data.email }, { mobile: verifiedMobile }],
      },
    });
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email or mobile already exists. Please sign in." },
        { status: 409 }
      );
    }

    const randomPass = crypto.randomBytes(24).toString("base64url");
    const passwordHash = await bcrypt.hash(randomPass, 12);
    const gstNumber = parsed.data.gstNumber ? parsed.data.gstNumber.toUpperCase() : null;
    const stateCode = gstNumber ? gstNumber.slice(0, 2) : "06";

    const user =
      parsed.data.role === "BUYER"
        ? await prisma.user.create({
            data: {
              name: parsed.data.ownerName,
              email: parsed.data.email,
              mobile: verifiedMobile,
              mobileVerified: true,
              mobileVerifiedAt: new Date(),
              passwordHash,
              role: "BUYER",
              buyerProfile: {
                create: {
                  firmName: parsed.data.firmName,
                  ownerName: parsed.data.ownerName,
                  gstNumber,
                  gstVerificationStatus: gstNumber ? "PENDING" : "UNVERIFIED",
                  addressLine1: "To be updated",
                  city: "Yamuna Nagar",
                  state: "Haryana",
                  stateCode,
                  pincode: "135001",
                  status: "ACTIVE",
                },
              },
            },
            include: { buyerProfile: true },
          })
        : await prisma.user.create({
            data: {
              name: parsed.data.ownerName,
              email: parsed.data.email,
              mobile: verifiedMobile,
              mobileVerified: true,
              mobileVerifiedAt: new Date(),
              passwordHash,
              role: "SUPPLIER",
              supplierProfile: {
                create: {
                  supplierCode: `SUP-${crypto.randomBytes(3).toString("hex").toUpperCase()}`,
                  firmName: parsed.data.firmName,
                  ownerName: parsed.data.ownerName,
                  businessType: "WHOLESALER",
                  gstNumber: gstNumber || "PENDING",
                  panNumber: "PENDING",
                  status: "PENDING",
                },
              },
            },
            include: { supplierProfile: true },
          });

    const tokens = await createUserSessionTokens({
      userId: user.id,
      role: user.role,
      verified: true,
      userAgent: req.headers.get("user-agent"),
      ipAddress:
        req.headers.get("cf-connecting-ip") ??
        req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
        null,
    });

    const redirectTo = resolveRoleRedirect({
      role: user.role,
      next: parsed.data.next,
      buyerStatus: "ACTIVE",
      supplierOnboardingComplete: false,
    });

    const res = NextResponse.json(
      {
        ok: true,
        role: user.role,
        redirectTo,
        user: { id: user.id, email: user.email, mobile: user.mobile, role: user.role, verified: true },
      },
      { status: 201 }
    );
    return setAuthCookies(res, tokens.accessToken, tokens.refreshToken);
  } catch (err) {
    console.error("[Auth] Complete OTP signup error:", err instanceof Error ? err.message : "unknown");
    return NextResponse.json({ error: "Could not complete registration." }, { status: 500 });
  }
}
