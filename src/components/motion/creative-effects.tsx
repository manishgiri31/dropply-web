"use client";

import React, { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);
  return reduced;
}

/** Magnetic hover wrapper for buttons and focal headlines (desktop pointer only). */
export function MagneticElement({
  children,
  className,
  strength = 0.22,
}: {
  children: React.ReactNode;
  className?: string;
  strength?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();

  function handleMove(e: React.MouseEvent<HTMLDivElement>) {
    if (reduced || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const x = (e.clientX - rect.left - rect.width / 2) * strength;
    const y = (e.clientY - rect.top - rect.height / 2) * strength;
    ref.current.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
  }

  function handleLeave() {
    if (ref.current) {
      ref.current.style.transform = "translate3d(0, 0, 0)";
    }
  }

  return (
    <div
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className={cn(
        "inline-block transition-transform duration-200 ease-[var(--ease-out)] will-change-transform",
        className
      )}
    >
      {children}
    </div>
  );
}

/** Character-scrambling Text Decode animation. */
export function TextDecode({
  text,
  className,
}: {
  text: string;
  className?: string;
}) {
  const reduced = usePrefersReducedMotion();
  const [display, setDisplay] = useState(text);

  useEffect(() => {
    if (reduced) {
      setDisplay(text);
      return;
    }
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    let frame = 0;
    const totalFrames = Math.min(24, Math.max(12, text.length));
    const id = window.setInterval(() => {
      frame += 1;
      const progress = frame / totalFrames;
      const next = text
        .split("")
        .map((ch, idx) => {
          if (ch === " " || ch === "." || ch === ",") return ch;
          if (idx / text.length <= progress) return ch;
          return chars[Math.floor(Math.random() * chars.length)];
        })
        .join("");
      setDisplay(next);
      if (frame >= totalFrames) {
        window.clearInterval(id);
        setDisplay(text);
      }
    }, 28);
    return () => window.clearInterval(id);
  }, [text, reduced]);

  return <span className={className}>{display}</span>;
}

/** Split-Flap display-inspired rotating word switcher. */
export function SplitFlapHeadline({
  words,
  className,
}: {
  words: string[];
  className?: string;
}) {
  const [index, setIndex] = useState(0);
  const [flipping, setFlipping] = useState(false);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    if (reduced || words.length <= 1) return;
    const timer = window.setInterval(() => {
      setFlipping(true);
      window.setTimeout(() => {
        setIndex((i) => (i + 1) % words.length);
        setFlipping(false);
      }, 180);
    }, 3200);
    return () => window.clearInterval(timer);
  }, [words, reduced]);

  return (
    <span
      className={cn(
        "inline-block rounded-sm border border-[var(--border)] bg-[var(--surface-alt)] px-3 py-0.5 font-mono text-[var(--accent)] transition-transform duration-200",
        flipping && "-translate-y-1 scale-y-75 opacity-60",
        className
      )}
    >
      {words[index]}
    </span>
  );
}

/** Animated rolling Number Odometer for real metrics & prices. */
export function NumberOdometer({
  value,
  prefix = "",
  suffix = "",
  className,
}: {
  value: number;
  prefix?: string;
  suffix?: string;
  className?: string;
}) {
  const reduced = usePrefersReducedMotion();
  const [current, setCurrent] = useState(reduced ? value : 0);

  useEffect(() => {
    if (reduced) {
      setCurrent(value);
      return;
    }
    const start = performance.now();
    const duration = 650;
    let raf = 0;
    function step(now: number) {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setCurrent(Math.round(value * eased));
      if (t < 1) raf = requestAnimationFrame(step);
    }
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value, reduced]);

  return (
    <span className={cn("tnum", className)}>
      {prefix}
      {current.toLocaleString("en-IN")}
      {suffix}
    </span>
  );
}

/** Interactive Spotlight Reveal container. */
export function SpotlightReveal({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ x: 50, y: 50, active: false });

  function handleMove(e: React.MouseEvent<HTMLDivElement>) {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    setPos({
      x: ((e.clientX - rect.left) / rect.width) * 100,
      y: ((e.clientY - rect.top) / rect.height) * 100,
      active: true,
    });
  }

  return (
    <div
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={() => setPos((p) => ({ ...p, active: false }))}
      className={cn("relative overflow-hidden", className)}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: pos.active ? 1 : 0,
          background: `radial-gradient(420px circle at ${pos.x}% ${pos.y}%, rgba(0, 102, 204, 0.08), transparent 70%)`,
        }}
      />
      {children}
    </div>
  );
}

