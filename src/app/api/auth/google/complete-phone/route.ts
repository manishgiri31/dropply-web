import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import { jwtVerify } from "jose";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { normalizeOtpTarget, verifyOtpCode } from "@/lib/notify/otp";
import { createUserSessionTokens } from "@/lib/auth/rbac";
import { setAuthCookies } from "@/lib/auth/cookies";
import { enforceRateLimit } from "@/lib/auth/rate-limit";
import { resolveRoleRedirect } from "@/lib/auth/redirect";

const completePhoneSchema = z.object({
  mobile: z.string().min(10, "Enter a valid 10-digit Indian mobile number"),
  code: z.string().regex(/^\d{6}$/, "Please enter the 6-digit verification code"),
  role: z.enum(["BUYER", "SUPPLIER"]).optional(),
  firmName: z.string().trim().min(2, "Business name is required").optional(),
  gstNumber: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/, "Enter valid 15-character GSTIN")
    .optional()
    .or(z.literal("")),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = completePhoneSchema.safeParse(body);
    if (!parsed.success) {
      const firstErr = Object.values(parsed.error.flatten().fieldErrors)[0]?.[0];
      return NextResponse.json(
        { error: firstErr || "Please enter a valid mobile number and 6-digit OTP." },
        { status: 400 }
      );
    }

    const secret = process.env.JWT_SECRET || process.env.NEXTAUTH_SECRET;
    const pendingCookie = req.cookies.get("dropply_google_pending")?.value;
    if (!secret || !pendingCookie) {
      return NextResponse.json(
        { error: "Your Google sign-in session expired. Please sign in with Google again." },
        { status: 401 }
      );
    }

    let pending: {
      email: string;
      name: string;
      userId: string | null;
      role: "BUYER" | "SUPPLIER";
      next: string;
    };

    try {
      const { payload } = await jwtVerify(
        pendingCookie,
        new TextEncoder().encode(secret),
        { algorithms: ["HS256"] }
      );
      if (payload.type !== "google_onboarding" || typeof payload.email !== "string") {
        throw new Error("Invalid pending token");
      }
      pending = {
        email: payload.email,
        name: typeof payload.name === "string" ? payload.name : "Trade User",
        userId: typeof payload.userId === "string" ? payload.userId : null,
        role: payload.role === "SUPPLIER" ? "SUPPLIER" : "BUYER",
        next: typeof payload.next === "string" ? payload.next : "",
      };
    } catch {
      return NextResponse.json(
        { error: "Your Google sign-in session expired. Please try again." },
        { status: 401 }
      );
    }

    const normalizedMobile = normalizeOtpTarget(parsed.data.mobile, "MOBILE");
    const limited = await enforceRateLimit(req, "OTP_VERIFY", `GOOGLE_MOBILE:${normalizedMobile}`);
    if (limited) return limited;

    const otpResult = await verifyOtpCode({
      target: normalizedMobile,
      channel: "MOBILE",
      purpose: "REGISTER",
      code: parsed.data.code,
    });

    if (!otpResult.ok) {
      return NextResponse.json(
        { error: otpResult.error || "Invalid or expired OTP code." },
        { status: 400 }
      );
    }

    const mobileOwner = await prisma.user.findFirst({
      where: {
        OR: [
          { mobile: normalizedMobile },
          { mobile: `+91${normalizedMobile}` },
          { mobile: `91${normalizedMobile}` },
        ],
      },
      select: { id: true },
    });

    if (mobileOwner && mobileOwner.id !== pending.userId) {
      return NextResponse.json(
        { error: "This mobile number is already registered with another account." },
        { status: 409 }
      );
    }

    let userRecord;
    if (pending.userId) {
      userRecord = await prisma.user.update({
        where: { id: pending.userId },
        data: {
          mobile: normalizedMobile,
          mobileVerified: true,
          mobileVerifiedAt: new Date(),
          emailVerified: new Date(),
          lastLogin: new Date(),
        },
        include: {
          buyerProfile: { select: { id: true, status: true } },
          supplierProfile: {
            select: {
              id: true,
              status: true,
              warehouses: { select: { id: true }, take: 1 },
            },
          },
        },
      });
    } else {
      const chosenRole = parsed.data.role ?? pending.role;
      const firmName = parsed.data.firmName?.trim() || `${pending.name} Enterprises`;
      const gstNumber = parsed.data.gstNumber ? parsed.data.gstNumber.toUpperCase() : null;
      const stateCode = gstNumber ? gstNumber.slice(0, 2) : "06";
      const randomPass = crypto.randomBytes(24).toString("base64url");
      const passwordHash = await bcrypt.hash(randomPass, 12);

      userRecord =
        chosenRole === "BUYER"
          ? await prisma.user.create({
              data: {
                name: pending.name,
                email: pending.email,
                mobile: normalizedMobile,
                mobileVerified: true,
                mobileVerifiedAt: new Date(),
                emailVerified: new Date(),
                passwordHash,
                role: "BUYER",
                buyerProfile: {
                  create: {
                    firmName,
                    ownerName: pending.name,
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
              include: {
                buyerProfile: { select: { id: true, status: true } },
                supplierProfile: {
                  select: {
                    id: true,
                    status: true,
                    warehouses: { select: { id: true }, take: 1 },
                  },
                },
              },
            })
          : await prisma.user.create({
              data: {
                name: pending.name,
                email: pending.email,
                mobile: normalizedMobile,
                mobileVerified: true,
                mobileVerifiedAt: new Date(),
                emailVerified: new Date(),
                passwordHash,
                role: "SUPPLIER",
                supplierProfile: {
                  create: {
                    supplierCode: `SUP-${crypto.randomBytes(3).toString("hex").toUpperCase()}`,
                    firmName,
                    ownerName: pending.name,
                    businessType: "WHOLESALER",
                    gstNumber: gstNumber || "PENDING",
                    panNumber: "PENDING",
                    status: "PENDING",
                  },
                },
              },
              include: {
                buyerProfile: { select: { id: true, status: true } },
                supplierProfile: {
                  select: {
                    id: true,
                    status: true,
                    warehouses: { select: { id: true }, take: 1 },
                  },
                },
              },
            });
    }

    const tokens = await createUserSessionTokens({
      userId: userRecord.id,
      role: userRecord.role,
      verified: true,
      userAgent: req.headers.get("user-agent"),
      ipAddress:
        req.headers.get("cf-connecting-ip") ??
        req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
        null,
    });

    const redirectTo = resolveRoleRedirect({
      role: userRecord.role,
      next: pending.next || null,
      buyerStatus: userRecord.buyerProfile?.status,
      supplierStatus: userRecord.supplierProfile?.status,
      supplierOnboardingComplete:
        userRecord.role === "SUPPLIER"
          ? Boolean(userRecord.supplierProfile?.warehouses?.length)
          : true,
    });

    const res = NextResponse.json({ ok: true, redirectTo });
    res.cookies.delete("dropply_google_pending");
    return setAuthCookies(res, tokens.accessToken, tokens.refreshToken);
  } catch (err) {
    console.error("Google complete phone error:", err);
    return NextResponse.json(
      { error: "Could not complete phone verification." },
      { status: 500 }
    );
  }
}
