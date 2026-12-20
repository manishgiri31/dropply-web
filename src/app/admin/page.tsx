"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ShoppingBag,
  Package,
  FolderTree,
  Users,
  MessageSquare,
  Settings,
  CheckCircle2,
  XCircle,
  Truck,
  Upload,
  Plus,
  ExternalLink,
} from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Input, Textarea } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Label } from "@/components/ui/field";
import { StatusBadge } from "@/components/ui/status-badge";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import { formatCurrency, formatDate } from "@/lib/utils";

type Tab = "orders" | "products" | "categories" | "customers" | "enquiries" | "settings";

interface OrderRow {
  id: string;
  orderNumber: string;
  status: string;
  paymentMode: string;
  paymentStatus: string;
  grandTotal: number;
  amountDue: number;
  createdAt: string;
  buyer: { firmName: string; gstNumber: string | null; gstVerified: boolean };
  payments: Array<{
    id: string;
    provider: string;
    utrNumber: string | null;
    screenshotKey: string | null;
    amount: number;
    status: string;
  }>;
  subOrders: Array<{
    id: string;
    subOrderNumber: string;
    status: string;
    waybill: string | null;
  }>;
}

interface ProductRow {
  id: string;
  sku: string;
  name: string;
  hsnCode: string;
  gstRate: number;
  images: string[];
  category: { id: string; name: string };
  variants: Array<{
    id: string;
    variantSku: string;
    packLabel: string;
    moqPacks: number;
    baseBuyerPrice: number;
    stockPacks: number;
  }>;
}

interface CategoryRow {
  id: string;
  name: string;
  slug: string;
  hsnDefault: string | null;
  _count?: { products: number };
}

interface BuyerRow {
  id: string;
  firmName: string;
  ownerName: string;
  gstNumber: string | null;
  gstVerificationStatus: string;
  status: string;
  city: string;
  state: string;
  user: { email: string; mobile: string };
}

interface LeadRow {
  id: string;
  leadNumber: string;
  companyName: string;
  ownerName: string;
  email: string;
  phone: string;
  city: string;
  state: string;
  status: string;
  source: string;
  createdAt: string;
}

