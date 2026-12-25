"use client";

import React, { useEffect, useState } from "react";

export const BEATS = [
  { id: "beat-gate", label: "البوابة" },
  { id: "beat-message", label: "الرسالة" },
  { id: "beat-tree", label: "الشجرة" },
  { id: "beat-code", label: "سطر سطر" },
  { id: "beat-bouquet", label: "البوكيه" },
  { id: "beat-petals", label: "ورقة ورقة" },
  { id: "beat-envelope", label: "الظرف" },
  { id: "beat-post", label: "البوسطجية" },
  { id: "beat-letter", label: "الجواب" },
  { id: "beat-song", label: "أغنيتنا" },
  { id: "beat-memories", label: "الذكريات" },
  { id: "beat-fly", label: "طيّرها" },
  { id: "beat-close", label: "الختام" },
];

export function ProgressRail() {
  const [active, setActive] = useState<string>("beat-tree");

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(entry.target.id);
        }
      },
      { threshold: 0.35, rootMargin: "-30% 0px -40% 0px" }
    );
    BEATS.forEach((beat) => {
      const el = document.getElementById(beat.id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, []);

  const go = (id: string) => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById(id)?.scrollIntoView({
      behavior: reduced ? "auto" : "smooth",
      block: "start",
    });
  };

  return (
    <nav id="beat-rail" aria-label="مشاهد الصفحة">
      {BEATS.map((beat) => (
        <button
          key={beat.id}
          type="button"
          className={`rail-item${active === beat.id ? " is-active" : ""}`}
          onClick={() => go(beat.id)}
          aria-current={active === beat.id ? "true" : undefined}
        >
          <span className="rail-dot" aria-hidden="true" />
          <span className="rail-label">{beat.label}</span>
        </button>
      ))}
    </nav>
  );
}
