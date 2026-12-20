"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, Package } from "lucide-react";

interface SearchHit {
  id: string;
  name: string;
  slug: string;
  sku: string;
  hsnCode: string;
  category: string;
  minPrice: number | null;
}

export function SiteSearch({ className = "" }: { className?: string }) {
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setHits([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/products/search?q=${encodeURIComponent(q)}`);
        if (res.ok) {
          const data = await res.json();
          setHits(data.products || []);
          setOpen(true);
        }
      } catch {
        // ignore network error
      }
    }, 200);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setOpen(false);
    router.push(query.trim() ? `/search?q=${encodeURIComponent(query.trim())}` : "/products");
  }

  return (
    <div ref={wrapRef} className={`relative ${className}`}>
      <form onSubmit={onSubmit} className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => hits.length > 0 && setOpen(true)}
          placeholder="Search HSN 8302 hinges, screws, plywood, taps..."
          className="h-9 w-full rounded-md border border-neutral-200 bg-neutral-50 pl-9 pr-3 text-sm outline-none focus:border-neutral-900 focus:bg-white"
        />
      </form>
      {open && hits.length > 0 && (
        <div className="absolute left-0 right-0 top-10 z-50 rounded-md border border-neutral-200 bg-white shadow-lg">
          {hits.map((h) => (
            <Link
              key={h.id}
              href={`/products/${h.slug}`}
              onClick={() => setOpen(false)}
              className="flex items-center justify-between border-b border-neutral-100 px-3 py-2 text-xs hover:bg-neutral-50 last:border-b-0"
            >
              <div className="flex items-center gap-2 min-w-0">
                <Package className="h-3.5 w-3.5 shrink-0 text-neutral-400" />
                <div className="truncate">
                  <div className="font-medium text-neutral-900 truncate">{h.name}</div>
                  <div className="text-[11px] font-mono text-neutral-500">
                    {h.sku} · HSN {h.hsnCode} · {h.category}
                  </div>
                </div>
              </div>
              {h.minPrice !== null && (
                <span className="ml-2 shrink-0 font-mono font-semibold text-neutral-900">
                  Rs. {h.minPrice}
                </span>
              )}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
