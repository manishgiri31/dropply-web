"use client";

import React, { useState } from "react";
import { MapPin, Phone, Mail, Clock, CheckCircle2 } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Eyebrow } from "@/components/ui/technical";
import { getCompanySellerInfo } from "@/lib/tax/seller-config";
import { toast } from "@/components/ui/toast";

export default function ContactPage() {
  const company = getCompanySellerInfo();
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    subject: "buyer",
    message: "",
  });
  const [status, setStatus] = useState<"idle" | "loading" | "success">("idle");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("loading");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error("Failed to send", data.error || "Please try again.");
        setStatus("idle");
        return;
      }
      setStatus("success");
      toast.success("Enquiry received", "Our trade desk will reply within 24 hours.");
    } catch {
      toast.error("Network error", "Could not send enquiry.");
      setStatus("idle");
    }
  }

  return (
    <div className="mx-seller flex min-h-screen flex-col bg-white text-mx-black">
      <Navbar />

      <main id="main" className="flex-1 bg-[var(--paper)]">
        <section className="px-4 py-14 text-center md:px-8 md:py-16">
          <Eyebrow className="mb-4 justify-center">Contact Trade Desk</Eyebrow>
          <h1 className="font-display text-[clamp(32px,5vw,52px)] font-semibold leading-[1.08] tracking-tight text-[var(--ink)]">
            Connect with {company.displayName}.
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-sm text-[var(--muted)]">
            For bulk B2B hardware quotes, supplier factory onboarding in Yamunanagar–Jagadhri, or GST billing assistance.
          </p>
        </section>

        <section className="px-4 pb-20 md:px-8">
          <div className="mx-auto grid max-w-7xl grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="space-y-4">
              {[
                { icon: MapPin, title: "Registered Office", detail: company.address },
                { icon: Phone, title: "Trade Desk Phone", detail: company.phone },
                { icon: Mail, title: "Email", detail: company.email },
              ].map((item) => (
                <Card key={item.title} pad="md" className="flex items-start gap-4">
                  <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center border border-[var(--line)]">
                    <item.icon size={16} className="text-[var(--red)]" />
                  </div>
                  <div>
                    <div className="mb-1 text-12 font-semibold text-[var(--muted)]">
                      {item.title}
                    </div>
                    <div className="text-sm font-medium text-[var(--ink)]">
                      {item.detail}
                    </div>
                  </div>
                </Card>
              ))}

              <Card pad="md">
                <div className="mb-3 flex items-center gap-2">
                  <Clock size={14} className="text-[var(--red)]" />
                  <span className="text-12 font-semibold text-[var(--muted)]">
                    Business Hours &amp; GSTIN
                  </span>
                </div>
                <div className="flex justify-between border-b border-[var(--line)] py-2 text-sm">
                  <span className="text-[var(--muted)]">Mon – Sat</span>
                  <span className="font-semibold">9:00 AM – 6:30 PM</span>
                </div>
                <div className="flex justify-between py-2 text-sm">
                  <span className="text-[var(--muted)]">GSTIN</span>
                  <span className="font-mono font-semibold">{company.gstin}</span>
                </div>
              </Card>
            </div>

            <Card pad="lg" className="lg:col-span-2">
              {status === "success" ? (
                <div className="flex min-h-64 flex-col items-center justify-center py-12 text-center">
                  <div className="mb-4 flex h-14 w-14 items-center justify-center border border-[var(--sig-ok-bd)] bg-[var(--sig-ok-bg)]">
                    <CheckCircle2 size={26} className="text-[var(--sig-ok-fg)]" />
                  </div>
                  <h2 className="text-xl font-semibold text-[var(--ink)]">
                    Message Sent
                  </h2>
                  <p className="mt-1 text-sm text-[var(--muted)]">
                    Our Yamunanagar trade desk will respond within 24 business hours.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid gap-4 md:grid-cols-2">
                    <input
                      required
                      placeholder="Full Name"
                      value={formData.name}
                      onChange={(e) =>
                        setFormData({ ...formData, name: e.target.value })
                      }
                      className="rounded-sm border border-[var(--input-border)] px-3.5 py-2.5 text-sm"
                    />
                    <input
                      required
                      type="email"
                      placeholder="Business Email"
                      value={formData.email}
                      onChange={(e) =>
                        setFormData({ ...formData, email: e.target.value })
                      }
                      className="rounded-sm border border-[var(--input-border)] px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div className="grid gap-4 md:grid-cols-2">
                    <input
                      placeholder="Phone / WhatsApp"
                      value={formData.phone}
                      onChange={(e) =>
                        setFormData({ ...formData, phone: e.target.value })
                      }
                      className="rounded-sm border border-[var(--input-border)] px-3.5 py-2.5 text-sm"
                    />
                    <select
                      value={formData.subject}
                      onChange={(e) =>
                        setFormData({ ...formData, subject: e.target.value })
                      }
                      className="rounded-sm border border-[var(--input-border)] bg-white px-3.5 py-2.5 text-sm"
                    >
                      <option value="buyer">B2B Buyer / Bulk Quote</option>
                      <option value="supplier">Supplier Factory Onboarding</option>
                      <option value="billing">GST Invoice / Payment Support</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                  <textarea
                    required
                    rows={5}
                    placeholder="Share SKU codes, quantities, or enquiry details..."
                    value={formData.message}
                    onChange={(e) =>
                      setFormData({ ...formData, message: e.target.value })
                    }
                    className="w-full rounded-sm border border-[var(--input-border)] px-3.5 py-2.5 text-sm"
                  />
                  <Button
                    type="submit"
                    variant="brand"
                    size="lg"
                    block
                    loading={status === "loading"}
                    className="rounded-sm font-semibold"
                  >
                    Send Enquiry
                  </Button>
                </form>
              )}
            </Card>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
