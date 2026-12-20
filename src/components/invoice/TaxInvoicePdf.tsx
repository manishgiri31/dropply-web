"use client";

import React from "react";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { FileDown } from "lucide-react";
import { amountInWordsInr } from "@/lib/tax/amount-in-words";
import { getCompanySellerInfo } from "@/lib/tax/seller-config";
import { roundToPaise } from "@/lib/pricing/round";

export interface TaxInvoiceItem {
  productName: string;
  packLabel: string;
  hsnCode: string;
  packsQty: number;
  buyerUnitPrice: number;
  gstRate: number;
  lineSubtotal: number;
  lineGstAmount: number;
  lineTotal: number;
}

export interface TaxInvoiceData {
  invoiceNumber: string;
  issuedAt: string;
  orderNumber: string;
  sellerGstin: string;
  buyerFirmName: string;
  buyerGstin: string | null;
  shippingAddress: string;
  shippingCity: string;
  shippingState: string;
  shippingPincode: string;
  placeOfSupply: string;
  subtotal: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  shippingCost: number;
  grandTotal: number;
  items: TaxInvoiceItem[];
}

export function generateTaxInvoicePdf(invoice: TaxInvoiceData) {
  const company = getCompanySellerInfo();
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const isIntraState = invoice.placeOfSupply === company.stateCode;

  // Header
  doc.setFontSize(16);
  doc.setFont("helvetica", "bold");
  doc.text("TAX INVOICE", 105, 16, { align: "center" });

  doc.setFontSize(11);
  doc.text(company.displayName, 14, 26);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text(company.address, 14, 31, { maxWidth: 115 });
  doc.text(
    `GSTIN: ${invoice.sellerGstin} | State: ${company.stateName} (${company.stateCode})`,
    14,
    36
  );

  doc.setFont("helvetica", "bold");
  doc.text(`Invoice No: ${invoice.invoiceNumber}`, 196, 26, { align: "right" });
  doc.setFont("helvetica", "normal");
  doc.text(`Order No: ${invoice.orderNumber}`, 196, 31, { align: "right" });
  doc.text(
    `Date: ${new Date(invoice.issuedAt).toLocaleDateString("en-IN")}`,
    196,
    36,
    { align: "right" }
  );

  doc.line(14, 41, 196, 41);

  // Buyer Block
  doc.setFont("helvetica", "bold");
  doc.text("Bill To / Ship To:", 14, 48);
  doc.setFont("helvetica", "normal");
  doc.text(invoice.buyerFirmName, 14, 53);
  doc.text(
    `${invoice.shippingAddress}, ${invoice.shippingCity}, ${invoice.shippingState} - ${invoice.shippingPincode}`,
    14,
    58,
    { maxWidth: 115 }
  );
  doc.text(
    `Buyer GSTIN: ${invoice.buyerGstin ? invoice.buyerGstin : "Unregistered / Unverified (B2C/URD)"}`,
    14,
    66
  );
  doc.text(`Place of Supply: State Code ${invoice.placeOfSupply}`, 196, 53, {
    align: "right",
  });

  // Items Table
  const rows = invoice.items.map((item, idx) => [
    String(idx + 1),
    `${item.productName}\n(${item.packLabel})`,
    item.hsnCode,
    String(item.packsQty),
    item.buyerUnitPrice.toFixed(2),
    item.lineSubtotal.toFixed(2),
    `${item.gstRate}%`,
    item.lineGstAmount.toFixed(2),
    item.lineTotal.toFixed(2),
  ]);

  autoTable(doc, {
    startY: 72,
    head: [
      [
        "#",
        "Item & Pack",
        "HSN",
        "Boxes",
        "Rate",
        "Taxable",
        "GST%",
        "GST Amt",
        "Total",
      ],
    ],
    body: rows,
    styles: { fontSize: 8, cellPadding: 2 },
    headStyles: { fillColor: [15, 23, 42] },
  });

  const finalY =
    (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable
      ?.finalY ?? 140;

  // HSN Summary aggregation
  const hsnMap = new Map<
    string,
    { taxable: number; gstRate: number; gstAmt: number }
  >();
  for (const item of invoice.items) {
    const prev = hsnMap.get(item.hsnCode) ?? {
      taxable: 0,
      gstRate: item.gstRate,
      gstAmt: 0,
    };
    prev.taxable = roundToPaise(prev.taxable + item.lineSubtotal);
    prev.gstAmt = roundToPaise(prev.gstAmt + item.lineGstAmount);
    hsnMap.set(item.hsnCode, prev);
  }

  const hsnRows = Array.from(hsnMap.entries()).map(([hsn, v]) => {
    const cgst = isIntraState ? roundToPaise(v.gstAmt / 2) : 0;
    const sgst = isIntraState ? roundToPaise(v.gstAmt - cgst) : 0;
    const igst = isIntraState ? 0 : v.gstAmt;
    return [
      hsn,
      v.taxable.toFixed(2),
      `${v.gstRate}%`,
      cgst.toFixed(2),
      sgst.toFixed(2),
      igst.toFixed(2),
    ];
  });

  autoTable(doc, {
    startY: finalY + 6,
    head: [["HSN", "Taxable Value", "Rate", "CGST", "SGST", "IGST"]],
    body: hsnRows,
    styles: { fontSize: 8, cellPadding: 2 },
    headStyles: { fillColor: [71, 85, 105] },
    tableWidth: 115,
  });

  const summaryY = finalY + 8;
  doc.setFontSize(9);
  doc.text(`Taxable Subtotal: INR ${invoice.subtotal.toFixed(2)}`, 196, summaryY, {
    align: "right",
  });
  if (isIntraState) {
    doc.text(`CGST (Haryana): INR ${invoice.cgstAmount.toFixed(2)}`, 196, summaryY + 5, {
      align: "right",
    });
    doc.text(`SGST (Haryana): INR ${invoice.sgstAmount.toFixed(2)}`, 196, summaryY + 10, {
      align: "right",
    });
  } else {
    doc.text(`IGST (Inter-State): INR ${invoice.igstAmount.toFixed(2)}`, 196, summaryY + 5, {
      align: "right",
    });
  }
  doc.text(`Freight / Shipping: INR ${invoice.shippingCost.toFixed(2)}`, 196, summaryY + 15, {
    align: "right",
  });
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text(`Grand Total: INR ${invoice.grandTotal.toFixed(2)}`, 196, summaryY + 22, {
    align: "right",
  });

  const footerY = Math.max(
    summaryY + 32,
    ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable
      ?.finalY ?? summaryY + 32) + 10
  );

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.text(
    `Amount in Words: ${amountInWordsInr(invoice.grandTotal)}`,
    14,
    footerY
  );
  doc.text(
    `This is a computer-generated GST Tax Invoice issued by ${company.displayName}.`,
    14,
    footerY + 8
  );

  doc.save(`${invoice.invoiceNumber.replace(/\//g, "-")}.pdf`);
}

export function DownloadTaxInvoiceButton({
  invoice,
  label = "Download GST Invoice (PDF)",
}: {
  invoice: TaxInvoiceData;
  label?: string;
}) {
  return (
    <button
      type="button"
      onClick={() => generateTaxInvoicePdf(invoice)}
      className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
    >
      <FileDown className="h-3.5 w-3.5" />
      {label}
    </button>
  );
}
