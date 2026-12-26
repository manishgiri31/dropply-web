"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";
import { EASE_EXPO, REVEAL_VIEWPORT, SPRING_SMOOTH, SPRING_SNAPPY } from "@/lib/motion";

function useFinePointer() {
  const [fine, setFine] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(hover: hover) and (pointer: fine)");
    setFine(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setFine(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return fine;
}

/** Scroll-triggered reveal wrapper (GPU-only opacity + translateY). */
export function RevealSection({
  children,
  className,
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  const reduced = useReducedMotion();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (mounted && reduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={REVEAL_VIEWPORT}
      transition={{ duration: 0.55, delay, ease: EASE_EXPO }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/** Magnetic hover wrapper for buttons (fine-pointer desktop only). */
export function MagneticElement({
  children,
  className,
  strength = 0.2,
}: {
  children: React.ReactNode;
  className?: string;
  strength?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const finePointer = useFinePointer();

  function handleMove(e: React.MouseEvent<HTMLDivElement>) {
    if (reduced || !finePointer || !ref.current) return;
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
  const reduced = useReducedMotion();
  const [display, setDisplay] = useState(text);

  useEffect(() => {
    if (reduced) {
      setDisplay(text);
      return;
    }
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    let frame = 0;
    const totalFrames = Math.min(22, Math.max(12, text.length));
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
    }, 26);
    return () => window.clearInterval(id);
  }, [text, reduced]);

  return <span className={className}>{display}</span>;
}

/** Split-Flap display-inspired rotating word switcher with Motion spring. */
export function SplitFlapHeadline({
  words,
  className,
}: {
  words: string[];
  className?: string;
}) {
  const [index, setIndex] = useState(0);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (reduced || words.length <= 1) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) {
        setIndex((i) => (i + 1) % words.length);
      }
    }, 3200);
    return () => window.clearInterval(timer);
  }, [words, reduced]);

  return (
    <span className={cn("inline-flex overflow-hidden rounded-sm border border-[var(--border)] bg-[var(--surface-alt)] px-3 py-0.5 align-baseline", className)}>
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={words[index]}
          initial={reduced ? false : { y: 14, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={reduced ? undefined : { y: -14, opacity: 0 }}
          transition={SPRING_SNAPPY}
          className="inline-block font-mono text-[var(--accent)]"
        >
          {words[index]}
        </motion.span>
      </AnimatePresence>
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
  const reduced = useReducedMotion();
  const [current, setCurrent] = useState(0);
  const hasAnimated = useRef(false);
  const spanRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (reduced) {
      setCurrent(value);
      return;
    }
    const el = spanRef.current;
    if (!el) return;

    const io = new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting || hasAnimated.current) return;
        hasAnimated.current = true;
        const start = performance.now();
        const duration = 700;
        function step(now: number) {
          const t = Math.min(1, (now - start) / duration);
          const eased = 1 - Math.pow(1 - t, 3);
          setCurrent(Math.round(value * eased));
          if (t < 1) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
      },
      { threshold: 0.25 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [value, reduced]);

  return (
    <span ref={spanRef} className={cn("tnum", className)}>
      {prefix}
      {current.toLocaleString("en-IN")}
      {suffix}
    </span>
  );
}

/** Zero-rerender Spotlight Reveal using CSS variables directly on the DOM node. */
export function SpotlightReveal({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);
  const finePointer = useFinePointer();

  function handleMove(e: React.MouseEvent<HTMLDivElement>) {
    if (!finePointer || !ref.current || !glowRef.current) return;
    const rect = ref.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    glowRef.current.style.setProperty("--spot-x", `${x.toFixed(1)}%`);
    glowRef.current.style.setProperty("--spot-y", `${y.toFixed(1)}%`);
    glowRef.current.style.opacity = "1";
  }

  function handleLeave() {
    if (glowRef.current) glowRef.current.style.opacity = "0";
  }

  return (
    <div
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className={cn("relative overflow-hidden", className)}
    >
      <div
        ref={glowRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300"
        style={{
          background:
            "radial-gradient(460px circle at var(--spot-x, 50%) var(--spot-y, 50%), rgba(124, 74, 45, 0.09), transparent 70%)",
        }}
      />
      {children}
    </div>
  );
}

/** 3D Perspective Tilt Card (fine-pointer desktop only, zero layout shifts). */
export function TiltCard({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const finePointer = useFinePointer();

  function handleMove(e: React.MouseEvent<HTMLDivElement>) {
    if (reduced || !finePointer || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const rx = ((e.clientY - rect.top) / rect.height - 0.5) * -5;
    const ry = ((e.clientX - rect.left) / rect.width - 0.5) * 5;
    ref.current.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translate3d(0, -2px, 0)`;
  }

  function handleLeave() {
    if (ref.current) {
      ref.current.style.transform = "perspective(900px) rotateX(0deg) rotateY(0deg) translate3d(0, 0, 0)";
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
  const [split, setSplit] = useState(55);

  return (
    <div className="relative overflow-hidden rounded-[18px] border border-[var(--border)] bg-[var(--surface-alt)]">
      <div className="grid min-h-[260px] md:grid-cols-2">
        <div className="border-b border-[var(--border)] bg-[var(--surface)] p-6 md:border-b-0 md:border-r">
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
          className="bg-[var(--ink)] p-6 text-white transition-opacity duration-200"
          style={{ opacity: Math.max(0.6, split / 100 + 0.35) }}
        >
          <span className="rounded-full bg-[var(--accent)] px-3 py-1 text-11 font-semibold uppercase tracking-wide text-white">
            With Dropply B2B
          </span>
          <h3 className="mt-3 text-lg font-semibold text-white">{afterTitle}</h3>
          <ul className="mt-3 space-y-2 text-13 text-white/85">
            {afterPoints.map((pt) => (
              <li key={pt}>✓ {pt}</li>
            ))}
          </ul>
        </div>
      </div>

      <div className="flex items-center gap-3 border-t border-[var(--border)] bg-[var(--surface)] px-5 py-3">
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

/** GPU-only Exploded-View Architecture Stack (pure transform, zero marginTop reflow). */
export function ExplodedViewShowcase() {
  const [exploded, setExploded] = useState(true);
  const layers = [
    { label: "01 · Factory Catalog & Slab Pricing", sub: "Live MOQ cartons & HSN GST rates" },
    { label: "02 · Direct UPI & GST Tax Invoice", sub: "Zero gateway fee · CGST/SGST & IGST" },
    { label: "03 · Shiprocket & Delhivery Dispatch", sub: "Yamunanagar Hub (135001) · Live AWB" },
  ];

  return (
    <div className="rounded-[18px] border border-[var(--border)] bg-[var(--surface)] p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-12 font-semibold uppercase tracking-wide text-[var(--accent)]">
            Interactive Stack
          </div>
          <h3 className="mt-1 text-lg font-semibold text-[var(--ink)]">
            Zero-Inventory Fulfillment Architecture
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

      <div className="relative mt-6 flex flex-col gap-3">
        {layers.map((layer, idx) => (
          <motion.div
            key={layer.label}
            animate={{
              y: exploded ? 0 : idx * -20,
              scale: exploded ? 1 : 1 - idx * 0.03,
            }}
            transition={SPRING_SMOOTH}
            style={{ zIndex: layers.length - idx }}
            className="rounded-[14px] border border-[var(--border)] bg-[var(--surface-alt)] p-4 will-change-transform"
          >
            <div className="font-mono text-12 font-semibold text-[var(--accent)]">{layer.label}</div>
            <div className="mt-1 text-14 font-medium text-[var(--ink)]">{layer.sub}</div>
          </motion.div>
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

/** Stacked Partner Avatars that fan out smoothly via pure GPU translateX. */
export function AvatarFanOut({
  labels = ["YN", "JB", "AP", "AQ"],
}: {
  labels?: string[];
}) {
  const [hovered, setHovered] = useState(false);

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="inline-flex items-center"
    >
      <div className="flex items-center">
        {labels.map((lbl, idx) => (
          <motion.span
            key={lbl}
            animate={{ x: hovered ? idx * 4 : idx * -8 }}
            transition={SPRING_SNAPPY}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border-2 border-[var(--surface)] bg-[var(--ink)] font-mono text-11 font-semibold text-white will-change-transform"
          >
            {lbl}
          </motion.span>
        ))}
      </div>
      <span className="ml-1 text-12 font-medium text-[var(--muted)]">
        Verified Haryana &amp; NCR Trade Hubs
      </span>
    </div>
  );
}