/** 3D Perspective Tilt Card (disabled on reduced motion). */
export function TiltCard({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();

  function handleMove(e: React.MouseEvent<HTMLDivElement>) {
    if (reduced || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const rx = ((e.clientY - rect.top) / rect.height - 0.5) * -6;
    const ry = ((e.clientX - rect.left) / rect.width - 0.5) * 6;
    ref.current.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-2px)`;
  }

  function handleLeave() {
    if (ref.current) {
      ref.current.style.transform = "perspective(900px) rotateX(0deg) rotateY(0deg) translateY(0px)";
    }
  }

  return (
    <div
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className={cn(
        "transition-transform duration-200 ease-[var(--ease-out)] will-change-transform",
        className
      )}
    >
      {children}
    </div>
  );
}

/** Interactive Before / After Draggable Comparison Hero. */
export function BeforeAfterHero({
  beforeTitle,
  beforePoints,
  afterTitle,
  afterPoints,
}: {
  beforeTitle: string;
  beforePoints: string[];
  afterTitle: string;
  afterPoints: string[];
}) {
  const [split, setSplit] = useState(52);

  return (
    <div className="relative overflow-hidden rounded-[18px] border border-[var(--border)] bg-[var(--surface-alt)]">
      <div className="grid min-h-[260px] md:grid-cols-2">
        <div className="border-b border-[var(--border)] bg-white p-6 md:border-b-0 md:border-r">
          <span className="rounded-full bg-[var(--surface-alt)] px-3 py-1 text-11 font-semibold uppercase tracking-wide text-[var(--muted)]">
            Before Dropply
          </span>
          <h3 className="mt-3 text-lg font-semibold text-[var(--ink)]">{beforeTitle}</h3>
          <ul className="mt-3 space-y-2 text-13 text-[var(--muted)]">
            {beforePoints.map((pt) => (
              <li key={pt}>• {pt}</li>
            ))}
          </ul>
        </div>
        <div
          className="bg-[var(--ink)] p-6 text-white transition-opacity"
          style={{ opacity: Math.max(0.55, split / 100 + 0.35) }}
        >
          <span className="rounded-full bg-[var(--accent)] px-3 py-1 text-11 font-semibold uppercase tracking-wide text-white">
            With Dropply B2B
          </span>
          <h3 className="mt-3 text-lg font-semibold text-white">{afterTitle}</h3>
          <ul className="mt-3 space-y-2 text-13 text-white/80">
            {afterPoints.map((pt) => (
              <li key={pt}>✓ {pt}</li>
            ))}
          </ul>
        </div>
      </div>

      <div className="flex items-center gap-3 border-t border-[var(--border)] bg-white px-5 py-3">
        <span className="text-12 font-medium text-[var(--muted)]">Compare workflow</span>
        <input
          type="range"
          min={20}
          max={80}
          value={split}
          aria-label="Compare before and after Dropply workflow"
          onChange={(e) => setSplit(Number(e.target.value))}
          className="h-1.5 flex-1 cursor-pointer accent-[var(--accent)]"
        />
        <span className="tnum font-mono text-12 text-[var(--accent)]">{split}%</span>
      </div>
    </div>
  );
}

/** Interactive Exploded-View Architecture Stack. */
export function ExplodedViewShowcase() {
  const [exploded, setExploded] = useState(true);
  const layers = [
    { label: "01 · Factory Catalog & Slab Pricing", sub: "Live MOQ cartons & HSN GST rates" },
    { label: "02 · Direct UPI & GST Tax Invoice", sub: "Zero gateway fee · CGST/SGST & IGST" },
    { label: "03 · Shiprocket & Delhivery Dispatch", sub: "Yamunanagar Hub (135001) · Live AWB" },
  ];

  return (
    <div className="rounded-[18px] border border-[var(--border)] bg-white p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-12 font-semibold uppercase tracking-wide text-[var(--accent)]">
            Interactive Stack
          </div>
          <h3 className="mt-1 text-lg font-semibold text-[var(--ink)]">
            How Dropply Zero-Inventory Fulfillment Works
          </h3>
        </div>
        <button
          type="button"
          onClick={() => setExploded((v) => !v)}
          className="rounded-full border border-[var(--border)] bg-[var(--surface-alt)] px-4 py-1.5 text-12 font-semibold text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
        >
          {exploded ? "Assemble Stack" : "Explode Layers"}
        </button>
      </div>

      <div className="mt-6 flex flex-col items-stretch">
        {layers.map((layer, idx) => (
          <div
            key={layer.label}
            className="rounded-[14px] border border-[var(--border)] bg-[var(--surface-alt)] p-4 transition-all duration-300 ease-[var(--ease-out)]"
            style={{
              marginTop: idx === 0 ? 0 : exploded ? "14px" : "-12px",
              transform: exploded
                ? `translateY(0px) scale(1)`
                : `translateY(${idx * 2}px) scale(${1 - idx * 0.02})`,
              zIndex: layers.length - idx,
            }}
          >
            <div className="font-mono text-12 font-semibold text-[var(--accent)]">{layer.label}</div>
            <div className="mt-1 text-14 font-medium text-[var(--ink)]">{layer.sub}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Animated Checkmark Draw SVG. */
export function CheckmarkDraw({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 52 52"
      className={cn("h-14 w-14 text-[var(--sig-ok-fg)]", className)}
      fill="none"
      aria-hidden="true"
    >
      <circle
        cx="26"
        cy="26"
        r="24"
        stroke="currentColor"
        strokeWidth="2.5"
        className="animate-checkmark-circle"
      />
      <path
        d="M15 27l7 7 15-15"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="animate-checkmark-tick"
      />
    </svg>
  );
}

/** Stacked Partner Avatars that fan out on hover. */
export function AvatarFanOut({
  labels = ["YN", "JB", "AP", "AQ"],
}: {
  labels?: string[];
}) {
  return (
    <div className="group inline-flex items-center">
      {labels.map((lbl, idx) => (
        <span
          key={lbl}
          className="inline-flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-[var(--ink)] font-mono text-11 font-semibold text-white transition-transform duration-200 ease-[var(--ease-squash)] group-hover:translate-x-0"
          style={{
            marginLeft: idx === 0 ? 0 : "-10px",
            transform: `translateX(${idx * 0}px)`,
          }}
        >
          {lbl}
        </span>
      ))}
      <span className="ml-3 text-12 font-medium text-[var(--muted)]">
        Verified Haryana &amp; NCR Trade Hubs
      </span>
    </div>
  );
}
