import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { encryptSecret } from "@/lib/encryption";
import { createUserSessionTokens } from "@/lib/auth/rbac";
import { setAuthCookies } from "@/lib/auth/cookies";
import { issueOtp } from "@/lib/notify/otp";
import { normalizeIndianMobile10 } from "@/lib/auth/redirect";

const supplierRegisterSchema = z.object({
  email: z.string().email("Enter a valid email address").transform((v) => v.trim().toLowerCase()),
  mobile: z.string().transform((v) => normalizeIndianMobile10(v)).refine((v) => /^[6-9]\d{9}$/.test(v), "Enter a valid 10-digit Indian mobile number"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .regex(/\d/, "Password must include at least 1 number"),
  firmName: z.string().min(2, "Business / Contact name is required"),
  ownerName: z.string().min(2).optional(),
  businessType: z.enum(["MANUFACTURER", "WHOLESALER", "DISTRIBUTOR"]).default("WHOLESALER"),
  gstNumber: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/, "Enter a valid 15-character GSTIN")
    .optional()
    .or(z.literal("")),
  panNumber: z.string().max(10).optional(),
  bankAccountNumber: z.string().min(8).max(20).optional(),
  bankIfsc: z.string().max(11).optional(),
  bankHolderName: z.string().min(2).optional(),
  kycDocKey: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = supplierRegisterSchema.safeParse(body);
    if (!parsed.success) {
      const firstErr = Object.values(parsed.error.flatten().fieldErrors)[0]?.[0];
      return NextResponse.json(
        { error: firstErr || "Please check your registration details.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const existing = await prisma.user.findFirst({
      where: {
        OR: [{ email: data.email }, { mobile: data.mobile }, { mobile: `+91${data.mobile}` }],
      },
      select: { email: true, mobile: true },
    });
    if (existing) {
      const field = existing.email === data.email ? "email" : "mobile";
      return NextResponse.json(
        {
          error: `This ${field} is already registered. Already registered? Sign in.`,
          code: "DUPLICATE_ACCOUNT",
          field,
        },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(data.password, 12);
    const ownerName = data.ownerName?.trim() || data.firmName.trim();
    const gstNumber = data.gstNumber ? data.gstNumber.trim().toUpperCase() : "PENDING";
    const supplierCode = `SUP-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;

    const bankAccountEnc = data.bankAccountNumber
      ? encryptSecret(data.bankAccountNumber.trim())
      : null;
    const bankAccountLast4 = data.bankAccountNumber
      ? data.bankAccountNumber.trim().slice(-4)
      : null;

    const user = await prisma.user.create({
      data: {
        name: ownerName,
        email: data.email,
        mobile: data.mobile,
        passwordHash,
        role: "SUPPLIER",
        supplierProfile: {
          create: {
            supplierCode,
            firmName: data.firmName.trim(),
            ownerName,
            businessType: data.businessType,
            gstNumber,
            panNumber: data.panNumber?.trim().toUpperCase() || "PENDING",
            bankAccountEnc,
            bankAccountLast4,
            bankIfsc: data.bankIfsc?.trim().toUpperCase() || null,
            bankHolderName: data.bankHolderName?.trim() || null,
            kycDocKey: data.kycDocKey ?? null,
            status: "PENDING",
          },
        },
      },
      include: { supplierProfile: true },
    });

    await Promise.all([
      issueOtp({ target: user.mobile, channel: "MOBILE", purpose: "REGISTER" }),
      issueOtp({ target: user.email, channel: "EMAIL", purpose: "REGISTER" }),
    ]);

    const tokens = await createUserSessionTokens({
      userId: user.id,
      role: user.role,
      verified: false,
      userAgent: req.headers.get("user-agent"),
      ipAddress: req.headers.get("cf-connecting-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
    });

    const response = NextResponse.json(
      {
        ok: true,
        message: "Supplier account created. Please verify your mobile number.",
        user: {
          id: user.id,
          email: user.email,
          mobile: user.mobile,
          role: user.role,
          supplierId: user.supplierProfile?.id,
          supplierCode,
          verified: false,
        },
      },
      { status: 201 }
    );

    return setAuthCookies(response, tokens.accessToken, tokens.refreshToken);
  } catch (err) {
    console.error("[Auth] Supplier register error:", err instanceof Error ? err.message : "unknown");
    return NextResponse.json({ error: "Supplier registration failed. Please try again." }, { status: 500 });
  }
}
