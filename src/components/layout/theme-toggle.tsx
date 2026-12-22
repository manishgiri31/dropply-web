"use client";

import React, { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

/** Dark Mode Wipe toggle — expands theme transition from the toggle's coordinates. */
export function ThemeToggle() {
  const [dark, setDark] = useState(false);
  const [wiping, setWiping] = useState(false);

  useEffect(() => {
    const saved = window.localStorage.getItem("dropply-theme");
    const isDark = saved === "dark";
    setDark(isDark);
    document.documentElement.classList.toggle("dark", isDark);
    document.documentElement.classList.toggle("light", !isDark);
  }, []);

  function handleToggle(e: React.MouseEvent<HTMLButtonElement>) {
    const next = !dark;
    const x = `${e.clientX}px`;
    const y = `${e.clientY}px`;
    document.documentElement.style.setProperty("--wipe-x", x);
    document.documentElement.style.setProperty("--wipe-y", y);
    setWiping(true);

    document.documentElement.classList.toggle("dark", next);
    document.documentElement.classList.toggle("light", !next);
    window.localStorage.setItem("dropply-theme", next ? "dark" : "light");
    setDark(next);

    window.setTimeout(() => setWiping(false), 560);
  }

  return (
    <>
      {wiping && (
        <div
          aria-hidden="true"
          className="theme-ink-wipe pointer-events-none fixed inset-0 z-[9998] bg-[var(--accent)]/10"
        />
      )}
      <button
        type="button"
        onClick={handleToggle}
        aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
        className="grid h-10 w-10 place-items-center rounded-full text-[var(--ink-muted-80)] transition-colors hover:bg-[var(--surface-alt)] hover:text-[var(--accent)]"
      >
        {dark ? <Sun size={18} /> : <Moon size={18} />}
      </button>
    </>
  );
}
