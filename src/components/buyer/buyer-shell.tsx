"use client";

import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  ShoppingCart,
  CreditCard,
  ClipboardList,
  FileText,
  FolderCheck,
  UserCircle2,
  PackageSearch,
} from "lucide-react";
import { PortalSidebar, type PortalNavItem } from "@/components/layout/portal-sidebar";

export function BuyerShell({
  activeKey,
  children,
}: {
  activeKey: string;
  children: React.ReactNode;
}) {
  const [firmName, setFirmName] = useState("B2B Buyer");
  const [gstInfo, setGstInfo] = useState<string>("");

  useEffect(() => {
    fetch("/api/buyer/account")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.buyer) {
          setFirmName(d.buyer.firmName);
          setGstInfo(
            d.buyer.gstNumber
              ? `${d.buyer.gstNumber} (${d.buyer.gstVerified ? "Verified" : "Pending"})`
              : `State ${d.buyer.stateCode}`
          );
        }
      })
      .catch(() => {});
  }, []);

  const navItems: PortalNavItem[] = [
    { key: "dashboard", label: "Dashboard", icon: LayoutDashboard, href: "/buyer/dashboard" },
    { key: "catalog", label: "Browse Catalog", icon: PackageSearch, href: "/products" },
    { key: "cart", label: "Cart", icon: ShoppingCart, href: "/buyer/cart" },
    { key: "checkout", label: "Checkout", icon: CreditCard, href: "/buyer/checkout" },
    { key: "orders", label: "Orders & Tracking", icon: ClipboardList, href: "/buyer/orders" },
    { key: "invoices", label: "GST Invoices", icon: FileText, href: "/buyer/invoices" },
    { key: "documents", label: "KYC Documents", icon: FolderCheck, href: "/buyer/documents" },
    { key: "profile", label: "Firm Profile & Sessions", icon: UserCircle2, href: "/buyer/profile" },
  ];

  return (
    <div className="min-h-screen bg-[var(--paper)] md:flex">
      <PortalSidebar
        portalTitle="Buyer Portal"
        roleLabel="B2B TRADE BUYER"
        userName={firmName}
        userSub={gstInfo}
        items={navItems}
        activeKey={activeKey}
      />
      <main className="min-w-0 flex-1 px-4 pb-6 pt-16 md:px-8 md:py-8">
        {children}
      </main>
    </div>
  );
}
