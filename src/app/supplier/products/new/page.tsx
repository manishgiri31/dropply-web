"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { SupplierShell } from "@/components/supplier/supplier-shell";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";

interface CategoryOpt {
  id: string;
  name: string;
  hsnDefault: string | null;
}

export default function SupplierNewProductPage() {
  const router = useRouter();
  const [categories, setCategories] = useState<CategoryOpt[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    categoryId: "",
    sku: "",
    name: "",
    brand: "",
    description: "",
    hsnCode: "8302",
    gstRate: 18,
    material: "SS 304",
    finish: "Satin",
    variantSku: "",
    packLabel: "Master Box of 20 Pcs",
    sizeSpec: "4 inch",
    unitsPerPack: 20,
    moqPacks: 1,
    supplierPrice: 1200,
    weightGrams: 3500,
    stockPacks: 50,
  });

  useEffect(() => {
    fetch("/api/categories")
      .then((r) => (r.ok ? r.json() : { categories: [] }))
      .then((d) => {
        const list = d.categories || [];
        setCategories(list);
        if (list[0]) {
          setForm((prev) => ({
            ...prev,
            categoryId: list[0].id,
            hsnCode: list[0].hsnDefault || "8302",
          }));
        }
      });
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/supplier/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          categoryId: form.categoryId,
          sku: form.sku,
          name: form.name,
          brand: form.brand || undefined,
          description: form.description || undefined,
          hsnCode: form.hsnCode,
          gstRate: Number(form.gstRate),
          material: form.material || undefined,
          finish: form.finish || undefined,
          variants: [
            {
              variantSku: form.variantSku || `${form.sku}-BX1`,
              packLabel: form.packLabel,
              sizeSpec: form.sizeSpec,
              unitsPerPack: Number(form.unitsPerPack),
              moqPacks: Number(form.moqPacks),
              supplierPrice: Number(form.supplierPrice),
              weightGrams: Number(form.weightGrams),
              stockPacks: Number(form.stockPacks),
            },
          ],
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error("Failed to create SKU", data.error || "Check required fields");
        return;
      }
      toast.success("SKU Listed", "Automatic volume slabs & margin pricing applied.");
      router.push("/supplier/products");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <SupplierShell activeKey="products">
      <PageHeader
        title="List New Building Material Carton"
        description="Dropply automatically computes tiered 1-4 / 5-19 / 20+ box pricing slabs from your supplier rate."
      />
      <Card className="p-6 max-w-2xl">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="text-xs font-medium text-neutral-700">HSN Category</label>
              <select
                value={form.categoryId}
                onChange={(e) => {
                  const cat = categories.find((c) => c.id === e.target.value);
                  setForm({
                    ...form,
                    categoryId: e.target.value,
                    hsnCode: cat?.hsnDefault || form.hsnCode,
                  });
                }}
                className="mt-1 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.hsnDefault})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-neutral-700">Master SKU</label>
              <input
                required
                value={form.sku}
                onChange={(e) => setForm({ ...form, sku: e.target.value.toUpperCase() })}
                placeholder="DRP-HNG-401"
                className="mt-1 w-full rounded-md border border-neutral-300 px-3 py-2 font-mono text-sm"
              />
            </div>
          </div>

          <input
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="Product Title (e.g. Hydraulic Soft-Close Concealed Hinges)"
            className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm"
          />

          <div className="grid gap-3 sm:grid-cols-3">
            <input
              required
              value={form.hsnCode}
              onChange={(e) => setForm({ ...form, hsnCode: e.target.value })}
              placeholder="HSN Code"
              className="rounded-md border border-neutral-300 px-3 py-2 font-mono text-sm"
            />
            <select
              value={form.gstRate}
              onChange={(e) => setForm({ ...form, gstRate: Number(e.target.value) })}
              className="rounded-md border border-neutral-300 px-3 py-2 text-sm"
            >
              {[5, 12, 18, 28].map((r) => (
                <option key={r} value={r}>
                  GST {r}%
                </option>
              ))}
            </select>
            <input
              value={form.material}
              onChange={(e) => setForm({ ...form, material: e.target.value })}
              placeholder="Material (SS 304 / Brass)"
              className="rounded-md border border-neutral-300 px-3 py-2 text-sm"
            />
          </div>

          <hr className="border-neutral-200" />
          <p className="text-xs font-bold uppercase tracking-wider text-neutral-700">
            Box / Carton Variant Specification
          </p>

          <div className="grid gap-3 sm:grid-cols-2">
            <input
              required
              value={form.packLabel}
              onChange={(e) => setForm({ ...form, packLabel: e.target.value })}
              placeholder="Pack Label (Box of 20 Pcs)"
              className="rounded-md border border-neutral-300 px-3 py-2 text-sm"
            />
            <input
              required
              type="number"
              value={form.supplierPrice}
              onChange={(e) => setForm({ ...form, supplierPrice: Number(e.target.value) })}
              placeholder="Supplier Net Price per Box (Rs.)"
              className="rounded-md border border-neutral-300 px-3 py-2 font-mono text-sm"
            />
            <input
              required
              type="number"
              value={form.unitsPerPack}
              onChange={(e) => setForm({ ...form, unitsPerPack: Number(e.target.value) })}
              placeholder="Pieces per Box"
              className="rounded-md border border-neutral-300 px-3 py-2 font-mono text-sm"
            />
            <input
              required
              type="number"
              value={form.weightGrams}
              onChange={(e) => setForm({ ...form, weightGrams: Number(e.target.value) })}
              placeholder="Carton Dead Weight (Grams)"
              className="rounded-md border border-neutral-300 px-3 py-2 font-mono text-sm"
            />
            <input
              required
              type="number"
              value={form.stockPacks}
              onChange={(e) => setForm({ ...form, stockPacks: Number(e.target.value) })}
              placeholder="Available Boxes"
              className="rounded-md border border-neutral-300 px-3 py-2 font-mono text-sm"
            />
            <input
              required
              type="number"
              value={form.moqPacks}
              onChange={(e) => setForm({ ...form, moqPacks: Number(e.target.value) })}
              placeholder="MOQ Boxes"
              className="rounded-md border border-neutral-300 px-3 py-2 font-mono text-sm"
            />
          </div>

          <Button type="submit" disabled={submitting} className="w-full">
            {submitting ? "Publishing SKU..." : "Publish Carton SKU"}
          </Button>
        </form>
      </Card>
    </SupplierShell>
  );
}
