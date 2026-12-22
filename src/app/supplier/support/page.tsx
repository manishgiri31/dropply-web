"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
  Boxes,
  ChevronDown,
  IndianRupee,
  LifeBuoy,
  Mail,
  MessageSquare,
  Phone,
  Send,
  Truck,
  Warehouse,
} from "lucide-react";
import { SupplierShell } from "@/components/supplier/supplier-shell";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, SearchInput } from "@/components/ui/input";
import { Label } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import { CheckmarkDraw, RevealSection } from "@/components/motion/creative-effects";
import { toast } from "@/components/ui/toast";
import { SPRING_SNAPPY, SPRING_SMOOTH } from "@/lib/motion";
import { getCompanySellerInfo } from "@/lib/tax/seller-config";

interface FaqItem {
  topic: "Account & KYC" | "Products & Pricing" | "Orders & Dispatch" | "Payouts & Ledger" | "Warehouses";
  question: string;
  answer: string;
}

const SUPPLIER_FAQS: FaqItem[] = [
  {
    topic: "Account & KYC",
    question: "Why is my supplier account still Pending verification?",
    answer:
      "New supplier accounts start in PENDING status until our admin desk verifies your GSTIN, PAN, and uploaded KYC documents (GST Certificate, PAN Card, Cancelled Cheque, Address Proof) in Onboarding.",
  },
  {
    topic: "Account & KYC",
    question: "How do I update my firm name or payout bank account?",
    answer:
      "Go to Bank & Profile (/supplier/profile) and click Edit Profile. Bank account numbers are encrypted with AES-256-GCM before storage and displayed masked.",
  },
  {
    topic: "Products & Pricing",
    question: "How does Dropply calculate buyer pricing slabs from my supplier rate?",
    answer:
      "When you list a carton SKU or update your supplierPrice on a variant, Dropply automatically calculates tiered 1–4, 5–19, and 20+ box pricing slabs using your configured margin.",
  },
  {
    topic: "Products & Pricing",
    question: "Can I update stock or MOQ without re-listing a product?",
    answer:
      "Yes. Open Carton Catalog (/supplier/products) and click the edit icon on any variant to update stockPacks, supplierPrice, or moqPacks.",
  },
  {
    topic: "Orders & Dispatch",
    question: "How do I dispatch a sub-order and generate an AWB?",
    answer:
      "Open Dispatch Sub-Orders (/supplier/orders), review the carton line items, and click Dispatch via Shiprocket to manifest the shipment and generate an AWB.",
  },
  {
    topic: "Warehouses",
    question: "Do I need a registered pickup warehouse before dispatching?",
    answer:
      "Yes. Register at least one factory or godown pincode in Pickup Warehouse (/supplier/warehouse) so Shiprocket knows where to collect cartons.",
  },
  {
    topic: "Payouts & Ledger",
    question: "What is the difference between Sub-Order Payable and Settled Bank Payouts?",
    answer:
      "Sub-Order Payable is the supplier amount associated with your assigned sub-orders. Settled Bank Payouts reflect actual bank transfers recorded by the Dropply accounts desk in Ledger & Payouts.",
  },
];

const TOPICS = [
  "ALL",
  "Account & KYC",
  "Products & Pricing",
  "Orders & Dispatch",
  "Warehouses",
  "Payouts & Ledger",
] as const;

