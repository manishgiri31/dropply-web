"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  ShieldCheck,
  Truck,
  Gift,
  CreditCard,
  MapPin,
  CheckCircle2,
  ChevronDown,
  Package,
  ArrowRight,
  ArrowLeft,
  RotateCcw,
} from "lucide-react";
import { BuyerShell } from "@/components/buyer/buyer-shell";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/field";
import { EmptyState } from "@/components/ui/empty-state";
import { toast } from "@/components/ui/toast";
import { formatCurrency } from "@/lib/utils";
import { roundToPaise } from "@/lib/pricing/round";
import { splitGstByPlaceOfSupply } from "@/lib/tax/gst-split";
import { EASE_EXPO, SPRING_SNAPPY, SPRING_SMOOTH } from "@/lib/motion";

interface SchemeOption {
  id: string;
  name: string;
  code: string;
  benefitPercent: number;
  minOrderValue: number;
  eligible: boolean;
  benefitPool: number;
}

interface CheckoutCartItem {
  cartItemId: string;
  productName: string;
  packLabel: string;
  packsQty: number;
  moqPacks: number;
  lineSubtotal: number;
  lineGstAmount: number;
  image: string | null;
}

interface SupplierGroup {
  supplierId: string;
  supplierName: string;
  itemsCount: number;
  weightKg: number;
  shippingCost: number;
}

const STEPS = [
  { id: 1, label: "Address", icon: MapPin },
  { id: 2, label: "Delivery", icon: Truck },
  { id: 3, label: "Payment", icon: CreditCard },
  { id: 4, label: "Review", icon: CheckCircle2 },
] as const;

