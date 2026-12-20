"use client";

import React, { Fragment } from "react";
import { Printer, FileDown } from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/utils";
import { amountInWordsInr } from "@/lib/tax/amount-in-words";
import { getCompanySellerInfo } from "@/lib/tax/seller-config";
import {
  generateTaxInvoicePdf,
  type TaxInvoiceData,
} from "@/components/invoice/TaxInvoicePdf";

export interface DropplyInvoiceViewData extends TaxInvoiceData {
  paymentMode: string;
  paymentStatus: string;
  amountPaid: number;
  amountDue: number;
  buyerPhone?: string;
}

function formatPaymentMode(mode: string): string {
  switch (mode) {
    case "FULL_100":
      return "100% Prepaid (Razorpay)";
    case "ADVANCE_20":
      return "20% Token Advance + 80% Balance on Delivery";
    case "UPI_MANUAL":
      return "Direct UPI Transfer (Verified)";
    default:
      return mode;
  }
}

export function InvoiceView({ invoice }: { invoice: DropplyInvoiceViewData }) {
  const company = getCompanySellerInfo();
  const isIntraState = invoice.placeOfSupply === company.stateCode;
  const totalBoxes = invoice.items.reduce((s, i) => s + i.packsQty, 0);
  const itemsInclGst = invoice.subtotal + (isIntraState ? invoice.cgstAmount + invoice.sgstAmount : invoice.igstAmount);

  return (
    <div className="mx-auto max-w-5xl">
      {/* Screen-only Action Bar */}
      <div className="no-print mb-5 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div>
          <h2 className="font-mono text-lg font-semibold text-mx-black">
            {invoice.invoiceNumber}
          </h2>
          <p className="text-xs text-[var(--muted)]">
            Issued {formatDate(invoice.issuedAt)} · Order {invoice.orderNumber}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-sm border border-[var(--line)] bg-white px-3.5 py-2 text-xs font-semibold text-mx-black hover:border-mx-black"
          >
            <Printer size={15} />
            Print A4
          </button>
          <button
            type="button"
            onClick={() => generateTaxInvoicePdf(invoice)}
            className="inline-flex items-center gap-2 rounded-sm bg-[#DC2626] px-4 py-2 text-xs font-semibold text-white hover:bg-[#B91C1C]"
          >
            <FileDown size={15} />
            Download PDF
          </button>
        </div>
      </div>

      {/* Audit-Ready A4 GST Tax Invoice Sheet */}
      <article className="invoice-sheet border border-neutral-900 bg-white text-neutral-900 shadow-sm print:shadow-none">
        <div className="print-exact h-1.5 w-full bg-[#DC2626]" />

        {/* 1. Masthead & Invoice Meta */}
        <header className="grid grid-cols-1 border-b border-neutral-900 md:grid-cols-12">
          <div className="flex items-start gap-4 border-b border-neutral-900 p-5 md:col-span-7 md:border-b-0 md:border-r">
            <div className="flex h-14 w-14 flex-shrink-0 items-center justify-center overflow-hidden border border-neutral-300 bg-white print-exact">
              <img
                src="/images/dropply-logo.png"
                alt="Dropply logo"
                className="h-full w-full object-contain p-1"
              />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[11px] font-bold uppercase tracking-widest text-[#DC2626]">
                Registered Supplier
              </div>
              <h3 className="mt-0.5 text-base font-bold uppercase tracking-tight text-neutral-950 md:text-lg">
                {company.displayName}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-neutral-700">
                {company.address}
              </p>
              <div className="mt-2 grid grid-cols-1 gap-x-4 gap-y-1 text-xs sm:grid-cols-2">
                <div>
                  <span className="font-medium text-neutral-500">GSTIN: </span>
                  <span className="font-mono font-bold text-neutral-950">
                    {invoice.sellerGstin}
                  </span>
                </div>
                <div>
                  <span className="font-medium text-neutral-500">State: </span>
                  <span className="font-semibold text-neutral-950">
                    {company.stateName} ({company.stateCode})
                  </span>
                </div>
                <div className="text-neutral-700 sm:col-span-2">
                  <span className="font-medium text-neutral-500">Email: </span>
                  <span>{company.email}</span>
                  <span className="mx-1.5 text-neutral-400">|</span>
                  <span className="font-medium text-neutral-500">Web: </span>
                  <span>{company.website.replace(/^https?:\/\//, "")}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-between bg-neutral-50/70 p-5 md:col-span-5">
            <div className="flex items-start justify-between gap-2 border-b border-neutral-300 pb-3">
              <div>
                <span className="print-exact inline-block bg-neutral-950 px-2.5 py-1 text-xs font-bold uppercase tracking-widest text-white">
                  TAX INVOICE
                </span>
                <div className="mt-1 text-[11px] text-neutral-500">
                  Original for Recipient
                </div>
              </div>
              <span className="border border-neutral-300 bg-white px-2 py-0.5 text-[11px] font-bold uppercase text-neutral-900">
                {invoice.paymentStatus}
              </span>
            </div>

            <dl className="mt-3 space-y-1.5 text-xs">
              <div className="flex justify-between gap-3">
                <dt className="font-medium text-neutral-500">Invoice No.</dt>
                <dd className="text-right font-mono font-bold text-neutral-950">
                  {invoice.invoiceNumber}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="font-medium text-neutral-500">Invoice Date</dt>
                <dd className="tnum text-right font-semibold text-neutral-900">
                  {formatDate(invoice.issuedAt)}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="font-medium text-neutral-500">Order No.</dt>
                <dd className="text-right font-mono font-semibold text-neutral-900">
                  {invoice.orderNumber}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="font-medium text-neutral-500">Place of Supply</dt>
                <dd className="text-right font-semibold text-neutral-900">
                  State Code {invoice.placeOfSupply}
                </dd>
              </div>
            </dl>
          </div>
        </header>

        {/* 2. Receiver & Consignee */}
        <section className="grid grid-cols-1 border-b border-neutral-900 md:grid-cols-2">
          <div className="border-b border-neutral-900 p-5 md:border-b-0 md:border-r">
            <div className="mb-2 border-b border-neutral-200 pb-1 text-[11px] font-bold uppercase tracking-wider text-neutral-500">
              Details of Receiver (Billed To / Shipped To)
            </div>
            <div className="text-sm font-bold text-neutral-950">
              {invoice.buyerFirmName}
            </div>
            <div className="mt-1.5 text-xs leading-relaxed text-neutral-700">
              <div>{invoice.shippingAddress}</div>
              <div>
                {invoice.shippingCity}, {invoice.shippingState} - {invoice.shippingPincode}
              </div>
            </div>
            <div className="mt-2.5 space-y-1 text-xs">
              <div>
                <span className="font-medium text-neutral-500">Buyer GSTIN: </span>
                {invoice.buyerGstin ? (
                  <span className="font-mono font-bold text-neutral-950">
                    {invoice.buyerGstin}
                  </span>
                ) : (
                  <span className="font-semibold text-neutral-700">
                    Unregistered / Unverified
                  </span>
                )}
              </div>
              {invoice.buyerPhone && (
                <div>
                  <span className="font-medium text-neutral-500">Phone: </span>
                  <span className="tnum text-neutral-900">{invoice.buyerPhone}</span>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-col justify-between p-5">
            <div>
              <div className="mb-2 border-b border-neutral-200 pb-1 text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                Tax Regime &amp; Payment Mode
              </div>
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-neutral-600">Supply Type</span>
                  <span className="font-semibold text-neutral-950">
                    {isIntraState ? "Intra-State (Haryana CGST + SGST)" : "Inter-State (IGST)"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-600">Payment Mode</span>
                  <span className="font-semibold text-neutral-950">
                    {formatPaymentMode(invoice.paymentMode)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-600">Amount Paid</span>
                  <span className="tnum font-semibold text-emerald-700">
                    {formatCurrency(invoice.amountPaid)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-600">Balance Due</span>
                  <span
                    className={`tnum font-semibold ${
                      invoice.amountDue > 0 ? "text-[#DC2626]" : "text-neutral-900"
                    }`}
                  >
                    {formatCurrency(invoice.amountDue)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3. Line Items Table */}
        <section className="overflow-x-auto border-b border-neutral-900">
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="print-exact bg-neutral-950 text-white">
                <th className="w-9 border-r border-neutral-700 px-2.5 py-2.5 text-left font-bold">
                  #
                </th>
                <th className="border-r border-neutral-700 px-3 py-2.5 text-left font-bold">
                  Item &amp; Pack Variant
                </th>
                <th className="border-r border-neutral-700 px-2.5 py-2.5 text-center font-bold">
                  HSN
                </th>
                <th className="w-16 border-r border-neutral-700 px-2.5 py-2.5 text-right font-bold">
                  Boxes
                </th>
                <th className="border-r border-neutral-700 px-2.5 py-2.5 text-right font-bold">
                  Rate (Ex-GST)
                </th>
                <th className="border-r border-neutral-700 px-2.5 py-2.5 text-right font-bold">
                  Taxable Value
                </th>
                <th className="border-r border-neutral-700 px-2 py-2.5 text-right font-bold">
                  GST %
                </th>
                <th className="border-r border-neutral-700 px-2.5 py-2.5 text-right font-bold">
                  GST Amt
                </th>
                <th className="px-3 py-2.5 text-right font-bold">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-300">
              {invoice.items.map((item, idx) => (
                <Fragment key={`${item.hsnCode}-${idx}`}>
                  <tr>
                    <td className="tnum border-r border-neutral-200 px-2.5 py-2.5 text-neutral-600">
                      {idx + 1}
                    </td>
                    <td className="border-r border-neutral-200 px-3 py-2.5">
                      <div className="font-semibold text-neutral-950">
                        {item.productName}
                      </div>
                      <div className="mt-0.5 font-mono text-[11px] text-neutral-600">
                        {item.packLabel}
                      </div>
                    </td>
                    <td className="border-r border-neutral-200 px-2.5 py-2.5 text-center font-mono text-neutral-800">
                      {item.hsnCode}
                    </td>
                    <td className="tnum border-r border-neutral-200 px-2.5 py-2.5 text-right">
                      {item.packsQty}
                    </td>
                    <td className="tnum whitespace-nowrap border-r border-neutral-200 px-2.5 py-2.5 text-right">
                      {formatCurrency(item.buyerUnitPrice)}
                    </td>
                    <td className="tnum whitespace-nowrap border-r border-neutral-200 px-2.5 py-2.5 text-right">
                      {formatCurrency(item.lineSubtotal)}
                    </td>
                    <td className="tnum border-r border-neutral-200 px-2 py-2.5 text-right">
                      {item.gstRate}%
                    </td>
                    <td className="tnum whitespace-nowrap border-r border-neutral-200 px-2.5 py-2.5 text-right">
                      {formatCurrency(item.lineGstAmount)}
                    </td>
                    <td className="tnum whitespace-nowrap px-3 py-2.5 text-right font-bold text-neutral-950">
                      {formatCurrency(item.lineTotal)}
                    </td>
                  </tr>
                </Fragment>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t border-neutral-900 bg-neutral-100 font-bold text-neutral-950">
                <td
                  colSpan={3}
                  className="border-r border-neutral-300 px-3 py-2 text-right text-[11px] uppercase tracking-wider"
                >
                  Items Total
                </td>
                <td className="tnum border-r border-neutral-300 px-2.5 py-2 text-right">
                  {totalBoxes}
                </td>
                <td className="border-r border-neutral-300 px-2.5 py-2" />
                <td className="tnum whitespace-nowrap border-r border-neutral-300 px-2.5 py-2 text-right">
                  {formatCurrency(invoice.subtotal)}
                </td>
                <td className="border-r border-neutral-300 px-2 py-2" />
                <td className="tnum whitespace-nowrap border-r border-neutral-300 px-2.5 py-2 text-right">
                  {formatCurrency(
                    isIntraState
                      ? invoice.cgstAmount + invoice.sgstAmount
                      : invoice.igstAmount
                  )}
                </td>
                <td className="tnum whitespace-nowrap px-3 py-2 text-right">
                  {formatCurrency(itemsInclGst)}
                </td>
              </tr>
            </tfoot>
          </table>
        </section>

        {/* 4. Words + Totals */}
        <section className="grid grid-cols-1 border-b border-neutral-900 md:grid-cols-12">
          <div className="flex flex-col justify-between gap-4 border-b border-neutral-900 p-5 md:col-span-7 md:border-b-0 md:border-r">
            <div className="border border-neutral-300 bg-neutral-50 p-3">
              <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                Amount Chargeable (in words)
              </div>
              <div className="mt-1 text-xs font-bold text-neutral-950">
                {amountInWordsInr(invoice.grandTotal)}
              </div>
            </div>
            <p className="text-[11px] leading-relaxed text-neutral-600">
              Declaration: We declare that this invoice shows the actual price of the goods described and that all particulars are true and correct.
            </p>
          </div>

          <div className="flex flex-col justify-between bg-neutral-50/40 md:col-span-5">
            <div className="space-y-2 p-5 text-xs">
              <div className="flex justify-between">
                <span className="font-medium text-neutral-600">Taxable Subtotal</span>
                <span className="tnum font-semibold text-neutral-950">
                  {formatCurrency(invoice.subtotal)}
                </span>
              </div>
              {isIntraState ? (
                <>
                  <div className="flex justify-between">
                    <span className="font-medium text-neutral-600">CGST (Haryana 06)</span>
                    <span className="tnum font-semibold text-neutral-900">
                      {formatCurrency(invoice.cgstAmount)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-medium text-neutral-600">SGST (Haryana 06)</span>
                    <span className="tnum font-semibold text-neutral-900">
                      {formatCurrency(invoice.sgstAmount)}
                    </span>
                  </div>
                </>
              ) : (
                <div className="flex justify-between">
                  <span className="font-medium text-neutral-600">IGST (Inter-State)</span>
                  <span className="tnum font-semibold text-neutral-900">
                    {formatCurrency(invoice.igstAmount)}
                  </span>
                </div>
              )}
              <div className="flex justify-between border-t border-neutral-200 pt-2">
                <span className="font-medium text-neutral-600">Freight / Shipping</span>
                <span className="tnum font-semibold text-neutral-900">
                  {formatCurrency(invoice.shippingCost)}
                </span>
              </div>
            </div>

            <div className="print-exact flex items-center justify-between gap-4 border-t-2 border-[#DC2626] bg-neutral-950 px-5 py-3.5 text-white">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider">
                  Grand Total
                </div>
                <div className="text-[10px] text-neutral-300">
                  Inclusive of all taxes
                </div>
              </div>
              <div className="tnum text-lg font-bold">
                {formatCurrency(invoice.grandTotal)}
              </div>
            </div>
          </div>
        </section>

        {/* 5. Footer */}
        <footer className="grid grid-cols-1 md:grid-cols-12">
          <div className="flex flex-col justify-end border-b border-neutral-900 p-5 md:col-span-7 md:border-b-0 md:border-r">
            <p className="text-[11px] font-semibold text-neutral-800">
              Subject to Yamunanagar (Haryana) Jurisdiction. Computer-generated Tax Invoice.
            </p>
          </div>
          <div className="flex min-h-[100px] flex-col items-end justify-between p-5 text-right md:col-span-5">
            <div className="text-xs font-bold uppercase text-neutral-950">
              For {company.displayName}
            </div>
            <div className="border-t border-neutral-400 px-2 pt-1 text-xs font-semibold text-neutral-800">
              Authorized Signatory
            </div>
          </div>
        </footer>
      </article>
    </div>
  );
}
