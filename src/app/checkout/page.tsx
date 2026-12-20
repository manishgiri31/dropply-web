"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Copy,
  Upload,
  Truck,
  ArrowLeft,
  ArrowRight,
  Package,
  ShieldCheck,
} from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/field";
import { toast } from "@/components/ui/toast";
import { useCartDrawer } from "@/components/cart/cart-context";
import { formatCurrency } from "@/lib/utils";

type Step = 1 | 2 | 3 | 4;

interface QrData {
  upiVpa: string;
  payeeName: string;
  upiUri: string;
  qrDataUrl: string;
}

export default function CheckoutPage() {
  const { user, cart, refreshCart } = useCartDrawer();
  const [step, setStep] = useState<Step>(1);

  // Delivery address state
  const [shippingName, setShippingName] = useState("");
  const [shippingPhone, setShippingPhone] = useState("");
  const [shippingAddress, setShippingAddress] = useState("");
  const [shippingCity, setShippingCity] = useState("");
  const [shippingState, setShippingState] = useState("Haryana");
  const [shippingPincode, setShippingPincode] = useState("");
  const [placeOfSupply, setPlaceOfSupply] = useState("06");
  const [pinNote, setPinNote] = useState<string | null>(null);
  const [checkingPin, setCheckingPin] = useState(false);

  // Order + Manual UPI state
  const [creatingOrder, setCreatingOrder] = useState(false);
  const [createdOrder, setCreatedOrder] = useState<{
    id: string;
    orderNumber: string;
    grandTotal: number;
    amountDue: number;
  } | null>(null);
  const [qr, setQr] = useState<QrData | null>(null);
  const [utrNumber, setUtrNumber] = useState("");
  const [screenshotFile, setScreenshotFile] = useState<File | null>(null);
  const [submittingUtr, setSubmittingUtr] = useState(false);

  // Pre-fill buyer profile if signed in
  useEffect(() => {
    if (!user || user.role !== "BUYER") return;
    fetch("/api/buyer/account")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        const b = d?.buyer;
        if (b) {
          setShippingName(b.ownerName || b.firmName || "");
          setShippingPhone((b.user?.mobile || "").replace(/\D/g, "").slice(-10));
          setShippingAddress(
            [b.addressLine1, b.addressLine2].filter(Boolean).join(", ")
          );
          setShippingCity(b.city || "");
          setShippingState(b.state || "Haryana");
          setShippingPincode(b.pincode || "");
          setPlaceOfSupply(b.stateCode || "06");
        }
      })
      .catch(() => {});
  }, [user]);

  async function verifyPincode() {
    const pin = shippingPincode.replace(/\D/g, "");
    if (!/^\d{6}$/.test(pin)) {
      toast.error("Invalid pincode", "Enter a valid 6-digit Indian pincode.");
      return;
    }
    setCheckingPin(true);
    try {
      const res = await fetch(`/api/shipping/serviceability?pincode=${pin}`);
      const data = await res.json();
      if (data.serviceable) {
        setPinNote(
          `Serviceable via Shiprocket${data.courierName ? ` (${data.courierName})` : ""}${
            data.estimatedDays ? ` · Est. ${data.estimatedDays} days` : ""
          }`
        );
      } else {
        setPinNote(data.error || "Pincode is currently not serviceable.");
      }
    } catch {
      setPinNote("Could not verify pincode right now.");
    } finally {
      setCheckingPin(false);
    }
  }

  async function handleCreateManualUpiOrder() {
    if (
      !shippingName.trim() ||
      !/^[6-9]\d{9}$/.test(shippingPhone.replace(/\D/g, "").slice(-10)) ||
      shippingAddress.trim().length < 5 ||
      !shippingCity.trim() ||
      !/^\d{6}$/.test(shippingPincode)
    ) {
      toast.error("Incomplete address", "Please fill valid delivery contact, phone, address, city, and 6-digit pincode.");
      setStep(1);
      return;
    }

    setCreatingOrder(true);
    try {
      const idempotencyKey = `drp-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": idempotencyKey,
        },
        body: JSON.stringify({
          paymentMode: "UPI_MANUAL",
          shippingName: shippingName.trim(),
          shippingPhone: shippingPhone.replace(/\D/g, "").slice(-10),
          shippingAddress: shippingAddress.trim(),
          shippingCity: shippingCity.trim(),
          shippingState: shippingState.trim(),
          placeOfSupply: placeOfSupply.trim().slice(0, 2) || "06",
          shippingPincode: shippingPincode.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error("Could not create order", data.error || "Please review your cart.");
        return;
      }

      const ord = data.order;
      setCreatedOrder({
        id: ord.id,
        orderNumber: ord.orderNumber,
        grandTotal: Number(ord.grandTotal),
        amountDue: Number(ord.amountDue),
      });

      const qrRes = await fetch(
        `/api/payments/upi/qr?amount=${encodeURIComponent(String(ord.amountDue))}&orderNumber=${encodeURIComponent(ord.orderNumber)}`
      );
      if (qrRes.ok) {
        setQr(await qrRes.json());
      } else {
        toast.warning("QR unavailable", "UPI ID is not configured on the server yet.");
      }

      setStep(3);
    } catch {
      toast.error("Network error", "Failed to create order.");
    } finally {
      setCreatingOrder(false);
    }
  }

  async function uploadScreenshotToR2(file: File): Promise<string | undefined> {
    const presignRes = await fetch("/api/uploads/presign", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        purpose: "UPI_PROOF",
        filename: file.name,
        contentType: file.type || "image/png",
      }),
    });
    if (!presignRes.ok) {
      throw new Error("Could not prepare payment screenshot upload");
    }
    const { uploadUrl, key } = await presignRes.json();
    const putRes = await fetch(uploadUrl, {
      method: "PUT",
      headers: { "Content-Type": file.type || "image/png" },
      body: file,
    });
    if (!putRes.ok) {
      throw new Error("Failed to upload screenshot to Cloudflare R2");
    }
    return key as string;
  }

  async function handleSubmitUtr(e: React.FormEvent) {
    e.preventDefault();
    if (!createdOrder) return;
    if (utrNumber.trim().length < 8) {
      toast.error("Invalid UTR", "Please enter the 8–40 character UTR / Transaction ID from your UPI app.");
      return;
    }

    setSubmittingUtr(true);
    try {
      let screenshotKey: string | undefined;
      if (screenshotFile) {
        screenshotKey = await uploadScreenshotToR2(screenshotFile);
      }

      const res = await fetch("/api/payments/upi-submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: createdOrder.id,
          utrNumber: utrNumber.trim(),
          screenshotKey,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error("Submission failed", data.error || "Please verify your UTR and try again.");
        return;
      }

      await refreshCart();
      setStep(4);
      toast.success("Payment submitted", "Order status set to PENDING_VERIFICATION.");
    } catch (err) {
      toast.error("Upload/Submit error", err instanceof Error ? err.message : "Try again.");
    } finally {
      setSubmittingUtr(false);
    }
  }

  function copyVpa() {
    if (!qr?.upiVpa) return;
    navigator.clipboard.writeText(qr.upiVpa).catch(() => {});
    toast.success("UPI ID copied", qr.upiVpa);
  }

  const paymentModeLabel = process.env.NEXT_PUBLIC_PAYMENT_MODE || "MANUAL_UPI";

  return (
    <div className="flex min-h-screen flex-col bg-[var(--surface-alt)] text-[var(--ink)]">
      <Navbar />

      <main id="main" className="mx-auto w-full max-w-narrow flex-1 px-4 py-10 md:px-6">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-mono text-12 font-semibold uppercase tracking-eyebrow text-[var(--accent)]">
              Checkout · {paymentModeLabel}
            </p>
            <h1 className="mt-1 text-[clamp(28px,4vw,40px)] font-semibold leading-[1.1] tracking-tight">
              Manual UPI Checkout
            </h1>
          </div>
          <Badge variant="neutral" shape="pill">
            Step {step} of 3
          </Badge>
        </div>

        {/* Auth / Empty Guard */}
        {!user ? (
          <Card pad="lg" className="bg-white text-center">
            <h2 className="text-21 font-semibold">Sign in to complete checkout</h2>
            <p className="mt-2 text-14 text-[var(--muted)]">
              Checkout requires an active Dropply B2B buyer account for GST billing.
            </p>
            <div className="mt-6 flex justify-center gap-3">
              <Button asChild variant="primary">
                <Link href="/login?next=/checkout">Sign in</Link>
              </Button>
              <Button asChild variant="secondary">
                <Link href="/register/buyer">Register Buyer</Link>
              </Button>
            </div>
          </Card>
        ) : step < 3 && cart.items.length === 0 ? (
          <Card pad="lg" className="bg-white text-center">
            <Package size={36} strokeWidth={1.3} className="mx-auto text-[var(--ink-muted)]" />
            <h2 className="mt-4 text-21 font-semibold">Your cart is empty</h2>
            <p className="mt-2 text-14 text-[var(--muted)]">
              Add hardware, plywood fittings, or sanitaryware box packs before checking out.
            </p>
            <Button asChild variant="primary" className="mt-6">
              <Link href="/products">Explore Catalog</Link>
            </Button>
          </Card>
        ) : (
          <div className="space-y-6">
            {/* Step Progress */}
            {step < 4 && (
              <div className="grid grid-cols-3 gap-3 text-12 font-semibold">
                {[
                  { n: 1, label: "1. Delivery Address" },
                  { n: 2, label: "2. Review & GST" },
                  { n: 3, label: "3. Manual UPI Pay" },
                ].map((s) => (
                  <div
                    key={s.n}
                    className={`rounded-pill border px-4 py-2 text-center ${
                      step === s.n
                        ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                        : step > s.n
                          ? "border-[var(--sig-ok-bd)] bg-[var(--sig-ok-bg)] text-[var(--sig-ok-fg)]"
                          : "border-[var(--border)] bg-white text-[var(--muted)]"
                    }`}
                  >
                    {s.label}
                  </div>
                ))}
              </div>
            )}

            {/* Step 1: Delivery Address */}
            {step === 1 && (
              <Card pad="lg" className="bg-white">
                <h2 className="text-21 font-semibold text-[var(--ink)]">
                  Delivery &amp; Billing Address
                </h2>
                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                  <div>
                    <Label required>Contact / Receiver Name</Label>
                    <Input
                      value={shippingName}
                      onChange={(e) => setShippingName(e.target.value)}
                      placeholder="Full name or firm contact"
                    />
                  </div>
                  <div>
                    <Label required>10-digit Mobile Number</Label>
                    <Input
                      value={shippingPhone}
                      onChange={(e) =>
                        setShippingPhone(e.target.value.replace(/\D/g, "").slice(0, 10))
                      }
                      placeholder="9876543210"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <Label required>Street / Godown Address</Label>
                    <Input
                      value={shippingAddress}
                      onChange={(e) => setShippingAddress(e.target.value)}
                      placeholder="Shop / plot number, road, landmark"
                    />
                  </div>
                  <div>
                    <Label required>City</Label>
                    <Input
                      value={shippingCity}
                      onChange={(e) => setShippingCity(e.target.value)}
                      placeholder="Yamuna Nagar"
                    />
                  </div>
                  <div>
                    <Label required>State</Label>
                    <Input
                      value={shippingState}
                      onChange={(e) => setShippingState(e.target.value)}
                      placeholder="Haryana"
                    />
                  </div>
                  <div>
                    <Label required>Delivery Pincode</Label>
                    <div className="flex gap-2">
                      <Input
                        value={shippingPincode}
                        onChange={(e) =>
                          setShippingPincode(e.target.value.replace(/\D/g, "").slice(0, 6))
                        }
                        placeholder="135001"
                        maxLength={6}
                      />
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        loading={checkingPin}
                        onClick={verifyPincode}
                      >
                        Check
                      </Button>
                    </div>
                    {pinNote && (
                      <p className="mt-1.5 flex items-center gap-1.5 text-12 text-[var(--muted)]">
                        <Truck size={13} /> {pinNote}
                      </p>
                    )}
                  </div>
                  <div>
                    <Label required>GST State Code</Label>
                    <Input
                      value={placeOfSupply}
                      onChange={(e) =>
                        setPlaceOfSupply(e.target.value.replace(/\D/g, "").slice(0, 2))
                      }
                      placeholder="06"
                      maxLength={2}
                    />
                  </div>
                </div>

                <div className="mt-8 flex justify-end">
                  <Button
                    variant="primary"
                    size="lg"
                    iconRight={<ArrowRight size={16} />}
                    onClick={() => setStep(2)}
                  >
                    Continue to Review
                  </Button>
                </div>
              </Card>
            )}

            {/* Step 2: Review Order & Totals */}
            {step === 2 && (
              <Card pad="lg" className="bg-white">
                <h2 className="text-21 font-semibold text-[var(--ink)]">
                  Review Wholesale Order
                </h2>
                <ul className="mt-5 divide-y divide-[var(--border-soft)] border-y border-[var(--border-soft)]">
                  {cart.items.map((item) => (
                    <li key={item.cartItemId} className="flex items-center justify-between gap-4 py-4">
                      <div>
                        <p className="text-14 font-semibold text-[var(--ink)]">
                          {item.productName}
                        </p>
                        <p className="mt-0.5 text-12 text-[var(--muted)]">
                          {item.packLabel} · {item.packsQty} box(es) · MOQ {item.moqPacks} ·{" "}
                          {item.tierLabel}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-14 font-semibold tnum text-[var(--ink)]">
                          {formatCurrency(item.lineTotal)}
                        </p>
                        <p className="text-12 tnum text-[var(--muted)]">
                          {formatCurrency(item.buyerUnitPrice)}/box + GST
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>

                <dl className="mt-5 space-y-2 text-14">
                  <div className="flex justify-between text-[var(--muted)]">
                    <dt>Subtotal (ex. GST)</dt>
                    <dd className="tnum font-semibold text-[var(--ink)]">
                      {formatCurrency(cart.subtotal)}
                    </dd>
                  </div>
                  <div className="flex justify-between text-[var(--muted)]">
                    <dt>GST</dt>
                    <dd className="tnum text-[var(--ink)]">{formatCurrency(cart.gstAmount)}</dd>
                  </div>
                  <div className="flex justify-between text-[var(--muted)]">
                    <dt>Shiprocket Freight (est.)</dt>
                    <dd className="tnum text-[var(--ink)]">{formatCurrency(cart.shippingCost)}</dd>
                  </div>
                  <div className="flex justify-between border-t border-[var(--border)] pt-3 text-17 font-semibold text-[var(--ink)]">
                    <dt>Exact Payable Amount</dt>
                    <dd className="tnum">{formatCurrency(cart.grandTotal)}</dd>
                  </div>
                </dl>

                <div className="mt-8 flex flex-wrap justify-between gap-3">
                  <Button
                    variant="ghost"
                    icon={<ArrowLeft size={16} />}
                    onClick={() => setStep(1)}
                  >
                    Back
                  </Button>
                  <Button
                    variant="primary"
                    size="lg"
                    loading={creatingOrder}
                    onClick={handleCreateManualUpiOrder}
                    iconRight={<ArrowRight size={16} />}
                  >
                    Place Order &amp; Show UPI QR
                  </Button>
                </div>
              </Card>
            )}

            {/* Step 3: Dynamic Manual UPI QR & UTR Upload */}
            {step === 3 && createdOrder && (
              <Card pad="lg" className="bg-white">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border-soft)] pb-5">
                  <div>
                    <Badge tone="warn">PENDING_VERIFICATION</Badge>
                    <h2 className="mt-2 text-21 font-semibold text-[var(--ink)]">
                      Pay via UPI &amp; Submit UTR
                    </h2>
                    <p className="mt-1 text-14 text-[var(--muted)]">
                      Order <strong className="font-mono text-[var(--ink)]">{createdOrder.orderNumber}</strong>
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-12 text-[var(--muted)]">Exact Payable Amount</p>
                    <p className="text-28 font-semibold tnum text-[var(--ink)]">
                      {formatCurrency(createdOrder.amountDue)}
                    </p>
                  </div>
                </div>

                <div className="mt-6 grid gap-8 md:grid-cols-2">
                  {/* Dynamic QR Panel */}
                  <div className="flex flex-col items-center rounded-[18px] border border-[var(--border)] bg-[var(--surface-alt)] p-6 text-center">
                    {qr?.qrDataUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={qr.qrDataUrl}
                        alt="Dropply UPI Payment QR"
                        className="h-56 w-56 rounded-sm border border-[var(--border)] bg-white p-2"
                      />
                    ) : (
                      <div className="flex h-56 w-56 items-center justify-center rounded-sm border border-[var(--border)] bg-white p-4 text-12 text-[var(--muted)]">
                        Configure NEXT_PUBLIC_UPI_ID in .env to display live QR
                      </div>
                    )}

                    <p className="mt-4 text-14 font-semibold text-[var(--ink)]">
                      {qr?.payeeName || "Dropply Enterprises"}
                    </p>
                    {qr?.upiVpa && (
                      <button
                        type="button"
                        onClick={copyVpa}
                        className="mt-2 inline-flex items-center gap-2 rounded-pill border border-[var(--border)] bg-white px-4 py-1.5 font-mono text-12 font-semibold text-[var(--ink)] hover:border-[var(--accent)]"
                      >
                        {qr.upiVpa}
                        <Copy size={13} className="text-[var(--accent)]" />
                      </button>
                    )}
                    <p className="mt-3 text-12 text-[var(--muted)]">
                      Scan using GPay, PhonePe, Paytm, or any BHIM UPI app and pay the exact amount.
                    </p>
                  </div>

                  {/* UTR Form */}
                  <form onSubmit={handleSubmitUtr} className="flex flex-col justify-between space-y-5">
                    <div className="space-y-4">
                      <div>
                        <Label required>UTR / Transaction Reference ID</Label>
                        <Input
                          value={utrNumber}
                          onChange={(e) => setUtrNumber(e.target.value)}
                          placeholder="12-digit UPI UTR number"
                          required
                        />
                        <p className="mt-1 text-12 text-[var(--muted)]">
                          Found in your UPI app transaction receipt.
                        </p>
                      </div>

                      <div>
                        <Label>Payment Screenshot (Optional · uploaded to R2)</Label>
                        <label className="flex cursor-pointer items-center justify-center gap-2 rounded-md border border-dashed border-[var(--border-strong)] bg-[var(--surface-alt)] px-4 py-5 text-14 text-[var(--ink-muted-80)] transition-colors hover:border-[var(--accent)]">
                          <Upload size={16} />
                          <span className="truncate">
                            {screenshotFile
                              ? screenshotFile.name
                              : "Choose PNG/JPG payment receipt"}
                          </span>
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            className="sr-only"
                            onChange={(e) =>
                              setScreenshotFile(e.target.files?.[0] ?? null)
                            }
                          />
                        </label>
                      </div>
                    </div>

                    <div>
                      <Button
                        type="submit"
                        variant="primary"
                        size="lg"
                        block
                        loading={submittingUtr}
                      >
                        Submit Payment &amp; Confirm Order
                      </Button>
                      <p className="mt-2.5 flex items-center justify-center gap-1.5 text-12 text-[var(--muted)]">
                        <ShieldCheck size={14} className="text-[var(--accent)]" />
                        Confirmation email sent immediately via Resend.
                      </p>
                    </div>
                  </form>
                </div>
              </Card>
            )}

            {/* Step 4: Order Received Confirmation */}
            {step === 4 && createdOrder && (
              <Card pad="lg" className="bg-white text-center">
                <div className="mx-auto grid h-14 w-14 place-items-center rounded-full border border-[var(--sig-ok-bd)] bg-[var(--sig-ok-bg)] text-[var(--sig-ok-fg)]">
                  <CheckCircle2 size={28} />
                </div>
                <Badge tone="warn" className="mt-4">
                  PENDING_VERIFICATION
                </Badge>
                <h2 className="mt-3 text-28 font-semibold tracking-tight text-[var(--ink)]">
                  Order submitted successfully
                </h2>
                <p className="mx-auto mt-2 max-w-[44ch] text-14 text-[var(--muted)]">
                  Order <strong className="font-mono text-[var(--ink)]">{createdOrder.orderNumber}</strong> for{" "}
                  <strong className="tnum text-[var(--ink)]">{formatCurrency(createdOrder.amountDue)}</strong> is awaiting
                  UTR verification. We have emailed your confirmation receipt.
                </p>
                <div className="mt-8 flex flex-wrap justify-center gap-3">
                  <Button asChild variant="primary">
                    <Link href="/buyer/orders">View My Orders</Link>
                  </Button>
                  <Button asChild variant="secondary">
                    <Link href="/products">Continue Shopping</Link>
                  </Button>
                </div>
              </Card>
            )}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