export default function SupplierSupportPage() {
  const company = getCompanySellerInfo();
  const [topicFilter, setTopicFilter] = useState<string>("ALL");
  const [search, setSearch] = useState("");
  const [openFaq, setOpenFaq] = useState<string | null>(SUPPLIER_FAQS[0].question);

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    subject: "Supplier Onboarding / KYC",
    message: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    Promise.all([
      fetch("/api/supplier/profile").then((r) => (r.ok ? r.json() : null)),
      fetch("/api/auth/me").then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([prof, me]) => {
        setForm((prev) => ({
          ...prev,
          name: prof?.supplier?.ownerName || prof?.supplier?.firmName || prev.name,
          email: me?.user?.email || prev.email,
          phone: me?.user?.mobile || prev.phone,
        }));
      })
      .catch(() => {});
  }, []);

  const filteredFaqs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return SUPPLIER_FAQS.filter((item) => {
      if (topicFilter !== "ALL" && item.topic !== topicFilter) return false;
      if (!q) return true;
      return (
        item.question.toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q) ||
        item.topic.toLowerCase().includes(q)
      );
    });
  }, [topicFilter, search]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (form.name.trim().length < 2 || !form.email.includes("@") || form.message.trim().length < 5) {
      toast.error("Incomplete request", "Enter your name, valid email, and a message (min 5 chars).");
      return;
    }
    if (submitting) return;

    setSubmitting(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name.trim(),
          email: form.email.trim(),
          phone: form.phone.trim() || undefined,
          subject: `Supplier Support — ${form.subject}`,
          message: form.message.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error("Submission failed", data.error || "Could not send support request.");
        return;
      }
      setSubmitted(true);
      toast.success("Support Request Sent", "Your message has been delivered to the Dropply trade desk.");
    } catch {
      toast.error("Network error", "Could not reach support endpoint.");
    } finally {
      setSubmitting(false);
    }
  }

  const whatsappDigits = company.whatsapp.replace(/\D/g, "");

  return (
    <SupplierShell activeKey="support">
      <PageHeader
        title="Supplier Help & Support Centre"
        description="Find answers on KYC verification, carton catalog slabs, Shiprocket dispatches, and ledger payouts, or contact our trade desk."
      />

      <div className="space-y-8">
        {/* Quick Portal Shortcuts */}
        <RevealSection>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: "Carton Catalog", href: "/supplier/products", icon: Boxes },
              { label: "Dispatch Sub-Orders", href: "/supplier/orders", icon: Truck },
              { label: "Pickup Warehouse", href: "/supplier/warehouse", icon: Warehouse },
              { label: "Ledger & Payouts", href: "/supplier/payments", icon: IndianRupee },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex items-center gap-3 rounded-[14px] border border-[var(--border)] bg-[var(--surface)] px-4 py-3.5 text-13 font-semibold text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
                >
                  <Icon size={17} className="text-[var(--accent)]" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        </RevealSection>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left: Searchable FAQ Accordion */}
          <div className="space-y-4 lg:col-span-7">
            <Card className="bg-[var(--surface)] p-6">
              <div className="flex items-center gap-2 text-14 font-semibold uppercase tracking-wider text-[var(--ink)]">
                <LifeBuoy size={16} className="text-[var(--accent)]" />
                Supplier Help &amp; FAQs
              </div>

              <div className="mt-4">
                <SearchInput
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search help topics (KYC, slabs, Shiprocket, payouts)..."
                />
              </div>

              <div className="mt-3 flex items-center gap-1.5 overflow-x-auto pb-1">
                {TOPICS.map((t) => {
                  const active = topicFilter === t;
                  return (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setTopicFilter(t)}
                      className={`relative shrink-0 rounded-pill border px-3 py-1 text-11 font-semibold transition-colors ${
                        active
                          ? "border-[var(--accent)] text-white"
                          : "border-[var(--border)] bg-[var(--surface-alt)] text-[var(--muted)]"
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="sup-faq-topic"
                          transition={SPRING_SNAPPY}
                          className="absolute inset-0 rounded-pill bg-[var(--accent)]"
                        />
                      )}
                      <span className="relative z-10">{t}</span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-4 divide-y divide-[var(--border-soft)]">
                {filteredFaqs.map((faq) => {
                  const isOpen = openFaq === faq.question;
                  return (
                    <div key={faq.question} className="py-3.5">
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setOpenFaq(isOpen ? null : faq.question)}
                        className="flex w-full items-center justify-between gap-3 text-left text-14 font-semibold text-[var(--ink)]"
                      >
                        <span>{faq.question}</span>
                        <motion.span
                          animate={{ rotate: isOpen ? 180 : 0 }}
                          transition={SPRING_SNAPPY}
                          className="shrink-0 text-[var(--muted)]"
                        >
                          <ChevronDown size={16} />
                        </motion.span>
                      </button>
                      <AnimatePresence initial={false}>
                        {isOpen && (
                          <motion.div
                            initial={{ opacity: 0, y: -4 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -4 }}
                            transition={SPRING_SMOOTH}
                            className="pt-2 text-13 leading-relaxed text-[var(--muted)]"
                          >
                            {faq.answer}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
                {filteredFaqs.length === 0 && (
                  <p className="py-8 text-center text-13 text-[var(--muted)]">
                    No matching help topics found. Send us a message using the support form.
                  </p>
                )}
              </div>
            </Card>
          </div>

          {/* Right: Contact Form & Channels */}
          <div className="space-y-6 lg:col-span-5">
            <Card className="bg-[var(--surface)] p-6">
              <h2 className="text-14 font-semibold uppercase tracking-wider text-[var(--ink)]">
                Contact Trade &amp; Accounts Desk
              </h2>
              <p className="mt-1 text-12 text-[var(--muted)]">
                Send an enquiry directly to our supplier support email desk.
              </p>

              {submitted ? (
                <div className="flex flex-col items-center py-8 text-center">
                  <CheckmarkDraw />
                  <p className="mt-3 text-15 font-semibold text-[var(--ink)]">
                    Enquiry Sent
                  </p>
                  <p className="mt-1 text-13 text-[var(--muted)]">
                    Your message was delivered to {company.email}.
                  </p>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    className="mt-4"
                    onClick={() => {
                      setSubmitted(false);
                      setForm((f) => ({ ...f, message: "" }));
                    }}
                  >
                    Send Another Message
                  </Button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
                  <div>
                    <Label required htmlFor="sup-s-name">Your Name</Label>
                    <Input
                      id="sup-s-name"
                      required
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      placeholder="Full name"
                    />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <Label required htmlFor="sup-s-email">Email</Label>
                      <Input
                        id="sup-s-email"
                        required
                        type="email"
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                        placeholder="you@factory.in"
                      />
                    </div>
                    <div>
                      <Label htmlFor="sup-s-phone">Phone (Optional)</Label>
                      <Input
                        id="sup-s-phone"
                        value={form.phone}
                        onChange={(e) => setForm({ ...form, phone: e.target.value })}
                        placeholder="10-digit mobile"
                      />
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="sup-s-topic">Topic</Label>
                    <Select
                      id="sup-s-topic"
                      value={form.subject}
                      onChange={(e) => setForm({ ...form, subject: e.target.value })}
                    >
                      <option value="Supplier Onboarding / KYC">Supplier Onboarding / KYC</option>
                      <option value="Catalog & Pricing Slabs">Catalog &amp; Pricing Slabs</option>
                      <option value="Shiprocket Dispatch Issue">Shiprocket Dispatch Issue</option>
                      <option value="Ledger & Payouts">Ledger &amp; Payouts</option>
                      <option value="Pickup Warehouse">Pickup Warehouse</option>
                    </Select>
                  </div>
                  <div>
                    <Label required htmlFor="sup-s-msg">Message</Label>
                    <textarea
                      id="sup-s-msg"
                      required
                      rows={4}
                      value={form.message}
                      onChange={(e) => setForm({ ...form, message: e.target.value })}
                      placeholder="Include sub-order number, SKU, or warehouse pincode if relevant..."
                      className="w-full rounded-[11px] border border-[var(--input-border)] bg-[var(--input-bg)] px-3.5 py-2.5 text-14 text-[var(--ink)] outline-none transition-colors focus:border-[var(--accent)]"
                    />
                  </div>
                  <Button type="submit" variant="primary" block loading={submitting}>
                    <Send size={15} /> Send Support Request
                  </Button>
                </form>
              )}
            </Card>

            <Card className="space-y-3 bg-[var(--surface)] p-6 text-13">
              <h2 className="text-14 font-semibold uppercase tracking-wider text-[var(--ink)]">
                Direct Contact Channels
              </h2>
              <div className="space-y-2.5 text-[var(--muted)]">
                <p className="flex items-center gap-2.5">
                  <Mail size={15} className="text-[var(--accent)]" />
                  <a href={`mailto:${company.email}`} className="hover:text-[var(--accent)] hover:underline">
                    {company.email}
                  </a>{" "}
                  (Trade Desk)
                </p>
                <p className="flex items-center gap-2.5">
                  <Mail size={15} className="text-[var(--accent)]" />
                  <a href={`mailto:${company.accountsEmail}`} className="hover:text-[var(--accent)] hover:underline">
                    {company.accountsEmail}
                  </a>{" "}
                  (Accounts &amp; Payouts)
                </p>
                <p className="flex items-center gap-2.5">
                  <Phone size={15} className="text-[var(--accent)]" />
                  <a href={`tel:${company.phone.replace(/\s+/g, "")}`} className="hover:text-[var(--accent)] hover:underline">
                    {company.phone}
                  </a>
                </p>
                {whatsappDigits && (
                  <p className="flex items-center gap-2.5">
                    <MessageSquare size={15} className="text-[var(--accent)]" />
                    <a
                      href={`https://wa.me/${whatsappDigits}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[var(--accent)] hover:underline"
                    >
                      WhatsApp Trade Desk
                    </a>
                  </p>
                )}
              </div>
            </Card>
          </div>
        </div>
      </div>
    </SupplierShell>
  );
}