export default function AdminDashboardPage() {
  const [tab, setTab] = useState<Tab>("orders");
  const [loading, setLoading] = useState(true);
  const [actionBusy, setActionBusy] = useState<string | null>(null);

  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [buyers, setBuyers] = useState<BuyerRow[]>([]);
  const [leads, setLeads] = useState<LeadRow[]>([]);
  const [preShipPct, setPreShipPct] = useState("2");
  const [postShipPct, setPostShipPct] = useState("20");

  // New Product + Box Variant form state
  const [pSku, setPSku] = useState("");
  const [pName, setPName] = useState("");
  const [pCatId, setPCatId] = useState("");
  const [pHsn, setPHsn] = useState("8302");
  const [pGst, setPGst] = useState("18");
  const [pMaterial, setPMaterial] = useState("");
  const [pPackLabel, setPPackLabel] = useState("Master Box of 10 Pcs");
  const [pMoq, setPMoq] = useState("1");
  const [pPrice, setPPrice] = useState("");
  const [pWeight, setPWeight] = useState("1000");
  const [pStock, setPStock] = useState("50");
  const [pDesc, setPDesc] = useState("");
  const [pImageUrl, setPImageUrl] = useState("");
  const [uploadingImg, setUploadingImg] = useState(false);

  // New Category form state
  const [cName, setCName] = useState("");
  const [cSlug, setCSlug] = useState("");
  const [cHsn, setCHsn] = useState("");

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [ordRes, prodRes, catRes, buyRes, leadRes, setRes] = await Promise.all([
        fetch("/api/admin/orders"),
        fetch("/api/admin/products"),
        fetch("/api/admin/categories"),
        fetch("/api/admin/buyers"),
        fetch("/api/admin/crm/leads"),
        fetch("/api/admin/settings"),
      ]);

      if (ordRes.ok) {
        const d = await ordRes.json();
        setOrders(d.orders ?? []);
      }
      if (prodRes.ok) {
        const d = await prodRes.json();
        setProducts(d.products ?? []);
      }
      if (catRes.ok) {
        const d = await catRes.json();
        const list = d.categories ?? [];
        setCategories(list);
        if (!pCatId && list[0]?.id) setPCatId(list[0].id);
      }
      if (buyRes.ok) {
        const d = await buyRes.json();
        setBuyers(d.buyers ?? []);
      }
      if (leadRes.ok) {
        const d = await leadRes.json();
        setLeads(d.leads ?? []);
      }
      if (setRes.ok) {
        const d = await setRes.json();
        if (d.cancellationPolicy) {
          setPreShipPct(String(d.cancellationPolicy.preShipChargePercent ?? 2));
          setPostShipPct(String(d.cancellationPolicy.postShipChargePercent ?? 20));
        }
      }
    } catch {
      toast.error("Failed to load admin data");
    } finally {
      setLoading(false);
    }
  }, [pCatId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  async function handleApproveAndPushShiprocket(orderId: string) {
    setActionBusy(orderId);
    try {
      const res = await fetch(`/api/admin/orders/${orderId}/approve-shiprocket`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error("Approval failed", data.error || "Could not approve order.");
        return;
      }
      const pushed = (data.shipments ?? []).filter((s: { status: string }) => s.status === "PUSHED").length;
      toast.success(
        "Order Approved",
        pushed > 0
          ? `${pushed} shipment(s) pushed to Shiprocket.`
          : "Payment verified & GST invoice issued."
      );
      await loadAll();
    } catch {
      toast.error("Network error", "Failed to approve order.");
    } finally {
      setActionBusy(null);
    }
  }

  async function handleRejectPayment(paymentId: string) {
    setActionBusy(paymentId);
    try {
      const res = await fetch(`/api/admin/payments/${paymentId}/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "REJECT" }),
      });
      if (!res.ok) {
        toast.error("Could not reject payment");
        return;
      }
      toast.info("UPI payment marked rejected");
      await loadAll();
    } finally {
      setActionBusy(null);
    }
  }

  async function viewScreenshot(key: string) {
    const res = await fetch(`/api/uploads/presign?key=${encodeURIComponent(key)}`);
    if (!res.ok) {
      toast.error("Cannot open screenshot");
      return;
    }
    const { downloadUrl } = await res.json();
    if (downloadUrl) window.open(downloadUrl, "_blank", "noopener,noreferrer");
  }

  async function handleUploadProductImage(file: File) {
    setUploadingImg(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/uploads/product-image", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error("R2 Upload Failed", data.error || "Check R2 configuration.");
        return;
      }
      setPImageUrl(data.original?.url || data.medium?.url || "");
      toast.success("Uploaded to Cloudflare R2", "WebP variants stored on cdn.dropply.in.");
    } catch {
      toast.error("Upload error", "Could not upload image.");
    } finally {
      setUploadingImg(false);
    }
  }

  async function handleCreateProduct(e: React.FormEvent) {
    e.preventDefault();
    setActionBusy("create-product");
    try {
      const res = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sku: pSku,
          name: pName,
          categoryId: pCatId,
          hsnCode: pHsn,
          gstRate: Number(pGst),
          material: pMaterial,
          packLabel: pPackLabel,
          moqPacks: Number(pMoq),
          baseBuyerPrice: Number(pPrice),
          weightGrams: Number(pWeight),
          stockPacks: Number(pStock),
          description: pDesc,
          images: pImageUrl ? [pImageUrl] : [],
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error("Create product failed", data.error || "Check required fields.");
        return;
      }
      toast.success("Product created", `${data.product.name} with box variant & slabs.`);
      setPSku("");
      setPName("");
      setPPrice("");
      setPDesc("");
      setPImageUrl("");
      await loadAll();
    } finally {
      setActionBusy(null);
    }
  }

  async function handleCreateCategory(e: React.FormEvent) {
    e.preventDefault();
    setActionBusy("create-category");
    try {
      const res = await fetch("/api/admin/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: cName,
          slug: cSlug || cName.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
          hsnDefault: cHsn || undefined,
        }),
      });
      if (!res.ok) {
        toast.error("Could not create category");
        return;
      }
      toast.success("Category created");
      setCName("");
      setCSlug("");
      setCHsn("");
      await loadAll();
    } finally {
      setActionBusy(null);
    }
  }

  async function handleBuyerAction(
    buyerId: string,
    gstVerificationStatus: "VERIFIED" | "REJECTED",
    status: "ACTIVE" | "SUSPENDED"
  ) {
    setActionBusy(buyerId);
    try {
      const res = await fetch("/api/admin/buyers", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ buyerId, gstVerificationStatus, status }),
      });
      if (!res.ok) {
        toast.error("Buyer update failed");
        return;
      }
      toast.success("Buyer updated");
      await loadAll();
    } finally {
      setActionBusy(null);
    }
  }

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setActionBusy("save-settings");
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          preShipChargePercent: Number(preShipPct),
          postShipChargePercent: Number(postShipPct),
        }),
      });
      if (!res.ok) {
        toast.error("Failed to save settings");
        return;
      }
      toast.success("Settings saved");
    } finally {
      setActionBusy(null);
    }
  }

  const tabs: Array<{ id: Tab; label: string; icon: React.ComponentType<{ size?: number }> }> = [
    { id: "orders", label: `Orders (${orders.length})`, icon: ShoppingBag },
    { id: "products", label: `Products (${products.length})`, icon: Package },
    { id: "categories", label: `Categories (${categories.length})`, icon: FolderTree },
    { id: "customers", label: `Customers (${buyers.length})`, icon: Users },
    { id: "enquiries", label: `Enquiries (${leads.length})`, icon: MessageSquare },
    { id: "settings", label: "Settings", icon: Settings },
  ];

  const pendingVerificationCount = orders.filter(
    (o) => o.paymentStatus === "PENDING" || o.payments.some((p) => p.provider === "UPI_MANUAL" && (p.status === "PENDING" || p.status === "UNPAID"))
  ).length;

  return (
    <AdminShell activeKey="console">
      <div className="space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border)] pb-6">
          <div>
            <p className="font-mono text-12 font-semibold uppercase tracking-eyebrow text-[var(--accent)]">
              Dropply Admin Console
            </p>
            <h1 className="mt-1 text-32 font-semibold tracking-tight text-[var(--ink)]">
              Operations &amp; Verification
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {pendingVerificationCount > 0 && (
              <Badge tone="warn">
                {pendingVerificationCount} pending UPI verification
              </Badge>
            )}
            <Button asChild variant="secondary" size="sm">
              <Link href="/admin/products/import">Bulk Excel Import</Link>
            </Button>
          </div>
        </div>

        {/* Section Tabs */}
        <div className="flex flex-wrap gap-2">
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-2 rounded-pill border px-4 py-2 text-14 transition-colors ${
                  active
                    ? "border-[var(--ink)] bg-[var(--ink)] text-white"
                    : "border-[var(--border)] bg-white text-[var(--ink)] hover:border-[var(--ink)]"
                }`}
              >
                <Icon size={15} />
                {t.label}
              </button>
            );
          })}
        </div>

        {loading ? (
          <div className="space-y-3">
            <Skeleton className="h-16 w-full rounded-[18px]" />
            <Skeleton className="h-64 w-full rounded-[18px]" />
          </div>
        ) : (
          <>
            {/* ORDERS + MANUAL UPI VERIFICATION + 1-CLICK SHIPROCKET */}
            {tab === "orders" && (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Order</TableHead>
                    <TableHead>Buyer</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>UPI UTR / Proof</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {orders.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="py-12 text-center text-[var(--muted)]">
                        No orders placed yet.
                      </TableCell>
                    </TableRow>
                  ) : (
                    orders.map((order) => {
                      const upiPayment = order.payments.find((p) => p.provider === "UPI_MANUAL");
                      const needsVerify =
                        upiPayment && (upiPayment.status === "PENDING" || upiPayment.status === "UNPAID");
                      const hasWaybill = order.subOrders.some((s) => Boolean(s.waybill));

                      return (
                        <TableRow key={order.id}>
                          <TableCell>
                            <p className="font-mono text-12 font-semibold text-[var(--ink)]">
                              {order.orderNumber}
                            </p>
                            <p className="text-12 text-[var(--muted)]">
                              {formatDate(order.createdAt)}
                            </p>
                          </TableCell>
                          <TableCell>
                            <p className="font-semibold text-[var(--ink)]">
                              {order.buyer.firmName}
                            </p>
                            <p className="font-mono text-10 text-[var(--muted)]">
                              {order.buyer.gstNumber || "No GST"}
                            </p>
                          </TableCell>
                          <TableCell className="font-semibold tnum">
                            {formatCurrency(order.grandTotal)}
                          </TableCell>
                          <TableCell>
                            {upiPayment?.utrNumber ? (
                              <div className="space-y-1">
                                <p className="font-mono text-12 text-[var(--ink)]">
                                  {upiPayment.utrNumber}
                                </p>
                                {upiPayment.screenshotKey && (
                                  <button
                                    type="button"
                                    onClick={() => viewScreenshot(upiPayment.screenshotKey!)}
                                    className="inline-flex items-center gap-1 text-12 text-[var(--accent)] hover:underline"
                                  >
                                    View receipt <ExternalLink size={11} />
                                  </button>
                                )}
                              </div>
                            ) : (
                              <span className="text-12 text-[var(--muted)]">—</span>
                            )}
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-col gap-1">
                              {needsVerify ? (
                                <Badge tone="warn">PENDING_VERIFICATION</Badge>
                              ) : (
                                <StatusBadge domain="order" value={order.status} />
                              )}
                              {hasWaybill && (
                                <span className="font-mono text-10 text-[var(--sig-ok-fg)]">
                                  AWB: {order.subOrders.find((s) => s.waybill)?.waybill}
                                </span>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="inline-flex flex-wrap justify-end gap-2">
                              {(!hasWaybill || needsVerify) && (
                                <Button
                                  variant="primary"
                                  size="xs"
                                  loading={actionBusy === order.id}
                                  icon={<Truck size={12} />}
                                  onClick={() => handleApproveAndPushShiprocket(order.id)}
                                >
                                  Approve &amp; Push to Shiprocket
                                </Button>
                              )}
                              {needsVerify && upiPayment && (
                                <Button
                                  variant="danger"
                                  size="xs"
                                  loading={actionBusy === upiPayment.id}
                                  icon={<XCircle size={12} />}
                                  onClick={() => handleRejectPayment(upiPayment.id)}
                                >
                                  Reject
                                </Button>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            )}

            {/* PRODUCTS & BOX VARIANTS + R2 IMAGE UPLOAD */}
            {tab === "products" && (
              <div className="space-y-6">
                <Card pad="md">
                  <h2 className="mb-4 flex items-center gap-2 text-17 font-semibold text-[var(--ink)]">
                    <Plus size={17} className="text-[var(--accent)]" />
                    Add Product &amp; Box Variant
                  </h2>
                  <form onSubmit={handleCreateProduct} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <div>
                      <Label required>Master SKU</Label>
                      <Input value={pSku} onChange={(e) => setPSku(e.target.value)} placeholder="DRP-HNG-304" required />
                    </div>
                    <div className="lg:col-span-2">
                      <Label required>Product Name</Label>
                      <Input value={pName} onChange={(e) => setPName(e.target.value)} placeholder="SS304 Soft Close Concealed Hinge" required />
                    </div>
                    <div>
                      <Label required>Category</Label>
                      <Select value={pCatId} onChange={(e) => setPCatId(e.target.value)} required>
                        {categories.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </Select>
                    </div>
                    <div>
                      <Label required>HSN Code</Label>
                      <Input value={pHsn} onChange={(e) => setPHsn(e.target.value)} required />
                    </div>
                    <div>
                      <Label required>GST %</Label>
                      <Input type="number" value={pGst} onChange={(e) => setPGst(e.target.value)} required />
                    </div>
                    <div>
                      <Label>Material</Label>
                      <Input value={pMaterial} onChange={(e) => setPMaterial(e.target.value)} placeholder="SS304 / Brass / PVC" />
                    </div>
                    <div>
                      <Label required>Box Label</Label>
                      <Input value={pPackLabel} onChange={(e) => setPPackLabel(e.target.value)} required />
                    </div>
                    <div>
                      <Label required>Base Box Price (₹ ex. GST)</Label>
                      <Input type="number" step="0.01" value={pPrice} onChange={(e) => setPPrice(e.target.value)} required />
                    </div>
                    <div>
                      <Label required>MOQ (Boxes)</Label>
                      <Input type="number" min="1" value={pMoq} onChange={(e) => setPMoq(e.target.value)} required />
                    </div>
                    <div>
                      <Label required>Box Weight (g)</Label>
                      <Input type="number" min="50" value={pWeight} onChange={(e) => setPWeight(e.target.value)} required />
                    </div>
                    <div>
                      <Label required>Stock (Boxes)</Label>
                      <Input type="number" min="0" value={pStock} onChange={(e) => setPStock(e.target.value)} required />
                    </div>
                    <div className="sm:col-span-2 lg:col-span-2">
                      <Label>Description</Label>
                      <Textarea value={pDesc} onChange={(e) => setPDesc(e.target.value)} className="min-h-[44px]" />
                    </div>
                    <div className="sm:col-span-2 lg:col-span-2">
                      <Label>Product Image (Cloudflare R2 → cdn.dropply.in)</Label>
                      <div className="flex items-center gap-3">
                        <label className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-pill border border-[var(--border)] bg-[var(--surface-alt)] px-4 text-14 font-semibold text-[var(--ink)] hover:border-[var(--accent)]">
                          <Upload size={15} />
                          {uploadingImg ? "Uploading..." : "Upload to R2"}
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            className="sr-only"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) void handleUploadProductImage(f);
                            }}
                          />
                        </label>
                        {pImageUrl && (
                          <span className="truncate font-mono text-12 text-[var(--sig-ok-fg)]">
                            {pImageUrl}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="sm:col-span-2 lg:col-span-4 flex justify-end">
                      <Button type="submit" variant="primary" loading={actionBusy === "create-product"}>
                        Create Product &amp; Variant
                      </Button>
                    </div>
                  </form>
                </Card>

                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>SKU / Product</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>HSN / GST</TableHead>
                      <TableHead>Box Variants</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {products.map((p) => (
                      <TableRow key={p.id}>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            {p.images[0] ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={p.images[0]} alt="" className="h-10 w-10 rounded-xs border border-[var(--border-soft)] bg-[var(--surface-alt)] object-contain p-1" />
                            ) : (
                              <div className="grid h-10 w-10 place-items-center rounded-xs bg-[var(--surface-alt)] text-[var(--ink-muted)]">
                                <Package size={16} />
                              </div>
                            )}
                            <div>
                              <p className="font-semibold text-[var(--ink)]">{p.name}</p>
                              <p className="font-mono text-12 text-[var(--muted)]">{p.sku}</p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>{p.category.name}</TableCell>
                        <TableCell className="font-mono text-12">
                          {p.hsnCode} · {p.gstRate}%
                        </TableCell>
                        <TableCell className="text-12 text-[var(--muted)]">
                          {p.variants.map((v) => `${v.packLabel} (${formatCurrency(v.baseBuyerPrice)} · MOQ ${v.moqPacks} · Stock ${v.stockPacks})`).join(" | ")}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}

            {/* CATEGORIES */}
            {tab === "categories" && (
              <div className="space-y-6">
                <Card pad="md">
                  <h2 className="mb-4 text-17 font-semibold text-[var(--ink)]">Add Category</h2>
                  <form onSubmit={handleCreateCategory} className="grid gap-3 sm:grid-cols-4">
                    <Input value={cName} onChange={(e) => setCName(e.target.value)} placeholder="Category name" required />
                    <Input value={cSlug} onChange={(e) => setCSlug(e.target.value)} placeholder="slug (optional)" />
                    <Input value={cHsn} onChange={(e) => setCHsn(e.target.value)} placeholder="Default HSN (e.g. 8302)" />
                    <Button type="submit" variant="primary" loading={actionBusy === "create-category"}>
                      Create Category
                    </Button>
                  </form>
                </Card>

                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Slug</TableHead>
                      <TableHead>Default HSN</TableHead>
                      <TableHead className="text-right">Products</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {categories.map((c) => (
                      <TableRow key={c.id}>
                        <TableCell className="font-semibold">{c.name}</TableCell>
                        <TableCell className="font-mono text-12 text-[var(--muted)]">{c.slug}</TableCell>
                        <TableCell className="font-mono text-12">{c.hsnDefault || "—"}</TableCell>
                        <TableCell className="text-right tnum">{c._count?.products ?? 0}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}

            {/* CUSTOMERS (B2B BUYERS) */}
            {tab === "customers" && (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Firm / Owner</TableHead>
                    <TableHead>Contact</TableHead>
                    <TableHead>Location</TableHead>
                    <TableHead>GST Status</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {buyers.map((b) => (
                    <TableRow key={b.id}>
                      <TableCell>
                        <p className="font-semibold">{b.firmName}</p>
                        <p className="text-12 text-[var(--muted)]">{b.ownerName}</p>
                      </TableCell>
                      <TableCell className="text-12">
                        <p>{b.user.email}</p>
                        <p className="font-mono text-[var(--muted)]">{b.user.mobile}</p>
                      </TableCell>
                      <TableCell className="text-12">{b.city}, {b.state}</TableCell>
                      <TableCell>
                        <StatusBadge domain="gst" value={b.gstVerificationStatus} />
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="inline-flex gap-2">
                          <Button
                            variant="secondary"
                            size="xs"
                            loading={actionBusy === b.id}
                            icon={<CheckCircle2 size={12} />}
                            onClick={() => handleBuyerAction(b.id, "VERIFIED", "ACTIVE")}
                          >
                            Verify
                          </Button>
                          <Button
                            variant="danger"
                            size="xs"
                            loading={actionBusy === b.id}
                            onClick={() => handleBuyerAction(b.id, "REJECTED", "SUSPENDED")}
                          >
                            Suspend
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}

            {/* ENQUIRIES (CRM LEADS) */}
            {tab === "enquiries" && (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Lead</TableHead>
                    <TableHead>Company / Contact</TableHead>
                    <TableHead>Location</TableHead>
                    <TableHead>Source</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {leads.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="py-12 text-center text-[var(--muted)]">
                        No enquiries yet.
                      </TableCell>
                    </TableRow>
                  ) : (
                    leads.map((l) => (
                      <TableRow key={l.id}>
                        <TableCell>
                          <p className="font-mono text-12 font-semibold">{l.leadNumber}</p>
                          <p className="text-12 text-[var(--muted)]">{formatDate(l.createdAt)}</p>
                        </TableCell>
                        <TableCell>
                          <p className="font-semibold">{l.companyName}</p>
                          <p className="text-12 text-[var(--muted)]">{l.ownerName} · {l.phone}</p>
                        </TableCell>
                        <TableCell className="text-12">{l.city}, {l.state}</TableCell>
                        <TableCell className="font-mono text-12">{l.source}</TableCell>
                        <TableCell>
                          <StatusBadge domain="lead" value={l.status} />
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            )}

            {/* SETTINGS */}
            {tab === "settings" && (
              <div className="grid gap-6 md:grid-cols-2">
                <Card pad="md">
                  <h2 className="text-17 font-semibold text-[var(--ink)]">
                    Platform Configuration
                  </h2>
                  <dl className="mt-4 divide-y divide-[var(--border-soft)] text-14">
                    {[
                      ["Brand", "Dropply Enterprises"],
                      ["Domain", "https://dropply.in"],
                      ["CDN", "https://cdn.dropply.in"],
                      ["Payment Mode", "MANUAL_UPI"],
                      ["Shipping Provider", "Shiprocket (Origin 135001)"],
                      ["Support Email", "info@dropply.in"],
                      ["Accounts Email", "accounts@dropply.in"],
                      ["Phone / WhatsApp", "+91 72067 94749"],
                    ].map(([k, v]) => (
                      <div key={k} className="flex justify-between py-2.5">
                        <dt className="text-[var(--muted)]">{k}</dt>
                        <dd className="font-semibold text-[var(--ink)]">{v}</dd>
                      </div>
                    ))}
                  </dl>
                </Card>

                <Card pad="md">
                  <h2 className="text-17 font-semibold text-[var(--ink)]">
                    Cancellation Policy Fees
                  </h2>
                  <form onSubmit={handleSaveSettings} className="mt-4 space-y-4">
                    <div>
                      <Label>Pre-Ship Cancellation Fee (%)</Label>
                      <Input
                        type="number"
                        step="0.5"
                        min="0"
                        max="100"
                        value={preShipPct}
                        onChange={(e) => setPreShipPct(e.target.value)}
                      />
                    </div>
                    <div>
                      <Label>Post-Ship Cancellation Fee (%)</Label>
                      <Input
                        type="number"
                        step="0.5"
                        min="0"
                        max="100"
                        value={postShipPct}
                        onChange={(e) => setPostShipPct(e.target.value)}
                      />
                    </div>
                    <Button type="submit" variant="primary" loading={actionBusy === "save-settings"}>
                      Save Policy
                    </Button>
                  </form>
                </Card>
              </div>
            )}
          </>
        )}
      </div>
    </AdminShell>
  );
}
