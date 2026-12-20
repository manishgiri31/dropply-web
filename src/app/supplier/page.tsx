"use client";

import React, { useEffect, useState } from "react";
import {
  Truck,
  Package,
  Warehouse as WarehouseIcon,
  Wallet,
  Plus,
  ExternalLink,
} from "lucide-react";
import { PortalSidebar, type PortalNavItem } from "@/components/layout/portal-sidebar";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard, StatGrid } from "@/components/ui/stat-card";
import { DataTable, type DataTableRow } from "@/components/ui/data-table";
import { StatusBadge } from "@/components/ui/status-badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input, Select } from "@/components/ui/field";
import { toast } from "@/components/ui/toast";
import { formatCurrency, formatDate } from "@/lib/utils";

interface Category {
  id: string;
  name: string;
  hsnDefault: string | null;
}

interface SubOrder {
  id: string;
  subOrderNumber: string;
  status: string;
  supplierPayable: number;
  waybill: string | null;
  courierName: string | null;
  trackingUrl: string | null;
  order: {
    orderNumber: string;
    shippingCity: string;
    shippingState: string;
    shippingPincode: string;
  };
  items: Array<{
    id: string;
    productName: string;
    packLabel: string;
    packsQty: number;
  }>;
}

interface Warehouse {
  id: string;
  delhiveryName: string;
  contactName: string;
  addressLine1: string;
  city: string;
  state: string;
  pincode: string;
  isActive: boolean;
}

interface LedgerEntry {
  id: string;
  type: string;
  amount: number;
  balanceAfter: number;
  note: string | null;
  createdAt: string;
}

interface SupplierProduct {
  id: string;
  sku: string;
  name: string;
  hsnCode: string;
  gstRate: number;
  variants: Array<{
    id: string;
    variantSku: string;
    packLabel: string;
    supplierPrice: number;
    baseBuyerPrice: number;
    stockPacks: number;
  }>;
}

