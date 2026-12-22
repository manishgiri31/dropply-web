"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  IndianRupee,
  Landmark,
  Receipt,
  RotateCcw,
  Truck,
} from "lucide-react";
import { SupplierShell } from "@/components/supplier/supplier-shell";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard, StatGrid } from "@/components/ui/stat-card";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { SearchInput } from "@/components/ui/input";
import { StatusBadge } from "@/components/ui/status-badge";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { RevealSection } from "@/components/motion/creative-effects";
import { SPRING_SNAPPY } from "@/lib/motion";
import { formatCurrency, formatDate } from "@/lib/utils";

interface LedgerEntry {
  id: string;
  type: string;
  amount: number;
  balanceAfter: number;
  note?: string | null;
  description?: string | null;
  createdAt: string;
}

interface SupplierPaymentRow {
  id: string;
  amount: number;
  utrNumber?: string | null;
  status?: string | null;
  createdAt: string;
}

interface SubOrderPayable {
  id: string;
  subOrderNumber: string;
  status: string;
  supplierPayable: number;
  order?: { orderNumber: string; paymentStatus: string };
}

interface MaskedBankInfo {
  bankName: string | null;
  bankIfsc: string | null;
  bankAccountLast4: string | null;
}

export default function SupplierPaymentsPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  const [balance, setBalance] = useState(0);
  const [entries, setEntries] = useState<LedgerEntry[]>([]);
  const [payments, setPayments] = useState<SupplierPaymentRow[]>([]);
  const [subOrders, setSubOrders] = useState<SubOrderPayable[]>([]);
  const [bankInfo, setBankInfo] = useState<MaskedBankInfo | null>(null);

  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<"ALL" | "CREDITS" | "DEBITS">("ALL");

  const loadFinancials = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    try {
      const [invRes, subRes, profRes] = await Promise.all([
        fetch("/api/supplier/invoices", { cache: "no-store" }),
        fetch("/api/supplier/sub-orders", { cache: "no-store" }),
        fetch("/api/supplier/profile", { cache: "no-store" }),
      ]);

      if (invRes.status === 401 || subRes.status === 401 || profRes.status === 401) {
        router.push("/login?next=/supplier/payments");
        return;
      }

      if (!invRes.ok) {
        setLoadError(true);
        return;
      }

      const [invData, subData, profData] = await Promise.all([
        invRes.json(),
        subRes.ok ? subRes.json() : { subOrders: [] },
        profRes.ok ? profRes.json() : null,
      ]);

      setBalance(invData.currentBalance ?? 0);
      setEntries(invData.ledgerEntries || []);
      setPayments(invData.payments || []);
      setSubOrders(subData.subOrders || []);
      if (profData?.supplier) {
        setBankInfo({
          bankName: profData.supplier.bankName || null,
          bankIfsc: profData.supplier.bankIfsc || null,
          bankAccountLast4: profData.supplier.bankAccountLast4 || null,
        });
      }
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadFinancials();
  }, [loadFinancials]);

  const totalSubOrderPayable = useMemo(
    () => subOrders.reduce((s, o) => s + (o.supplierPayable || 0), 0),
    [subOrders]
  );

  const totalSettledPayouts = useMemo(
    () => payments.reduce((s, p) => s + (p.amount || 0), 0),
    [payments]
  );

  const filteredEntries = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries.filter((e) => {
      if (typeFilter === "CREDITS" && e.amount < 0) return false;
      if (typeFilter === "DEBITS" && e.amount >= 0) return false;
      if (!q) return true;
      const text = `${e.type} ${e.note || ""} ${e.description || ""}`.toLowerCase();
      return text.includes(q);
    });
  }, [entries, query, typeFilter]);

  return (
    <SupplierShell activeKey="payments">
      <PageHeader
        title="Supplier Ledger & Payout Settlements"
        description="Track sub-order payables, ledger credits/debits, and bank settlement transfers."
      />

      {loading ? (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-28 rounded-[18px]" />
            ))}
          </div>
          <Skeleton className="h-72 rounded-[18px]" />
        </div>
      ) : loadError ? (
        <EmptyState
          icon={RotateCcw}
          title="Could not load financial ledger"
          description="There was a temporary issue loading your supplier ledger and payouts."
          action={
            <Button variant="primary" onClick={loadFinancials}>
              Retry
            </Button>
          }
        />
      ) : (
        <div className="space-y-6">
          {/* Overview Stats */}
          <RevealSection>
            <StatGrid>
              <StatCard
                label="Current Ledger Balance"
                value={formatCurrency(balance)}
                icon={IndianRupee}
              />
              <StatCard
                label="Total Sub-Order Payables"
                value={formatCurrency(totalSubOrderPayable)}
                icon={Truck}
              />
              <StatCard
                label="Settled Bank Payouts"
                value={formatCurrency(totalSettledPayouts)}
                icon={Receipt}
              />
              <StatCard
                label="Payout Bank Account"
                value={
                  bankInfo?.bankAccountLast4
                    ? `••••${bankInfo.bankAccountLast4}`
                    : "Not Set"
                }
                icon={Landmark}
              />
            </StatGrid>
          </RevealSection>

          {/* Bank Account Banner */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-[16px] border border-[var(--border)] bg-[var(--surface)] px-5 py-4 text-13">
            <div>
              <span className="font-semibold text-[var(--ink)]">Settlement Bank Details: </span>
              {bankInfo?.bankAccountLast4 ? (
                <span className="text-[var(--muted)]">
                  {bankInfo.bankName || "Bank"} · IFSC{" "}
                  <span className="font-mono">{bankInfo.bankIfsc || "—"}</span> · Account ending{" "}
                  <span className="font-mono font-semibold text-[var(--ink)]">
                    ••••{bankInfo.bankAccountLast4}
                  </span>
                </span>
              ) : (
                <span className="text-[var(--muted)]">
                  No bank account saved yet. Add encrypted bank details in Onboarding.
                </span>
              )}
            </div>
            <Button asChild size="xs" variant="secondary">
              <Link href="/supplier/onboarding">Manage Bank Details</Link>
            </Button>
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Ledger History */}
            <RevealSection className="lg:col-span-7">
              <Card className="bg-[var(--surface)] p-5">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-4">
                  <h2 className="text-14 font-semibold uppercase tracking-wider text-[var(--ink)]">
                    Ledger Transactions ({entries.length})
                  </h2>
                  <div className="flex items-center gap-1.5">
                    {(["ALL", "CREDITS", "DEBITS"] as const).map((f) => {
                      const active = typeFilter === f;
                      return (
                        <button
                          key={f}
                          type="button"
                          onClick={() => setTypeFilter(f)}
                          className={`relative rounded-pill border px-3 py-1 text-11 font-semibold transition-colors ${
                            active
                              ? "border-[var(--accent)] text-white"
                              : "border-[var(--border)] bg-[var(--surface)] text-[var(--muted)]"
                          }`}
                        >
                          {active && (
                            <motion.span
                              layoutId="sup-ledger-pill"
                              transition={SPRING_SNAPPY}
                              className="absolute inset-0 rounded-pill bg-[var(--accent)]"
                            />
                          )}
                          <span className="relative z-10">{f}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="mt-3">
                  <SearchInput
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Filter by entry type or description..."
                  />
                </div>

                <div className="mt-4 divide-y divide-[var(--border-soft)]">
                  {filteredEntries.map((entry) => {
                    const isCredit = entry.amount >= 0;
                    const noteText = entry.note || entry.description;
                    return (
                      <div
                        key={entry.id}
                        className="flex flex-wrap items-center justify-between gap-3 py-3.5 text-13"
                      >
                        <div className="flex items-start gap-2.5">
                          <span
                            className={`mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full ${
                              isCredit
                                ? "bg-[var(--sig-ok-bg)] text-[var(--sig-ok-fg)]"
                                : "bg-[var(--surface-alt)] text-[var(--ink)]"
                            }`}
                          >
                            {isCredit ? <ArrowDownLeft size={14} /> : <ArrowUpRight size={14} />}
                          </span>
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <StatusBadge domain="ledger" status={entry.type} />
                              <span className="text-12 text-[var(--muted)]">
                                {formatDate(entry.createdAt)}
                              </span>
                            </div>
                            {noteText && (
                              <p className="mt-1 text-12 text-[var(--muted)]">{noteText}</p>
                            )}
                          </div>
                        </div>

                        <div className="text-right font-mono">
                          <div
                            className={`tnum font-semibold ${
                              isCredit ? "text-[var(--sig-ok-fg)]" : "text-[var(--ink)]"
                            }`}
                          >
                            {isCredit
                              ? `+${formatCurrency(entry.amount)}`
                              : formatCurrency(entry.amount)}
                          </div>
                          <div className="tnum text-11 text-[var(--muted)]">
                            Bal: {formatCurrency(entry.balanceAfter)}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  {filteredEntries.length === 0 && (
                    <p className="py-8 text-center text-13 text-[var(--muted)]">
                      {entries.length === 0
                        ? "No ledger transactions recorded yet."
                        : "No ledger entries match your filter."}
                    </p>
                  )}
                </div>
              </Card>
            </RevealSection>

            {/* Order-Wise Payables & Bank Payouts */}
            <div className="space-y-6 lg:col-span-5">
              <RevealSection delay={0.05}>
                <Card className="bg-[var(--surface)] p-5">
                  <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
                    <h2 className="text-14 font-semibold uppercase tracking-wider text-[var(--ink)]">
                      Sub-Order Payables
                    </h2>
                    <Link
                      href="/supplier/orders"
                      className="text-12 font-semibold text-[var(--accent)] hover:underline"
                    >
                      View Orders &rsaquo;
                    </Link>
                  </div>
                  <div className="mt-3 divide-y divide-[var(--border-soft)]">
                    {subOrders.slice(0, 6).map((so) => (
                      <div
                        key={so.id}
                        className="flex items-center justify-between gap-2 py-3 text-12"
                      >
                        <div>
                          <div className="font-mono font-semibold text-[var(--ink)]">
                            {so.subOrderNumber}
                          </div>
                          <div className="text-[var(--muted)]">
                            {so.order?.orderNumber || "Order"} ·{" "}
                            <StatusBadge domain="fulfillment" status={so.status} />
                          </div>
                        </div>
                        <div className="tnum font-mono font-semibold text-[var(--ink)]">
                          {formatCurrency(so.supplierPayable)}
                        </div>
                      </div>
                    ))}
                    {subOrders.length === 0 && (
                      <p className="py-6 text-center text-13 text-[var(--muted)]">
                        No sub-order payables yet.
                      </p>
                    )}
                  </div>
                </Card>
              </RevealSection>

              <RevealSection delay={0.1}>
                <Card className="bg-[var(--surface)] p-5">
                  <h2 className="border-b border-[var(--border)] pb-3 text-14 font-semibold uppercase tracking-wider text-[var(--ink)]">
                    Bank Settlements ({payments.length})
                  </h2>
                  <div className="mt-3 divide-y divide-[var(--border-soft)]">
                    {payments.map((p) => (
                      <div
                        key={p.id}
                        className="flex items-center justify-between gap-2 py-3 text-12"
                      >
                        <div>
                          <div className="font-mono font-semibold text-[var(--ink)]">
                            {p.utrNumber ? `UTR: ${p.utrNumber}` : "Bank Transfer"}
                          </div>
                          <div className="text-[var(--muted)]">{formatDate(p.createdAt)}</div>
                        </div>
                        <div className="text-right">
                          <div className="tnum font-mono font-semibold text-[var(--sig-ok-fg)]">
                            {formatCurrency(p.amount)}
                          </div>
                          {p.status && (
                            <span className="text-10 font-semibold uppercase text-[var(--muted)]">
                              {p.status}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                    {payments.length === 0 && (
                      <p className="py-6 text-center text-13 text-[var(--muted)]">
                        No bank payout transfers recorded yet. Settlements are processed by the Dropply accounts desk.
                      </p>
                    )}
                  </div>
                </Card>
              </RevealSection>
            </div>
          </div>
        </div>
      )}
    </SupplierShell>
  );
}
