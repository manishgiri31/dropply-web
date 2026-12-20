"use client";

import { useEffect, useState } from "react";
import { SupplierShell } from "@/components/supplier/supplier-shell";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badge";
import { formatCurrency, formatDate } from "@/lib/utils";

interface LedgerEntry {
  id: string;
  type: string;
  amount: number;
  balanceAfter: number;
  note: string | null;
  createdAt: string;
}

export default function SupplierPaymentsPage() {
  const [balance, setBalance] = useState(0);
  const [entries, setEntries] = useState<LedgerEntry[]>([]);

  useEffect(() => {
    fetch("/api/supplier/invoices")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) {
          setBalance(d.currentBalance || 0);
          setEntries(d.ledgerEntries || []);
        }
      });
  }, []);

  return (
    <SupplierShell activeKey="payments">
      <PageHeader
        title="Supplier Ledger & Payout Settlements"
        description={`Available payable balance: ${formatCurrency(balance)}`}
      />
      <Card className="p-5">
        <div className="divide-y divide-neutral-100">
          {entries.map((entry) => (
            <div key={entry.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
              <div>
                <div className="flex items-center gap-2">
                  <StatusBadge domain="ledger" status={entry.type} />
                  <span className="text-xs text-neutral-500">{formatDate(entry.createdAt)}</span>
                </div>
                {entry.note && <p className="mt-1 text-xs text-neutral-600">{entry.note}</p>}
              </div>
              <div className="text-right font-mono">
                <div className={entry.amount >= 0 ? "text-emerald-700 font-semibold" : "text-neutral-900 font-semibold"}>
                  {entry.amount >= 0 ? `+${formatCurrency(entry.amount)}` : formatCurrency(entry.amount)}
                </div>
                <div className="text-[11px] text-neutral-500">
                  Bal: {formatCurrency(entry.balanceAfter)}
                </div>
              </div>
            </div>
          ))}
          {entries.length === 0 && (
            <p className="py-8 text-center text-sm text-neutral-500">
              No ledger settlements recorded yet.
            </p>
          )}
        </div>
      </Card>
    </SupplierShell>
  );
}
