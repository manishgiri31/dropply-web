"use client";

import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  Boxes,
  Truck,
  Warehouse,
  IndianRupee,
  ClipboardCheck,
  UserCog,
} from "lucide-react";
import { PortalSidebar, type PortalNavItem } from "@/components/layout/portal-sidebar";

export function SupplierShell({
  activeKey,
  children,
}: {
  activeKey: string;
  children: React.ReactNode;
}) {
  const [firmName, setFirmName] = useState("Supplier Partner");
  const [subLabel, setSubLabel] = useState("DROPPING FACTORY");

  useEffect(() => {
    fetch("/api/supplier/profile")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.supplier) {
          setFirmName(d.supplier.firmName);
          setSubLabel(`${d.supplier.supplierCode} · GST ${d.supplier.gstNumber}`);
        }
      })
      .catch(() => {});
  }, []);

  const navItems: PortalNavItem[] = [
    { key: "dashboard", label: "Overview", icon: LayoutDashboard, href: "/supplier/dashboard" },
    { key: "onboarding", label: "KYC Onboarding", icon: ClipboardCheck, href: "/supplier/onboarding" },
    { key: "products", label: "Carton Catalog", icon: Boxes, href: "/supplier/products" },
    { key: "orders", label: "Dispatch Sub-Orders", icon: Truck, href: "/supplier/orders" },
    { key: "warehouse", label: "Pickup Warehouse", icon: Warehouse, href: "/supplier/warehouse" },
    { key: "payments", label: "Ledger & Payouts", icon: IndianRupee, href: "/supplier/payments" },
    { key: "profile", label: "Bank & Profile", icon: UserCog, href: "/supplier/profile" },
  ];

  return (
    <div className="min-h-screen bg-[var(--paper)] lg:flex">
      <PortalSidebar
        portalTitle="Supplier Portal"
        roleLabel="VERIFIED MANUFACTURER"
        userName={firmName}
        userSub={subLabel}
        items={navItems}
        activeKey={activeKey}
      />
      <main className="min-w-0 flex-1 px-4 py-6 bp-md:px-8 bp-md:py-8">
        {children}
      </main>
    </div>
  );
}
