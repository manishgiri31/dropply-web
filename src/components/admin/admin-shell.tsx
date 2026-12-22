"use client";

import {
  LayoutDashboard,
  Package,
  Upload,
  FolderTree,
  Gift,
  Users,
  Kanban,
  FileSpreadsheet,
  ShoppingBag,
  ClipboardCheck,
  RotateCcw,
  Star,
  UserCheck,
  Settings,
} from "lucide-react";
import { PortalSidebar, type PortalNavItem } from "@/components/layout/portal-sidebar";

export function AdminShell({
  activeKey,
  children,
}: {
  activeKey: string;
  children: React.ReactNode;
}) {
  const navItems: PortalNavItem[] = [
    { key: "dashboard", label: "Dashboard", icon: LayoutDashboard, href: "/admin/dashboard" },
    { key: "console", label: "Orders, UPI & Payouts", icon: ShoppingBag, href: "/admin" },
    { key: "products", label: "Catalog SKUs", icon: Package, href: "/admin/products" },
    { key: "import", label: "Bulk Excel Import", icon: Upload, href: "/admin/products/import" },
    { key: "categories", label: "HSN Categories", icon: FolderTree, href: "/admin/categories" },
    { key: "schemes", label: "GST Benefit Schemes", icon: Gift, href: "/admin/schemes" },
    { key: "leads", label: "CRM Leads", icon: Users, href: "/admin/crm/leads" },
    { key: "pipeline", label: "Sales Pipeline", icon: Kanban, href: "/admin/crm/pipeline" },
    { key: "pr", label: "Purchase Requests", icon: FileSpreadsheet, href: "/admin/procurement/requests" },
    { key: "po", label: "Purchase Orders", icon: ShoppingBag, href: "/admin/procurement/purchase-orders" },
    { key: "grn", label: "Goods Receipt (GRN)", icon: ClipboardCheck, href: "/admin/procurement/grn" },
    { key: "refunds", label: "Cancellations & Refunds", icon: RotateCcw, href: "/admin/refunds" },
    { key: "reviews", label: "Product Reviews", icon: Star, href: "/admin/reviews" },
    { key: "staff", label: "Staff & Permissions", icon: UserCheck, href: "/admin/staff" },
    { key: "settings", label: "Settings & Policy", icon: Settings, href: "/admin/settings" },
  ];

  return (
    <div className="min-h-screen bg-[var(--paper)] md:flex">
      <PortalSidebar
        portalTitle="Admin Console"
        roleLabel="SUPER ADMIN DESK"
        userName="Dropply Control Desk"
        userSub="Yamunanagar HQ · Haryana 06"
        items={navItems}
        activeKey={activeKey}
      />
      <main className="min-w-0 flex-1 px-4 pb-6 pt-16 md:px-8 md:py-8">
        {children}
      </main>
    </div>
  );
}
