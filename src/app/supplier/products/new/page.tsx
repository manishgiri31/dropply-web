"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { ArrowLeft, UploadCloud, X } from "lucide-react";
import { SupplierShell } from "@/components/supplier/supplier-shell";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import { toast } from "@/components/ui/toast";
import { EASE_EXPO } from "@/lib/motion";

interface CategoryOpt {
  id: string;
  name: string;
  hsnDefault: string | null;
}

export default function SupplierNewProductPage() {
  const router = useRouter();
  const [categories, setCategories] = useState<CategoryOpt[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [images, setImages] = useState<string[]>([]);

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
      })
      .catch(() => {});
  }, []);

  async function handleImageUpload(file: File) {
    const allowed = ["image/png", "image/jpeg", "image/webp"];
    if (!allowed.includes(file.type)) {
      toast.error("Unsupported image", "Upload PNG, JPG, or WEBP product photos.");
      return;
    }
    setUploadingImg(true);
    try {
      const presign = await fetch("/api/uploads/presign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          folder: "products",
          fileName: file.name,
          contentType: file.type,
        }),
      }).then((r) => r.json());

      if (presign.uploadUrl) {
        const putRes = await fetch(presign.uploadUrl, {
          method: "PUT",
          body: file,
          headers: { "Content-Type": file.type },
        });
        if (!putRes.ok) throw new Error("Upload failed");
      }

      if (presign.publicUrl) {
        setImages((prev) => [...prev, presign.publicUrl]);
        toast.success("Image uploaded", file.name);
      } else {
        toast.error("Upload unavailable", "Storage public URL is not configured.");
      }
    } catch {
      toast.error("Upload failed", "Could not upload product image.");
    } finally {
      setUploadingImg(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!/^\d{4,8}$/.test(form.hsnCode.trim())) {
      toast.error("Invalid HSN", "Enter a 4 to 8 digit HSN code.");
      return;
    }
    if (form.supplierPrice <= 0 || form.unitsPerPack < 1 || form.moqPacks < 1) {
      toast.error("Invalid pricing/MOQ", "Check supplier rate, units/pack, and MOQ.");
      return;
    }
    if (submitting) return;

    setSubmitting(true);
    try {
      const res = await fetch("/api/supplier/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          categoryId: form.categoryId,
          sku: form.sku.trim(),
          name: form.name.trim(),
          brand: form.brand.trim() || undefined,
          description: form.description.trim() || undefined,
          hsnCode: form.hsnCode.trim(),
          gstRate: Number(form.gstRate),
          material: form.material.trim() || undefined,
          finish: form.finish.trim() || undefined,
          images,
          variants: [
            {
              variantSku: form.variantSku.trim() || `${form.sku.trim()}-BX1`,
              packLabel: form.packLabel.trim(),
              sizeSpec: form.sizeSpec.trim() || undefined,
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
    } catch {
      toast.error("Network error", "Could not publish SKU.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <SupplierShell activeKey="products">
      <div className="mb-4">
        <Link
          href="/supplier/products"
          className="inline-flex items-center gap-1.5 text-13 font-medium text-[var(--accent)] hover:underline"
        >
          <ArrowLeft size={14} /> Back to Catalog
        </Link>
      </div>

      <PageHeader
        title="List New Building Material Carton"
        description="Dropply automatically computes tiered 1–4 / 5–19 / 20+ box pricing slabs from your supplier rate."
      />

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: EASE_EXPO }}
      >
        <Card className="max-w-3xl bg-[var(--surface)] p-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Section 1: Basic Info & Classification */}
            <div className="space-y-4">
              <h2 className="text-14 font-semibold uppercase tracking-wider text-[var(--ink)]">
                1. Product &amp; HSN Classification
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label required htmlFor="prod-cat">HSN Category</Label>
                  <Select
                    id="prod-cat"
                    value={form.categoryId}
                    onChange={(e) => {
                      const cat = categories.find((c) => c.id === e.target.value);
                      setForm({
                        ...form,
                        categoryId: e.target.value,
                        hsnCode: cat?.hsnDefault || form.hsnCode,
                      });
                    }}
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.hsnDefault})
                      </option>
                    ))}
                  </Select>
                </div>
                <div>
                  <Label required htmlFor="prod-sku">Master SKU</Label>
                  <Input
                    id="prod-sku"
                    required
                    value={form.sku}
                    onChange={(e) => setForm({ ...form, sku: e.target.value.toUpperCase() })}
                    placeholder="DRP-HNG-401"
                    className="font-mono uppercase"
                  />
                </div>
              </div>

              <div>
                <Label required htmlFor="prod-name">Product Title</Label>
                <Input
                  id="prod-name"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Hydraulic Soft-Close Concealed Hinges"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <Label required htmlFor="prod-hsn">HSN Code</Label>
                  <Input
                    id="prod-hsn"
                    required
                    value={form.hsnCode}
                    onChange={(e) => setForm({ ...form, hsnCode: e.target.value })}
                    className="font-mono"
                  />
                </div>
                <div>
                  <Label required htmlFor="prod-gst">GST Rate</Label>
                  <Select
                    id="prod-gst"
                    value={String(form.gstRate)}
                    onChange={(e) => setForm({ ...form, gstRate: Number(e.target.value) })}
                  >
                    {[5, 12, 18, 28].map((r) => (
                      <option key={r} value={r}>
                        GST {r}%
                      </option>
                    ))}
                  </Select>
                </div>
                <div>
                  <Label htmlFor="prod-mat">Material</Label>
                  <Input
                    id="prod-mat"
                    value={form.material}
                    onChange={(e) => setForm({ ...form, material: e.target.value })}
                    placeholder="SS 304 / Brass"
                  />
                </div>
              </div>
            </div>

            {/* Section 2: Product Images */}
            <div className="space-y-3 border-t border-[var(--border)] pt-5">
              <h2 className="text-14 font-semibold uppercase tracking-wider text-[var(--ink)]">
                2. Product Media (Optional)
              </h2>
              <div className="flex flex-wrap items-center gap-3">
                {images.map((url, idx) => (
                  <div
                    key={url + idx}
                    className="relative h-20 w-20 overflow-hidden rounded-[12px] border border-[var(--border)] bg-[var(--surface-alt)] p-1.5"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={url} alt={`Product ${idx + 1}`} className="h-full w-full object-contain" />
                    <button
                      type="button"
                      aria-label="Remove image"
                      onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                      className="absolute right-1 top-1 grid h-5 w-5 place-items-center rounded-full bg-black/70 text-white"
                    >
                      <X size={12} />
                    </button>
                  </div>
                ))}
                <label className="inline-flex h-20 cursor-pointer items-center gap-2 rounded-[12px] border border-dashed border-[var(--border-strong)] bg-[var(--surface-alt)] px-4 text-12 font-semibold text-[var(--ink)] hover:border-[var(--accent)] hover:text-[var(--accent)]">
                  <UploadCloud size={16} />
                  {uploadingImg ? "Uploading..." : "Upload Photo"}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    disabled={uploadingImg}
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleImageUpload(f);
                    }}
                  />
                </label>
              </div>
            </div>

            {/* Section 3: Carton / Pack Variant */}
            <div className="space-y-4 border-t border-[var(--border)] pt-5">
              <h2 className="text-14 font-semibold uppercase tracking-wider text-[var(--ink)]">
                3. Carton Variant, MOQ &amp; Stock
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label required htmlFor="var-label">Pack Label</Label>
                  <Input
                    id="var-label"
                    required
                    value={form.packLabel}
                    onChange={(e) => setForm({ ...form, packLabel: e.target.value })}
                    placeholder="Master Box of 20 Pcs"
                  />
                </div>
                <div>
                  <Label required htmlFor="var-price">Supplier Net Price / Box (₹)</Label>
                  <Input
                    id="var-price"
                    required
                    type="number"
                    min="1"
                    value={form.supplierPrice}
                    onChange={(e) => setForm({ ...form, supplierPrice: Number(e.target.value) })}
                    className="font-mono"
                  />
                </div>
                <div>
                  <Label required htmlFor="var-units">Pieces per Box</Label>
                  <Input
                    id="var-units"
                    required
                    type="number"
                    min="1"
                    value={form.unitsPerPack}
                    onChange={(e) => setForm({ ...form, unitsPerPack: Number(e.target.value) })}
                    className="font-mono"
                  />
                </div>
                <div>
                  <Label required htmlFor="var-weight">Carton Weight (Grams)</Label>
                  <Input
                    id="var-weight"
                    required
                    type="number"
                    min="10"
                    value={form.weightGrams}
                    onChange={(e) => setForm({ ...form, weightGrams: Number(e.target.value) })}
                    className="font-mono"
                  />
                </div>
                <div>
                  <Label required htmlFor="var-stock">Available Boxes</Label>
                  <Input
                    id="var-stock"
                    required
                    type="number"
                    min="0"
                    value={form.stockPacks}
                    onChange={(e) => setForm({ ...form, stockPacks: Number(e.target.value) })}
                    className="font-mono"
                  />
                </div>
                <div>
                  <Label required htmlFor="var-moq">MOQ Boxes</Label>
                  <Input
                    id="var-moq"
                    required
                    type="number"
                    min="1"
                    value={form.moqPacks}
                    onChange={(e) => setForm({ ...form, moqPacks: Number(e.target.value) })}
                    className="font-mono"
                  />
                </div>
              </div>
            </div>

            <Button type="submit" variant="primary" size="lg" block loading={submitting}>
              {submitting ? "Publishing SKU..." : "Publish Carton SKU"}
            </Button>
          </form>
        </Card>
      </motion.div>
    </SupplierShell>
  );
}
