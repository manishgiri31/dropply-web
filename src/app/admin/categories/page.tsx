"use client";

import { useEffect, useState } from "react";
import { AdminShell } from "@/components/admin/admin-shell";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";

interface CatRow {
  id: string;
  name: string;
  slug: string;
  hsnDefault: string | null;
  _count: { products: number };
}

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<CatRow[]>([]);
  const [form, setForm] = useState({ name: "", slug: "", hsnDefault: "8302", description: "" });

  async function load() {
    const res = await fetch("/api/admin/categories");
    if (res.ok) {
      const data = await res.json();
      setCategories(data.categories || []);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      toast.success("Category Created", form.name);
      setForm({ name: "", slug: "", hsnDefault: "8302", description: "" });
      load();
    } else {
      toast.error("Failed", "Check unique slug & fields.");
    }
  }

  return (
    <AdminShell activeKey="categories">
      <PageHeader
        title="HSN Building Material Categories"
        description="Manage top-level and sub-categories anchored to GST HSN schedules."
      />
      <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
        <Card className="h-fit p-5">
          <h2 className="mb-3 text-sm font-bold uppercase text-neutral-900">Add Category</h2>
          <form onSubmit={handleCreate} className="space-y-3">
            <input
              required
              placeholder="Category Name"
              value={form.name}
              onChange={(e) =>
                setForm({
                  ...form,
                  name: e.target.value,
                  slug: e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
                })
              }
              className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm"
            />
            <input
              required
              placeholder="Slug"
              value={form.slug}
              onChange={(e) => setForm({ ...form, slug: e.target.value })}
              className="w-full rounded-md border border-neutral-300 px-3 py-2 font-mono text-sm"
            />
            <input
              placeholder="Default HSN (e.g. 8302)"
              value={form.hsnDefault}
              onChange={(e) => setForm({ ...form, hsnDefault: e.target.value })}
              className="w-full rounded-md border border-neutral-300 px-3 py-2 font-mono text-sm"
            />
            <Button type="submit" className="w-full">
              Create HSN Category
            </Button>
          </form>
        </Card>

        <Card className="p-5 divide-y divide-neutral-100">
          {categories.map((c) => (
            <div key={c.id} className="flex items-center justify-between py-3 text-sm">
              <div>
                <div className="font-semibold text-neutral-900">{c.name}</div>
                <div className="font-mono text-xs text-neutral-500">
                  /{c.slug} · HSN {c.hsnDefault || "N/A"}
                </div>
              </div>
              <span className="font-mono text-xs text-neutral-600">{c._count.products} SKUs</span>
            </div>
          ))}
        </Card>
      </div>
    </AdminShell>
  );
}