export default function BuyerCheckoutPage() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [quotingPin, setQuotingPin] = useState(false);
  const [mobileSummaryOpen, setMobileSummaryOpen] = useState(false);

  const [paymentMode, setPaymentMode] = useState<"FULL_100" | "ADVANCE_20" | "UPI_MANUAL">("FULL_100");
  const [items, setItems] = useState<CheckoutCartItem[]>([]);
  const [supplierGroups, setSupplierGroups] = useState<SupplierGroup[]>([]);
  const [subtotal, setSubtotal] = useState(0);
  const [gstTotal, setGstTotal] = useState(0);
  const [shippingCost, setShippingCost] = useState(0);
  const [dues, setDues] = useState(0);
  const [schemes, setSchemes] = useState<SchemeOption[]>([]);
  const [selectedSchemeId, setSelectedSchemeId] = useState<string | null>(null);
  const [pinCheckMsg, setPinCheckMsg] = useState("");
  const [pinServiceable, setPinServiceable] = useState<boolean | null>(null);

  const [addr, setAddr] = useState({
    shippingName: "",
    shippingPhone: "",
    shippingAddress: "",
    shippingCity: "",
    shippingState: "Haryana",
    placeOfSupply: "06",
    shippingPincode: "",
  });

  const quoteShipping = useCallback(async (pin: string, state: string, mode: string) => {
    const cleanPin = pin.replace(/\D/g, "");
    if (!/^\d{6}$/.test(cleanPin)) {
      toast.error("Invalid PIN code", "Enter a valid 6-digit Indian pincode.");
      return;
    }
    setQuotingPin(true);
    try {
      const res = await fetch("/api/shipping/checkout-quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          destinationPincode: cleanPin,
          destinationState: state,
          paymentMode: mode,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setShippingCost(data.shippingCost || 0);
        const ok = Boolean(data.serviceability?.serviceable);
        setPinServiceable(ok);
        setPinCheckMsg(
          ok
            ? `Serviceable (${data.totalWeightKg} kg chargeable via ${data.provider})`
            : "PIN check warning: verify remote surcharge"
        );
      } else {
        setPinCheckMsg("Unable to fetch live freight quote right now.");
      }
    } catch {
      setPinCheckMsg("Freight calculation error. Please retry.");
    } finally {
      setQuotingPin(false);
    }
  }, []);

  const loadCheckoutData = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    try {
      const [cartRes, acctRes, schRes] = await Promise.all([
        fetch("/api/cart", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)),
        fetch("/api/buyer/account", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)),
        fetch("/api/schemes/eligible", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)),
      ]);

      const cartItems: CheckoutCartItem[] = cartRes?.items || [];
      setItems(cartItems);
      setSupplierGroups(cartRes?.supplierGroups || []);
      setSubtotal(cartItems.reduce((s, i) => s + i.lineSubtotal, 0));
      setGstTotal(cartItems.reduce((s, i) => s + i.lineGstAmount, 0));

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
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, [quoteShipping]);

  useEffect(() => {
    loadCheckoutData();
  }, [loadCheckoutData]);

  async function handleSchemeSelect(schemeId: string | null) {
    setSelectedSchemeId(schemeId);
    await fetch("/api/cart/scheme", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ schemeId }),
    });
  }

  function validateAddressStep(): boolean {
    const cleanPhone = addr.shippingPhone.replace(/\D/g, "").slice(-10);
    if (
      !addr.shippingName.trim() ||
      !/^[6-9]\d{9}$/.test(cleanPhone) ||
      addr.shippingAddress.trim().length < 5 ||
      !addr.shippingCity.trim() ||
      !/^\d{6}$/.test(addr.shippingPincode.replace(/\D/g, ""))
    ) {
      toast.error(
        "Complete delivery details",
        "Enter valid consignee name, 10-digit mobile, address, city, and 6-digit pincode."
      );
      return false;
    }
    return true;
  }

  const split = splitGstByPlaceOfSupply(gstTotal, addr.placeOfSupply);
  const grandTotal = roundToPaise(subtotal + gstTotal + shippingCost + dues);
  const payableNow =
    paymentMode === "ADVANCE_20" ? roundToPaise(grandTotal * 0.2) : grandTotal;

  async function handlePlaceOrder() {
    if (subtotal <= 0) {
      toast.error("Cart is empty", "Add cartons before checking out.");
      return;
    }
    if (!validateAddressStep()) {
      setStep(1);
      return;
    }
    if (placing) return;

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
        toast.error("Order failed", data.error || "Check shipping fields and stock.");
        return;
      }

      toast.success("Order Created", `Order ${data.order.orderNumber} ready for settlement.`);
      if (paymentMode === "UPI_MANUAL") {
        router.push(`/buyer/orders/${data.order.id}/pay-upi`);
      } else {
        router.push(`/buyer/orders/${data.order.id}`);
      }
    } catch {
      toast.error("Checkout failed", "Network error while placing order.");
    } finally {
      setPlacing(false);
    }
  }

  const SummaryContent = () => (
    <div className="space-y-4">
      {items.length > 0 && (
        <ul className="max-h-56 space-y-3 overflow-y-auto border-b border-[var(--border)] pb-4 pr-1">
          {items.map((item) => (
            <li key={item.cartItemId} className="flex items-center gap-3 text-13">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[8px] border border-[var(--border-soft)] bg-[var(--surface-alt)] p-1">
                {item.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={item.image} alt={item.productName} className="h-full w-full object-contain" />
                ) : (
                  <Package size={16} className="text-[var(--ink-muted)]" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate font-medium text-[var(--ink)]">{item.productName}</div>
                <div className="text-11 text-[var(--muted)]">
                  {item.packLabel} × {item.packsQty} (MOQ {item.moqPacks})
                </div>
              </div>
              <div className="tnum shrink-0 font-semibold text-[var(--ink)]">
                {formatCurrency(item.lineSubtotal)}
              </div>
            </li>
          ))}
        </ul>
      )}

      <div className="space-y-2 border-b border-[var(--border)] pb-4 text-13">
        <div className="flex justify-between">
          <span className="text-[var(--muted)]">Taxable Subtotal</span>
          <span className="tnum font-medium text-[var(--ink)]">{formatCurrency(subtotal)}</span>
        </div>
        {split.isIntraState ? (
          <>
            <div className="flex justify-between text-12 text-[var(--muted)]">
              <span>CGST (Haryana 06)</span>
              <span className="tnum">{formatCurrency(split.cgstAmount)}</span>
            </div>
            <div className="flex justify-between text-12 text-[var(--muted)]">
              <span>SGST (Haryana 06)</span>
              <span className="tnum">{formatCurrency(split.sgstAmount)}</span>
            </div>
          </>
        ) : (
          <div className="flex justify-between text-12 text-[var(--muted)]">
            <span>IGST (Inter-State POS {split.placeOfSupply})</span>
            <span className="tnum">{formatCurrency(split.igstAmount)}</span>
          </div>
        )}
        <div className="flex justify-between">
          <span className="text-[var(--muted)]">Shiprocket Freight</span>
          <span className="tnum font-medium text-[var(--ink)]">{formatCurrency(shippingCost)}</span>
        </div>
        {dues > 0 && (
          <div className="flex justify-between text-[var(--sig-warn-fg)]">
            <span>Previous Dues</span>
            <span className="tnum font-medium">{formatCurrency(dues)}</span>
          </div>
        )}
      </div>

      <div className="flex items-baseline justify-between">
        <span className="text-base font-semibold text-[var(--ink)]">Grand Total</span>
        <span className="tnum text-xl font-semibold text-[var(--ink)]">{formatCurrency(grandTotal)}</span>
      </div>

      {paymentMode === "ADVANCE_20" && (
        <div className="flex items-center justify-between rounded-[10px] border border-[var(--accent-soft-border)] bg-[var(--accent-soft)] px-3 py-2 text-12 font-semibold text-[var(--accent)]">
          <span>Payable Now (20% Token)</span>
          <span className="tnum">{formatCurrency(payableNow)}</span>
        </div>
      )}
    </div>
  );

  return (
    <BuyerShell activeKey="checkout">
      <div className="pb-24 lg:pb-6">
        <PageHeader
          title="B2B Wholesale Checkout"
          description="Confirm delivery godown address, Shiprocket carton freight, GST split (06), and payment settlement."
        />

        {/* Animated Step Progress Indicator */}
        {!loading && items.length > 0 && (
          <div className="mb-8 grid grid-cols-4 gap-2 rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-2">
            {STEPS.map((s) => {
              const Icon = s.icon;
              const active = step === s.id;
              const completed = step > s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    if (s.id > 1 && !validateAddressStep()) return;
                    setStep(s.id);
                  }}
                  className={`relative flex items-center justify-center gap-2 rounded-[12px] px-3 py-2.5 text-12 font-semibold transition-colors sm:text-13 ${
                    active
                      ? "text-white"
                      : completed
                        ? "text-[var(--accent)] hover:bg-[var(--surface-alt)]"
                        : "text-[var(--muted)] hover:bg-[var(--surface-alt)]"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="checkout-step-pill"
                      transition={SPRING_SNAPPY}
                      className="absolute inset-0 rounded-[12px] bg-[var(--accent)]"
                    />
                  )}
                  <Icon size={15} className="relative z-10 shrink-0" />
                  <span className="relative z-10 hidden sm:inline">{s.label}</span>
                </button>
              );
            })}
          </div>
        )}

        {loadError ? (
          <EmptyState
            icon={RotateCcw}
            title="Could not load checkout"
            description="There was a temporary issue loading your cart and buyer profile."
            action={
              <Button variant="primary" onClick={loadCheckoutData}>
                Retry
              </Button>
            }
          />
        ) : loading ? (
          <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
            <div className="skeleton h-80 rounded-[18px]" />
            <div className="skeleton h-80 rounded-[18px]" />
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={Package}
            title="Your wholesale cart is empty"
            description="Add box-packed SKUs from the catalog before checking out."
            action={
              <Button asChild variant="primary">
                <Link href="/products">Browse Catalog</Link>
              </Button>
            }
          />
        ) : (
          <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
            {/* Mobile Collapsible Summary */}
            <div className="lg:hidden">
              <div className="rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-4">
                <button
                  type="button"
                  onClick={() => setMobileSummaryOpen((o) => !o)}
                  className="flex w-full items-center justify-between text-14 font-semibold text-[var(--ink)]"
                >
                  <span>Order Summary ({items.length} SKU) · {formatCurrency(grandTotal)}</span>
                  <ChevronDown
                    size={16}
                    className={`transition-transform ${mobileSummaryOpen ? "rotate-180" : ""}`}
                  />
                </button>
                <AnimatePresence>
                  {mobileSummaryOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={SPRING_SMOOTH}
                      className="mt-4 border-t border-[var(--border)] pt-4"
                    >
                      <SummaryContent />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            {/* Left Column: Step Panels */}
            <div>
              <AnimatePresence mode="wait">
                {step === 1 && (
                  <motion.div
                    key="step-1"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.22, ease: EASE_EXPO }}
                  >
                    <Card className="space-y-4 bg-[var(--surface)] p-6">
                      <h2 className="text-base font-semibold text-[var(--ink)]">
                        1. Delivery Address &amp; Place of Supply
                      </h2>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                          <Label required htmlFor="chk-name">Consignee / Firm Name</Label>
                          <Input
                            id="chk-name"
                            value={addr.shippingName}
                            onChange={(e) => setAddr({ ...addr, shippingName: e.target.value })}
                            placeholder="Shree Ganesh Hardware"
                          />
                        </div>
                        <div>
                          <Label required htmlFor="chk-phone">10-Digit Mobile</Label>
                          <Input
                            id="chk-phone"
                            type="tel"
                            value={addr.shippingPhone}
                            onChange={(e) => setAddr({ ...addr, shippingPhone: e.target.value })}
                            placeholder="9812000000"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <Label required htmlFor="chk-addr">Street / Godown Address</Label>
                          <Input
                            id="chk-addr"
                            value={addr.shippingAddress}
                            onChange={(e) => setAddr({ ...addr, shippingAddress: e.target.value })}
                            placeholder="Plot / Shop No., Industrial Area"
                          />
                        </div>
                        <div>
                          <Label required htmlFor="chk-city">City</Label>
                          <Input
                            id="chk-city"
                            value={addr.shippingCity}
                            onChange={(e) => setAddr({ ...addr, shippingCity: e.target.value })}
                            placeholder="Yamuna Nagar"
                          />
                        </div>
                        <div>
                          <Label required htmlFor="chk-state">State</Label>
                          <Input
                            id="chk-state"
                            value={addr.shippingState}
                            onChange={(e) => setAddr({ ...addr, shippingState: e.target.value })}
                            placeholder="Haryana"
                          />
                        </div>
                        <div>
                          <Label required htmlFor="chk-pos">GST State Code</Label>
                          <Input
                            id="chk-pos"
                            maxLength={2}
                            value={addr.placeOfSupply}
                            onChange={(e) => setAddr({ ...addr, placeOfSupply: e.target.value })}
                            className="font-mono"
                          />
                        </div>
                        <div>
                          <Label required htmlFor="chk-pin">PIN Code</Label>
                          <div className="flex gap-2">
                            <Input
                              id="chk-pin"
                              maxLength={6}
                              value={addr.shippingPincode}
                              onChange={(e) => setAddr({ ...addr, shippingPincode: e.target.value })}
                              className="font-mono"
                            />
                            <Button
                              type="button"
                              variant="secondary"
                              loading={quotingPin}
                              onClick={() => quoteShipping(addr.shippingPincode, addr.shippingState, paymentMode)}
                            >
                              Quote
                            </Button>
                          </div>
                        </div>
                      </div>
                      {pinCheckMsg && (
                        <div
                          className={`flex items-center gap-2 text-12 font-medium ${
                            pinServiceable === false ? "text-[var(--sig-warn-fg)]" : "text-[var(--sig-ok-fg)]"
                          }`}
                        >
                          <Truck size={15} />
                          <span>{pinCheckMsg}</span>
                        </div>
                      )}
                      <div className="flex justify-end pt-2">
                        <Button
                          type="button"
                          variant="primary"
                          onClick={() => {
                            if (validateAddressStep()) setStep(2);
                          }}
                        >
                          Continue to Delivery <ArrowRight size={15} />
                        </Button>
                      </div>
                    </Card>
                  </motion.div>
                )}

                {step === 2 && (
                  <motion.div
                    key="step-2"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.22, ease: EASE_EXPO }}
                    className="space-y-5"
                  >
                    <Card className="space-y-4 bg-[var(--surface)] p-6">
                      <h2 className="flex items-center gap-2 text-base font-semibold text-[var(--ink)]">
                        <Truck size={18} className="text-[var(--accent)]" />
                        2. Warehouse Freight Breakdown
                      </h2>
                      {supplierGroups.length > 0 ? (
                        <div className="space-y-2.5">
                          {supplierGroups.map((g) => (
                            <div
                              key={g.supplierId}
                              className="flex items-center justify-between rounded-[12px] border border-[var(--border)] bg-[var(--surface-alt)] px-4 py-3 text-13"
                            >
                              <div>
                                <div className="font-semibold text-[var(--ink)]">{g.supplierName}</div>
                                <div className="text-12 text-[var(--muted)]">
                                  {g.itemsCount} SKU · {g.weightKg} kg
                                </div>
                              </div>
                              <div className="tnum font-semibold text-[var(--ink)]">
                                {formatCurrency(g.shippingCost)}
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-13 text-[var(--muted)]">
                          Estimated total freight: <strong className="text-[var(--ink)]">{formatCurrency(shippingCost)}</strong>
                        </p>
                      )}
                    </Card>

                    {schemes.length > 0 && (
                      <Card className="space-y-3 bg-[var(--surface)] p-6">
                        <h3 className="flex items-center gap-2 text-base font-semibold text-[var(--ink)]">
                          <Gift size={18} className="text-[var(--accent)]" /> GST Benefit Schemes
                        </h3>
                        <div className="grid gap-3 sm:grid-cols-2">
                          {schemes.map((s) => (
                            <button
                              key={s.id}
                              type="button"
                              disabled={!s.eligible}
                              onClick={() => handleSchemeSelect(selectedSchemeId === s.id ? null : s.id)}
                              className={`rounded-[12px] border p-3.5 text-left text-12 transition-colors ${
                                selectedSchemeId === s.id
                                  ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                                  : "border-[var(--border)] bg-[var(--surface)]"
                              } ${!s.eligible ? "opacity-50" : ""}`}
                            >
                              <div className="font-semibold text-[var(--ink)]">{s.name}</div>
                              <div className="mt-1 text-[var(--muted)]">
                                Code: {s.code} · Min {formatCurrency(s.minOrderValue)}
                              </div>
                              <div className="mt-1 font-mono font-semibold text-[var(--sig-ok-fg)]">
                                {s.eligible
                                  ? `Eligible Pool: ${formatCurrency(s.benefitPool)}`
                                  : "Add more stock to unlock"}
                              </div>
                            </button>
                          ))}
                        </div>
                      </Card>
                    )}

                    <div className="flex justify-between">
                      <Button type="button" variant="ghost" onClick={() => setStep(1)}>
                        <ArrowLeft size={15} /> Address
                      </Button>
                      <Button type="button" variant="primary" onClick={() => setStep(3)}>
                        Continue to Payment <ArrowRight size={15} />
                      </Button>
                    </div>
                  </motion.div>
                )}

                {step === 3 && (
                  <motion.div
                    key="step-3"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.22, ease: EASE_EXPO }}
                  >
                    <Card className="space-y-4 bg-[var(--surface)] p-6">
                      <h2 className="flex items-center gap-2 text-base font-semibold text-[var(--ink)]">
                        <CreditCard size={18} className="text-[var(--accent)]" />
                        3. Payment Settlement Mode
                      </h2>
                      <div className="grid gap-3 sm:grid-cols-3">
                        {[
                          {
                            id: "FULL_100" as const,
                            title: "100% Prepaid",
                            desc: "Instant Razorpay confirmation",
                            due: grandTotal,
                          },
                          {
                            id: "ADVANCE_20" as const,
                            title: "20% Token Advance",
                            desc: "Pay 20% now, 80% balance",
                            due: roundToPaise(grandTotal * 0.2),
                          },
                          {
                            id: "UPI_MANUAL" as const,
                            title: "Direct UPI / UTR",
                            desc: "Zero fee QR transfer",
                            due: grandTotal,
                          },
                        ].map((m) => {
                          const active = paymentMode === m.id;
                          return (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() => setPaymentMode(m.id)}
                              className={`relative rounded-[14px] border p-4 text-left transition-colors ${
                                active
                                  ? "border-[var(--accent)]"
                                  : "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-strong)]"
                              }`}
                            >
                              {active && (
                                <motion.span
                                  layoutId="checkout-payment-pill"
                                  transition={SPRING_SNAPPY}
                                  className="pointer-events-none absolute inset-0 rounded-[13px] bg-[var(--accent-soft)]"
                                />
                              )}
                              <div className="relative z-10 text-14 font-semibold text-[var(--ink)]">
                                {m.title}
                              </div>
                              <div className="relative z-10 mt-1 text-12 text-[var(--muted)]">
                                {m.desc}
                              </div>
                              <div className="relative z-10 mt-3 tnum font-mono text-13 font-semibold text-[var(--accent)]">
                                Due now: {formatCurrency(m.due)}
                              </div>
                            </button>
                          );
                        })}
                      </div>

                      <div className="flex justify-between pt-2">
                        <Button type="button" variant="ghost" onClick={() => setStep(2)}>
                          <ArrowLeft size={15} /> Delivery
                        </Button>
                        <Button type="button" variant="primary" onClick={() => setStep(4)}>
                          Review Order <ArrowRight size={15} />
                        </Button>
                      </div>
                    </Card>
                  </motion.div>
                )}

                {step === 4 && (
                  <motion.div
                    key="step-4"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.22, ease: EASE_EXPO }}
                  >
                    <Card className="space-y-5 bg-[var(--surface)] p-6">
                      <h2 className="text-base font-semibold text-[var(--ink)]">
                        4. Final Order Review
                      </h2>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface-alt)] p-4 text-13">
                          <div className="font-semibold text-[var(--ink)]">Shipping To</div>
                          <div className="mt-1 text-[var(--muted)]">
                            {addr.shippingName} · {addr.shippingPhone}
                            <br />
                            {addr.shippingAddress}, {addr.shippingCity}, {addr.shippingState} – {addr.shippingPincode}
                          </div>
                        </div>
                        <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface-alt)] p-4 text-13">
                          <div className="font-semibold text-[var(--ink)]">Settlement Method</div>
                          <div className="mt-1 text-[var(--muted)]">
                            {paymentMode === "FULL_100"
                              ? "100% Prepaid (Razorpay)"
                              : paymentMode === "ADVANCE_20"
                                ? "20% Token Advance + 80% Balance"
                                : "Direct UPI Transfer (UTR Verify)"}
                          </div>
                          <div className="mt-1 tnum font-semibold text-[var(--accent)]">
                            Payable Now: {formatCurrency(payableNow)}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                        <Button type="button" variant="ghost" onClick={() => setStep(3)}>
                          <ArrowLeft size={15} /> Payment
                        </Button>
                        <Button
                          type="button"
                          variant="primary"
                          size="lg"
                          loading={placing}
                          disabled={placing || subtotal <= 0}
                          onClick={handlePlaceOrder}
                        >
                          <ShieldCheck size={16} />
                          Confirm &amp; Place Order · {formatCurrency(payableNow)}
                        </Button>
                      </div>
                    </Card>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Right Column: Persistent Summary */}
            <Card className="hidden h-fit bg-[var(--surface)] p-6 lg:sticky lg:top-20 lg:block">
              <h2 className="mb-4 text-14 font-semibold uppercase tracking-wider text-[var(--ink)]">
                Invoice Summary
              </h2>
              <SummaryContent />
              <Button
                type="button"
                variant="primary"
                size="lg"
                block
                loading={placing}
                disabled={placing || subtotal <= 0}
                onClick={handlePlaceOrder}
                className="mt-5"
              >
                <ShieldCheck size={16} />
                {placing ? "Placing Trade Order..." : `Place Order · ${formatCurrency(payableNow)}`}
              </Button>
              <div className="mt-3 flex items-center justify-center gap-1.5 text-11 text-[var(--muted)]">
                <ShieldCheck size={14} />
                <span>Multi-supplier sub-order splitting &amp; GST Tax Invoice</span>
              </div>
            </Card>
          </div>
        )}
      </div>

      {/* Sticky Mobile Place Order Bar */}
      {!loading && items.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-3 border-t border-[var(--border)] bg-[var(--surface)]/95 px-4 py-2.5 backdrop-blur-md lg:hidden print:hidden">
          <div>
            <div className="tnum text-16 font-semibold text-[var(--ink)]">
              {formatCurrency(payableNow)}
            </div>
            <div className="text-11 text-[var(--muted)]">
              {paymentMode === "ADVANCE_20" ? "20% Advance due" : "Total incl. GST"}
            </div>
          </div>
          <Button
            type="button"
            variant="primary"
            size="md"
            loading={placing}
            disabled={placing || subtotal <= 0}
            onClick={handlePlaceOrder}
          >
            Place Order
          </Button>
        </div>
      )}
    </BuyerShell>
  );
}
