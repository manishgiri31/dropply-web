"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck, Truck, Gift, CreditCard } from "lucide-react";
import { BuyerShell } from "@/components/buyer/buyer-shell";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { formatCurrency } from "@/lib/utils";
import { splitGstByPlaceOfSupply } from "@/lib/tax/gst-split";

interface SchemeOption {
  id: string;
  name: string;
  code: string;
  benefitPercent: number;
  minOrderValue: number;
  eligible: boolean;
  benefitPool: number;
}

export default function BuyerCheckoutPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [placing, setPlacing] = useState(false);
  const [paymentMode, setPaymentMode] = useState<"FULL_100" | "ADVANCE_20" | "UPI_MANUAL">("FULL_100");
  const [subtotal, setSubtotal] = useState(0);
  const [gstTotal, setGstTotal] = useState(0);
  const [shippingCost, setShippingCost] = useState(0);
  const [dues, setDues] = useState(0);
  const [schemes, setSchemes] = useState<SchemeOption[]>([]);
  const [selectedSchemeId, setSelectedSchemeId] = useState<string | null>(null);
  const [pinCheckMsg, setPinCheckMsg] = useState("");

  const [addr, setAddr] = useState({
    shippingName: "",
    shippingPhone: "",
    shippingAddress: "",
    shippingCity: "",
    shippingState: "Haryana",
    placeOfSupply: "06",
    shippingPincode: "",
  });

  async function loadCheckoutData() {
    setLoading(true);
    try {
      const [cartRes, acctRes, schRes] = await Promise.all([
        fetch("/api/cart").then((r) => (r.ok ? r.json() : null)),
        fetch("/api/buyer/account").then((r) => (r.ok ? r.json() : null)),
        fetch("/api/schemes/eligible").then((r) => (r.ok ? r.json() : null)),
      ]);

      const items = cartRes?.items || [];
      setSubtotal(items.reduce((s: number, i: { lineSubtotal: number }) => s + i.lineSubtotal, 0));
      setGstTotal(items.reduce((s: number, i: { lineGstAmount: number }) => s + i.lineGstAmount, 0));

      if (acctRes?.buyer) {
        const b = acctRes.buyer;
        setDues(b.outstandingDues || 0);
        const nextPin = b.pincode || "";
        setAddr({
          shippingName: b.firmName || b.ownerName || "",
          shippingPhone: b.user?.mobile || "",
          shippingAddress: [b.addressLine1, b.addressLine2].filter(Boolean).join(", "),
          shippingCity: b.city || "",
          shippingState: b.state || "Haryana",
          placeOfSupply: b.stateCode || "06",
          shippingPincode: nextPin,
        });
        if (/^\d{6}$/.test(nextPin)) {
          await quoteShipping(nextPin, b.state || "Haryana", "FULL_100");
        }
      }

      if (schRes) {
        setSchemes(schRes.schemes || []);
        setSelectedSchemeId(schRes.activeSchemeId || null);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadCheckoutData();
  }, []);

  async function quoteShipping(pin: string, state: string, mode: string) {
    const res = await fetch("/api/shipping/checkout-quote", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        destinationPincode: pin,
        destinationState: state,
        paymentMode: mode,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      setShippingCost(data.shippingCost || 0);
      setPinCheckMsg(
        data.serviceability?.serviceable
          ? `Shiprocket serviceable (${data.totalWeightKg} kg chargeable via ${data.provider})`
          : "PIN check warning: verify remote surcharge"
      );
    }
  }

  async function handleSchemeSelect(schemeId: string | null) {
    setSelectedSchemeId(schemeId);
    await fetch("/api/cart/scheme", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ schemeId }),
    });
  }

  const split = splitGstByPlaceOfSupply(gstTotal, addr.placeOfSupply);
  const grandTotal = subtotal + gstTotal + shippingCost + dues;

  async function handlePlaceOrder(e: React.FormEvent) {
    e.preventDefault();
    if (subtotal <= 0) {
      toast.error("Cart is empty", "Add cartons before checking out.");
      return;
    }
    setPlacing(true);
    try {
      const idempotencyKey = crypto.randomUUID();
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": idempotencyKey,
        },
        body: JSON.stringify({ paymentMode, ...addr }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error("Order failed", data.error || "Check shipping fields");
        return;
      }

      toast.success("Order Created", `Order ${data.order.orderNumber} ready for settlement.`);
      if (paymentMode === "UPI_MANUAL") {
        router.push(`/buyer/orders/${data.order.id}/pay-upi`);
      } else {
        router.push(`/buyer/orders/${data.order.id}`);
      }
    } finally {
      setPlacing(false);
    }
  }

  return (
    <BuyerShell activeKey="checkout">
      <PageHeader
        title="B2B Wholesale Checkout"
        description="Confirm delivery godown address, Shiprocket carton freight, GST split (06), and payment settlement."
      />

      {loading ? (
        <div className="py-12 text-sm text-neutral-500">Loading checkout quote...</div>
      ) : (
        <form onSubmit={handlePlaceOrder} className="grid gap-6 lg:grid-cols-[1fr_380px]">
          <div className="space-y-6">
            <Card className="p-6 space-y-4">
              <h2 className="text-sm font-bold uppercase tracking-wider text-neutral-900">
                1. Delivery Address &amp; Place of Supply
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <input
                  required
                  placeholder="Consignee / Firm Name"
                  value={addr.shippingName}
                  onChange={(e) => setAddr({ ...addr, shippingName: e.target.value })}
                  className="rounded-md border border-neutral-300 px-3 py-2 text-sm"
                />
                <input
                  required
                  placeholder="10-digit Mobile"
                  value={addr.shippingPhone}
                  onChange={(e) => setAddr({ ...addr, shippingPhone: e.target.value })}
                  className="rounded-md border border-neutral-300 px-3 py-2 text-sm"
                />
                <input
                  required
                  placeholder="Street / Godown Address"
                  value={addr.shippingAddress}
                  onChange={(e) => setAddr({ ...addr, shippingAddress: e.target.value })}
                  className="sm:col-span-2 rounded-md border border-neutral-300 px-3 py-2 text-sm"
                />
                <input
                  required
                  placeholder="City"
                  value={addr.shippingCity}
                  onChange={(e) => setAddr({ ...addr, shippingCity: e.target.value })}
                  className="rounded-md border border-neutral-300 px-3 py-2 text-sm"
                />
                <input
                  required
                  placeholder="State"
                  value={addr.shippingState}
                  onChange={(e) => setAddr({ ...addr, shippingState: e.target.value })}
                  className="rounded-md border border-neutral-300 px-3 py-2 text-sm"
                />
                <input
                  required
                  maxLength={2}
                  placeholder="GST State Code (e.g. 06)"
                  value={addr.placeOfSupply}
                  onChange={(e) => setAddr({ ...addr, placeOfSupply: e.target.value })}
                  className="rounded-md border border-neutral-300 px-3 py-2 font-mono text-sm"
                />
                <div className="flex gap-2">
                  <input
                    required
                    maxLength={6}
                    placeholder="PIN Code"
                    value={addr.shippingPincode}
                    onChange={(e) => setAddr({ ...addr, shippingPincode: e.target.value })}
                    className="flex-1 rounded-md border border-neutral-300 px-3 py-2 font-mono text-sm"
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => quoteShipping(addr.shippingPincode, addr.shippingState, paymentMode)}
                  >
                    Quote
                  </Button>
                </div>
              </div>
              {pinCheckMsg && (
                <div className="flex items-center gap-2 text-xs text-emerald-700">
                  <Truck className="h-4 w-4" />
                  <span>{pinCheckMsg}</span>
                </div>
              )}
            </Card>

            {schemes.length > 0 && (
              <Card className="p-6 space-y-3">
                <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-neutral-900">
                  <Gift className="h-4 w-4 text-[#DC2626]" /> 2. GST Benefit Schemes
                </h2>
                <div className="grid gap-3 sm:grid-cols-2">
                  {schemes.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      disabled={!s.eligible}
                      onClick={() => handleSchemeSelect(selectedSchemeId === s.id ? null : s.id)}
                      className={`rounded-md border p-3 text-left text-xs ${
                        selectedSchemeId === s.id
                          ? "border-[#DC2626] bg-red-50/40"
                          : "border-neutral-200"
                      } ${!s.eligible ? "opacity-50" : ""}`}
                    >
                      <div className="font-semibold text-neutral-900">{s.name}</div>
                      <div className="mt-1 text-neutral-500">
                        Code: {s.code} · Min Order {formatCurrency(s.minOrderValue)}
                      </div>
                      <div className="mt-1 font-mono font-semibold text-emerald-700">
                        {s.eligible ? `Eligible Pool: ${formatCurrency(s.benefitPool)}` : "Add more stock to unlock"}
                      </div>
                    </button>
                  ))}
                </div>
              </Card>
            )}

            <Card className="p-6 space-y-3">
              <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-neutral-900">
                <CreditCard className="h-4 w-4 text-[#DC2626]" /> 3. Payment Settlement Mode
              </h2>
              <div className="grid gap-3 sm:grid-cols-3">
                {[
                  { id: "FULL_100" as const, title: "100% Prepaid", desc: "Instant Razorpay confirmation" },
                  { id: "ADVANCE_20" as const, title: "20% Token Advance", desc: "Pay 20% now, 80% balance" },
                  { id: "UPI_MANUAL" as const, title: "Direct UPI / UTR", desc: "Zero fee QR transfer" },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setPaymentMode(m.id)}
                    className={`rounded-md border p-3 text-left ${
                      paymentMode === m.id ? "border-neutral-900 bg-neutral-50" : "border-neutral-200"
                    }`}
                  >
                    <div className="text-sm font-bold text-neutral-900">{m.title}</div>
                    <div className="mt-1 text-xs text-neutral-500">{m.desc}</div>
                  </button>
                ))}
              </div>
            </Card>
          </div>

          <Card className="h-fit p-6 space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-neutral-900">
              Invoice Summary
            </h2>
            <div className="space-y-2 border-b border-neutral-200 pb-4 text-sm">
              <div className="flex justify-between">
                <span className="text-neutral-600">Taxable Subtotal</span>
                <span className="font-mono">{formatCurrency(subtotal)}</span>
              </div>
              {split.isIntraState ? (
                <>
                  <div className="flex justify-between text-xs text-neutral-600">
                    <span>CGST (Haryana 06)</span>
                    <span className="font-mono">{formatCurrency(split.cgstAmount)}</span>
                  </div>
                  <div className="flex justify-between text-xs text-neutral-600">
                    <span>SGST (Haryana 06)</span>
                    <span className="font-mono">{formatCurrency(split.sgstAmount)}</span>
                  </div>
                </>
              ) : (
                <div className="flex justify-between text-xs text-neutral-600">
                  <span>IGST (Inter-State POS {split.placeOfSupply})</span>
                  <span className="font-mono">{formatCurrency(split.igstAmount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-neutral-600">Shiprocket Freight</span>
                <span className="font-mono">{formatCurrency(shippingCost)}</span>
              </div>
              {dues > 0 && (
                <div className="flex justify-between text-amber-700">
                  <span>Previous Dues</span>
                  <span className="font-mono">{formatCurrency(dues)}</span>
                </div>
              )}
            </div>

            <div className="flex justify-between text-base font-bold text-neutral-900">
              <span>Grand Total</span>
              <span className="font-mono">{formatCurrency(grandTotal)}</span>
            </div>

            <Button type="submit" disabled={placing || subtotal <= 0} className="w-full" size="lg">
              {placing ? "Placing Trade Order..." : "Confirm & Place Order"}
            </Button>
            <div className="flex items-center justify-center gap-1.5 text-[11px] text-neutral-500">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Multi-supplier sub-order splitting &amp; GST Tax Invoice</span>
            </div>
          </Card>
        </form>
      )}
    </BuyerShell>
  );
}
