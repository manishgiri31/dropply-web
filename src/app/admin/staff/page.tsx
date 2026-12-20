"use client";

import { useEffect, useState } from "react";
import { AdminShell } from "@/components/admin/admin-shell";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";

interface StaffRow {
  id: string;
  name: string | null;
  email: string;
  mobile: string;
  role: string;
  department: string | null;
}

export default function AdminStaffPage() {
  const [staff, setStaff] = useState<StaffRow[]>([]);
  const [form, setForm] = useState({
    name: "",
    email: "",
    mobile: "",
    password: "",
    role: "STAFF",
    department: "SALES",
  });

  async function load() {
    const res = await fetch("/api/admin/staff");
    if (res.ok) {
      const data = await res.json();
      setStaff(data.staff || []);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function addStaff(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/staff", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      toast.success("Staff Added", form.email);
      setForm({ name: "", email: "", mobile: "", password: "", role: "STAFF", department: "SALES" });
      load();
    } else {
      toast.error("Failed", "Verify unique email/mobile and password.");
    }
  }

  return (
    <AdminShell activeKey="staff">
      <PageHeader
        title="Admin & Staff RBAC"
        description="Manage department roles for Sales, Dispatch, Support, and Accounts."
      />
      <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
        <Card className="h-fit p-5">
          <h2 className="mb-3 text-sm font-bold uppercase text-neutral-900">Invite Team Member</h2>
          <form onSubmit={addStaff} className="space-y-3">
            <input
              required
              placeholder="Full Name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm"
            />
            <input
              required
              type="email"
              placeholder="Work Email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm"
            />
            <input
              required
              placeholder="10-digit Mobile"
              value={form.mobile}
              onChange={(e) => setForm({ ...form, mobile: e.target.value })}
              className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm"
            />
            <input
              required
              type="password"
              minLength={8}
              placeholder="Temporary Password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                className="rounded-md border border-neutral-300 px-2 py-2 text-sm"
              >
                {["STAFF", "SALES", "SUPPORT", "DISPATCH", "ACCOUNTS", "ADMIN"].map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
              <select
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                className="rounded-md border border-neutral-300 px-2 py-2 text-sm"
              >
                {["SALES", "ACCOUNTS", "DISPATCH", "SUPPORT", "MARKETING"].map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <Button type="submit" className="w-full">
              Create Staff User
            </Button>
          </form>
        </Card>

        <Card className="p-5 divide-y divide-neutral-100">
          {staff.map((s) => (
            <div key={s.id} className="flex items-center justify-between py-3 text-sm">
              <div>
                <div className="font-semibold text-neutral-900">{s.name || s.email}</div>
                <div className="font-mono text-xs text-neutral-500">
                  {s.email} · {s.mobile}
                </div>
              </div>
              <span className="rounded bg-neutral-100 px-2.5 py-0.5 font-mono text-xs font-semibold text-neutral-800">
                {s.role} {s.department ? `(${s.department})` : ""}
              </span>
            </div>
          ))}
        </Card>
      </div>
    </AdminShell>
  );
}