export default function SupplierPortalPage() {
  const [tab, setTab] = useState<"orders" | "products" | "warehouse" | "ledger">(
    "orders"
  );
  const [supplierName, setSupplierName] = useState("Supplier Workspace");
  const [supplierCode, setSupplierCode] = useState("");
  const [supplierStatus, setSupplierStatus] = useState("PENDING");
  const [subOrders, setSubOrders] = useState<SubOrder[]>([]);
  const [ledger, setLedger] = useState<LedgerEntry[]>([]);
  const [balance, setBalance] = useState(0);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [products, setProducts] = useState<SupplierProduct[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [dispatchingId, setDispatchingId] = useState<string | null>(null);

  const [whForm, setWhForm] = useState({
    contactName: "",
    phone: "",
    addressLine1: "",
    city: "Yamunanagar",
    state: "Haryana",
    pincode: "135001",
  });

  const [prodForm, setProdForm] = useState({
    categoryId: "",
    sku: "",
    name: "",
    hsnCode: "8302",
    gstRate: 18,
    material: "SS304",
    finish: "Satin",
    variantSku: "",
    packLabel: "Box of 20 Pcs",
    unitsPerPack: 20,
    moqPacks: 1,
    supplierPrice: 450,
    weightGrams: 1200,
    stockPacks: 50,
  });

  async function refreshAll() {
    setLoading(true);
    try {
      const [meRes, subRes, whRes, prodRes, catRes] = await Promise.all([
        fetch("/api/auth/me"),
        fetch("/api/supplier/sub-orders"),
        fetch("/api/supplier/warehouse"),
        fetch("/api/supplier/products"),
        fetch("/api/categories"),
      ]);

      if (meRes.ok) {
        const me = await meRes.json();
        if (me.user?.supplierProfile) {
          setSupplierName(me.user.supplierProfile.firmName);
          setSupplierCode(me.user.supplierProfile.supplierCode);
        }
      }
      if (subRes.ok) {
        const d = await subRes.json();
        setSubOrders(d.subOrders ?? []);
        setLedger(d.ledgerEntries ?? []);
        setBalance(d.currentBalance ?? 0);
        setSupplierStatus(d.supplierStatus ?? "PENDING");
      }
      if (whRes.ok) {
        const d = await whRes.json();
        setWarehouses(d.warehouses ?? []);
      }
      if (prodRes.ok) {
        const d = await prodRes.json();
        setProducts(d.products ?? []);
      }
      if (catRes.ok) {
        const d = await catRes.json();
        const cats = d.categories ?? [];
        setCategories(cats);
        if (cats[0] && !prodForm.categoryId) {
          setProdForm((p) => ({
            ...p,
            categoryId: cats[0].id,
            hsnCode: cats[0].hsnDefault || "8302",
          }));
        }
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refreshAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function dispatchSubOrder(id: string) {
    setDispatchingId(id);
    try {
      const res = await fetch(`/api/supplier/sub-orders/${id}/dispatch`, {
        method: "POST",
      });
      const d = await res.json();
      if (!res.ok) {
        toast.error("Dispatch failed", d.error || "Check Shiprocket credentials.");
      } else {
        toast.success(
          "Shiprocket AWB Generated",
          `Manifested with Waybill ${d.subOrder.waybill || "Assigned"}`
        );
        refreshAll();
      }
    } finally {
      setDispatchingId(null);
    }
  }

  async function createWarehouse(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/supplier/warehouse", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(whForm),
    });
    const d = await res.json();
    if (!res.ok) {
      toast.error("Warehouse failed", d.error || "Could not register location.");
    } else {
      toast.success(
        "Warehouse registered",
        `Shiprocket Pickup Code: ${d.warehouse.delhiveryName}`
      );
      refreshAll();
    }
  }

  async function createProduct(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/supplier/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        categoryId: prodForm.categoryId,
        sku: prodForm.sku,
        name: prodForm.name,
        hsnCode: prodForm.hsnCode,
        gstRate: Number(prodForm.gstRate),
        material: prodForm.material,
        finish: prodForm.finish,
        variants: [
          {
            variantSku: prodForm.variantSku || `${prodForm.sku}-BOX`,
            packLabel: prodForm.packLabel,
            unitsPerPack: Number(prodForm.unitsPerPack),
            moqPacks: Number(prodForm.moqPacks),
            supplierPrice: Number(prodForm.supplierPrice),
            weightGrams: Number(prodForm.weightGrams),
            stockPacks: Number(prodForm.stockPacks),
          },
        ],
      }),
    });
    const d = await res.json();
    if (!res.ok) {
      toast.error("Listing failed", d.error || "Could not publish product.");
    } else {
      toast.success("SKU Listed", `${d.product.name} added with Dropply slab pricing.`);
      refreshAll();
    }
  }

  async function updateVariantStock(productId: string, variantId: string, stockPacks: number) {
    const res = await fetch(
      `/api/supplier/products/${productId}/variants/${variantId}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stockPacks }),
      }
    );
    if (res.ok) {
      toast.success("Stock updated", `Set stock to ${stockPacks} boxes.`);
      refreshAll();
    }
  }

  const pendingDispatchCount = subOrders.filter((s) =>
    ["PENDING_PACKING", "READY_TO_DISPATCH"].includes(s.status)
  ).length;

  const navItems: PortalNavItem[] = [
    { key: "orders", label: "Sub-Orders & Dispatch", icon: Truck, badge: pendingDispatchCount },
    { key: "products", label: "Catalog & Box Stock", icon: Package, badge: products.length },
    { key: "warehouse", label: "Pickup Warehouse", icon: WarehouseIcon, badge: warehouses.length },
    { key: "ledger", label: "Settlement Ledger", icon: Wallet },
  ];

  const subOrderRows: DataTableRow[] = subOrders.map((sub) => ({
    id: sub.id,
    cells: {
      subOrderNumber: (
        <div>
          <span className="font-mono text-xs font-semibold text-mx-black">
            {sub.subOrderNumber}
          </span>
          <div className="text-[11px] text-[var(--muted)]">
            {sub.items.map((i) => `${i.productName} × ${i.packsQty}`).join(", ")}
          </div>
        </div>
      ),
      destination: (
        <span className="text-xs text-mx-black">
          {sub.order.shippingCity}, {sub.order.shippingState} – {sub.order.shippingPincode}
        </span>
      ),
      status: <StatusBadge domain="fulfillment" value={sub.status} />,
      awb: sub.waybill ? (
        <div className="font-mono text-xs">
          <div className="font-semibold text-mx-black">{sub.waybill}</div>
          <div className="text-[11px] text-[var(--muted)]">{sub.courierName}</div>
        </div>
      ) : (
        <span className="text-xs text-[var(--muted)]">—</span>
      ),
      payable: (
        <span className="tnum font-semibold text-mx-black">
          {formatCurrency(sub.supplierPayable)}
        </span>
      ),
    },
    actions: (
      <div className="flex items-center justify-end gap-2">
        {(sub.status === "PENDING_PACKING" || sub.status === "READY_TO_DISPATCH") && (
          <Button
            variant="brand"
            size="xs"
            loading={dispatchingId === sub.id}
            onClick={() => dispatchSubOrder(sub.id)}
          >
            Dispatch AWB
          </Button>
        )}
        {sub.trackingUrl && (
          <a
            href={sub.trackingUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 rounded-sm border border-[var(--line)] px-2.5 py-1 text-12 font-semibold text-mx-black hover:border-mx-black"
          >
            Track <ExternalLink size={11} />
          </a>
        )}
      </div>
    ),
  }));

  const ledgerRows: DataTableRow[] = ledger.map((e) => ({
    id: e.id,
    cells: {
      date: <span className="text-xs">{formatDate(e.createdAt)}</span>,
      type: <StatusBadge domain="ledger" value={e.type} />,
      note: <span className="text-xs text-[var(--muted)]">{e.note || "—"}</span>,
      amount: <span className="tnum font-semibold">{formatCurrency(e.amount)}</span>,
      balance: <span className="tnum font-semibold">{formatCurrency(e.balanceAfter)}</span>,
    },
  }));

  return (
    <div className="mx-seller min-h-screen bg-[#F5F5F7]">
      <PortalSidebar
        portalTitle="Supplier Portal"
        roleLabel="Supplier"
        userName={supplierName}
        userSub={supplierCode}
        items={navItems}
        activeKey={tab}
        onSelect={(k) => setTab(k as typeof tab)}
      />

      <main className="md:ml-64 px-4 py-8 md:px-8">
        <PageHeader
          eyebrow="FACTORY & STOCKIST PORTAL"
          title={supplierName}
          description={
            <span className="flex items-center gap-2 text-xs">
              <span>Supplier Code: {supplierCode || "—"}</span>
              <span>·</span>
              <StatusBadge domain="account" value={supplierStatus} />
            </span>
          }
        />

        <StatGrid className="mb-8">
          <StatCard
            label="Pending Dispatch"
            value={pendingDispatchCount}
            icon={Truck}
            tone={pendingDispatchCount > 0 ? "warn" : "neutral"}
          />
          <StatCard
            label="Total Sub-Orders"
            value={subOrders.length}
            icon={Package}
            tone="info"
          />
          <StatCard
            label="Active Warehouses"
            value={warehouses.filter((w) => w.isActive).length}
            icon={WarehouseIcon}
            tone="ok"
          />
          <StatCard
            label="Payable Ledger Balance"
            value={formatCurrency(balance)}
            icon={Wallet}
            tone="ok"
          />
        </StatGrid>

        {tab === "orders" && (
          <DataTable
            loading={loading}
            caption="Supplier dropship sub-orders"
            columns={[
              { key: "subOrderNumber", header: "Sub-Order & Cartons" },
              { key: "destination", header: "Ship To", hideBelow: "md" },
              { key: "status", header: "Fulfillment" },
              { key: "awb", header: "AWB / Courier", hideBelow: "lg" },
              { key: "payable", header: "Payable", align: "right", numeric: true },
            ]}
            rows={subOrderRows}
          />
        )}

        {tab === "warehouse" && (
          <div className="grid gap-6 lg:grid-cols-2">
            <Card pad="lg">
              <h2 className="text-base font-semibold text-mx-black">
                Register Shiprocket Pickup Warehouse
              </h2>
              <p className="mt-1 text-xs text-[var(--muted)]">
                Registers permanent pickup code <span className="font-mono">{supplierCode || "SUP"}-PINCODE</span>.
              </p>

              <form onSubmit={createWarehouse} className="mt-4 space-y-3">
                <Field label="Contact Person" name="contactName" required>
                  <Input
                    required
                    value={whForm.contactName}
                    onChange={(e) => setWhForm({ ...whForm, contactName: e.target.value })}
                  />
                </Field>
                <Field label="10-digit Mobile" name="phone" required>
                  <Input
                    required
                    value={whForm.phone}
                    onChange={(e) => setWhForm({ ...whForm, phone: e.target.value })}
                  />
                </Field>
                <Field label="Godown / Factory Address" name="addressLine1" required>
                  <Input
                    required
                    value={whForm.addressLine1}
                    onChange={(e) => setWhForm({ ...whForm, addressLine1: e.target.value })}
                  />
                </Field>
                <div className="grid grid-cols-3 gap-2">
                  <Field label="City" name="city" required>
                    <Input
                      required
                      value={whForm.city}
                      onChange={(e) => setWhForm({ ...whForm, city: e.target.value })}
                    />
                  </Field>
                  <Field label="State" name="state" required>
                    <Input
                      required
                      value={whForm.state}
                      onChange={(e) => setWhForm({ ...whForm, state: e.target.value })}
                    />
                  </Field>
                  <Field label="Pincode" name="pincode" required>
                    <Input
                      required
                      className="font-mono"
                      value={whForm.pincode}
                      onChange={(e) => setWhForm({ ...whForm, pincode: e.target.value })}
                    />
                  </Field>
                </div>
                <Button type="submit" variant="brand" block className="mt-2 rounded-sm">
                  Register Pickup Location
                </Button>
              </form>
            </Card>

            <div className="space-y-3">
              {warehouses.map((wh) => (
                <Card key={wh.id} pad="md">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-sm font-semibold text-mx-black">
                      {wh.delhiveryName}
                    </span>
                    <StatusBadge
                      domain="warehouse"
                      value={wh.isActive ? "ACTIVE" : "INACTIVE"}
                    />
                  </div>
                  <p className="mt-1.5 text-xs text-[var(--muted)]">
                    {wh.contactName} · {wh.addressLine1}, {wh.city}, {wh.state} –{" "}
                    {wh.pincode}
                  </p>
                </Card>
              ))}
            </div>
          </div>
        )}

        {tab === "products" && (
          <div className="grid gap-6 lg:grid-cols-12">
            <Card pad="lg" className="lg:col-span-5">
              <h2 className="flex items-center gap-2 text-base font-semibold text-mx-black">
                <Plus size={16} className="text-mx-red" />
                Add Wholesale SKU &amp; Box Variant
              </h2>
              <form onSubmit={createProduct} className="mt-4 space-y-3">
                <Field label="HSN Category" name="categoryId" required>
                  <Select
                    value={prodForm.categoryId}
                    onChange={(e) => {
                      const cat = categories.find((c) => c.id === e.target.value);
                      setProdForm({
                        ...prodForm,
                        categoryId: e.target.value,
                        hsnCode: cat?.hsnDefault || prodForm.hsnCode,
                      });
                    }}
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.hsnDefault})
                      </option>
                    ))}
                  </Select>
                </Field>
                <div className="grid grid-cols-2 gap-2">
                  <Field label="Master SKU" name="sku" required>
                    <Input
                      required
                      className="font-mono"
                      placeholder="HNG-SS304"
                      value={prodForm.sku}
                      onChange={(e) => setProdForm({ ...prodForm, sku: e.target.value })}
                    />
                  </Field>
                  <Field label="HSN Code" name="hsnCode" required>
                    <Input
                      required
                      className="font-mono"
                      value={prodForm.hsnCode}
                      onChange={(e) => setProdForm({ ...prodForm, hsnCode: e.target.value })}
                    />
                  </Field>
                </div>
                <Field label="Product Title" name="name" required>
                  <Input
                    required
                    placeholder="SS304 Soft-Close Hydraulic Hinge"
                    value={prodForm.name}
                    onChange={(e) => setProdForm({ ...prodForm, name: e.target.value })}
                  />
                </Field>
                <Field label="Box / Carton Label" name="packLabel" required>
                  <Input
                    required
                    value={prodForm.packLabel}
                    onChange={(e) => setProdForm({ ...prodForm, packLabel: e.target.value })}
                  />
                </Field>
                <div className="grid grid-cols-3 gap-2">
                  <Field label="Ex-GST Cost (₹)" name="supplierPrice" required>
                    <Input
                      type="number"
                      required
                      value={prodForm.supplierPrice}
                      onChange={(e) =>
                        setProdForm({ ...prodForm, supplierPrice: Number(e.target.value) })
                      }
                    />
                  </Field>
                  <Field label="Weight (g)" name="weightGrams" required>
                    <Input
                      type="number"
                      required
                      value={prodForm.weightGrams}
                      onChange={(e) =>
                        setProdForm({ ...prodForm, weightGrams: Number(e.target.value) })
                      }
                    />
                  </Field>
                  <Field label="Stock Boxes" name="stockPacks" required>
                    <Input
                      type="number"
                      required
                      value={prodForm.stockPacks}
                      onChange={(e) =>
                        setProdForm({ ...prodForm, stockPacks: Number(e.target.value) })
                      }
                    />
                  </Field>
                </div>
                <Button type="submit" variant="brand" block className="rounded-sm">
                  Publish SKU with Dropply Margin Slabs
                </Button>
              </form>
            </Card>

            <div className="space-y-3 lg:col-span-7">
              {products.map((p) => (
                <Card key={p.id} pad="md">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-mx-black">{p.name}</span>
                    <span className="font-mono text-xs text-[var(--muted)]">
                      {p.sku} · HSN {p.hsnCode} · {p.gstRate}% GST
                    </span>
                  </div>
                  <div className="mt-3 space-y-2">
                    {p.variants.map((v) => (
                      <div
                        key={v.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-sm border border-[var(--border-subtle)] bg-[#FAFAFB] px-3 py-2 text-xs"
                      >
                        <div>
                          <span className="font-semibold text-mx-black">
                            {v.packLabel}
                          </span>
                          <span className="ml-2 font-mono text-[var(--muted)]">
                            {v.variantSku}
                          </span>
                        </div>
                        <div className="flex items-center gap-3 tnum">
                          <span>Your Cost: {formatCurrency(v.supplierPrice)}</span>
                          <span>Buyer Base: {formatCurrency(v.baseBuyerPrice)}</span>
                          <Button
                            variant="secondary"
                            size="xs"
                            onClick={() =>
                              updateVariantStock(p.id, v.id, v.stockPacks + 10)
                            }
                          >
                            Stock: {v.stockPacks} (+10)
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}

        {tab === "ledger" && (
          <DataTable
            loading={loading}
            caption="Supplier payout ledger"
            columns={[
              { key: "date", header: "Date" },
              { key: "type", header: "Entry Type" },
              { key: "note", header: "Reference" },
              { key: "amount", header: "Amount", align: "right", numeric: true },
              { key: "balance", header: "Balance After", align: "right", numeric: true },
            ]}
            rows={ledgerRows}
          />
        )}
      </main>
    </div>
  );
}
