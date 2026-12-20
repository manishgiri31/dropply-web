"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { FileText } from "lucide-react";
import { BuyerShell } from "@/components/buyer/buyer-shell";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { formatCurrency, formatDate } from "@/lib/utils";

interface OrderWithInvoice {
  id: string;
  orderNumber: string;
  grandTotal: number;
  invoice: {
    id: string;
    invoiceNumber: string;
    issuedAt: string;
    cgstAmount: number;
    sgstAmount: number;
    igstAmount: number;
  } | null;
}

export default function BuyerInvoicesPage() {
  const [rows, setRows] = useState<OrderWithInvoice[]>([]);

  useEffect(() => {
    fetch("/api/orders")
      .then((r) => (r.ok ? r.json() : { orders: [] }))
      .then((d) =>
        setRows((d.orders || []).filter((o: OrderWithInvoice) => Boolean(o.invoice)))
      );
  }, []);

  return (
    <BuyerShell activeKey="invoices">
      <PageHeader
        title="GST Tax Invoices"
        description="Download A4 CGST/SGST & IGST compliant invoices for ITC filing."
      />
      <div className="space-y-3">
        {rows.map((row) => (
          <Card key={row.id} className="flex flex-wrap items-center justify-between gap-4 p-5">
            <div className="flex items-center gap-3">
              <FileText className="h-5 w-5 text-[#DC2626]" />
              <div>
                <div className="font-mono font-bold text-neutral-900">
                  {row.invoice!.invoiceNumber}
                </div>
                <div className="text-xs text-neutral-500">
                  Order {row.orderNumber} · Issued {formatDate(row.invoice!.issuedAt)}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <span className="font-mono font-semibold text-neutral-900">
                {formatCurrency(row.grandTotal)}
              </span>
              <Link href={`/buyer/invoices/${row.invoice!.id}`}>
                <Button size="sm">Open A4 Invoice</Button>
              </Link>
            </div>
          </Card>
        ))}
        {rows.length === 0 && (
          <Card className="p-10 text-center text-sm text-neutral-500">
            Tax invoices are issued automatically upon payment confirmation.
          </Card>
        )}
      </div>
    </BuyerShell>
  );
}
