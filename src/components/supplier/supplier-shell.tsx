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
  BarChart3,
  Bell,
  LifeBuoy,
  RotateCcw,
  Star,
  FileCheck2,
  Layers,
  Tag,
  MapPin,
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
    { key: "documents", label: "Documents & Compliance", icon: FileCheck2, href: "/supplier/documents" },
    { key: "products", label: "Carton Catalog", icon: Boxes, href: "/supplier/products" },
    { key: "inventory", label: "Inventory & Stock", icon: Layers, href: "/supplier/inventory" },
    { key: "promotions", label: "Promotions & Offers", icon: Tag, href: "/supplier/promotions" },
    { key: "orders", label: "Dispatch Sub-Orders", icon: Truck, href: "/supplier/orders" },
    { key: "returns", label: "Returns & Disputes", icon: RotateCcw, href: "/supplier/returns" },
    { key: "warehouse", label: "Pickup Warehouse", icon: Warehouse, href: "/supplier/warehouse" },
    { key: "shipping", label: "Shipping & Delivery", icon: MapPin, href: "/supplier/shipping" },
    { key: "payments", label: "Ledger & Payouts", icon: IndianRupee, href: "/supplier/payments" },
    { key: "analytics", label: "Analytics & Insights", icon: BarChart3, href: "/supplier/analytics" },
    { key: "notifications", label: "Notifications", icon: Bell, href: "/supplier/notifications" },
    { key: "reviews", label: "Reviews & Feedback", icon: Star, href: "/supplier/reviews" },
    { key: "support", label: "Help & Support", icon: LifeBuoy, href: "/supplier/support" },
    { key: "profile", label: "Bank & Profile", icon: UserCog, href: "/supplier/profile" },
  ];

  return (
    <div className="min-h-screen bg-[var(--paper)] md:flex">
      <PortalSidebar
        portalTitle="Supplier Portal"
        roleLabel="VERIFIED MANUFACTURER"
        userName={firmName}
        userSub={subLabel}
        items={navItems}
        activeKey={activeKey}
      />
      <main className="min-w-0 flex-1 px-4 pb-6 pt-16 md:px-8 md:py-8">
        {children}
      </main>
    </div>
  );
}
