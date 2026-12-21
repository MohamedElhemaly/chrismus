"use client";

import React from "react";

const FLAKES = Array.from({ length: 34 }, (_, idx) => {
  // Deterministic pseudo-random values so SSR & hydration match perfectly
  const seed = (idx * 9301 + 49297) % 233280;
  const r1 = seed / 233280;
  const r2 = ((idx * 3571 + 12347) % 233280) / 233280;
  const r3 = ((idx * 7919 + 8191) % 233280) / 233280;
  return {
    id: idx,
    left: `${(idx * 3.1 + r1 * 2.5) % 100}%`,
    size: 2.5 + r2 * 5.2,
    opacity: 0.25 + r3 * 0.55,
    duration: `${9 + r1 * 12}s`,
    delay: `${-(r2 * 18)}s`,
    drift: `${(r3 - 0.5) * 44}px`,
    isStar: idx % 7 === 0,
  };
});

export function Snowfall() {
  return (
    <div
      className="pointer-events-none fixed inset-0 z-10 overflow-hidden"
      aria-hidden="true"
    >
      {FLAKES.map((flake) => (
        <span
          key={flake.id}
          className="snowflake absolute top-0 will-change-transform"
          style={
            {
              left: flake.left,
              width: `${flake.size}px`,
              height: `${flake.size}px`,
              opacity: flake.opacity,
              animationDuration: flake.duration,
              animationDelay: flake.delay,
              "--drift": flake.drift,
            } as React.CSSProperties
          }
        >
          {flake.isStar ? (
            <svg viewBox="0 0 24 24" className="w-full h-full text-white/95 drop-shadow-[0_0_4px_rgba(255,255,255,0.8)]">
              <path
                fill="currentColor"
                d="M12 1l1.6 6.2L19.5 4l-3.2 5.9L23 12l-6.7 2.1 3.2 5.9-5.9-3.2L12 23l-1.6-6.2L4.5 20l3.2-5.9L1 12l6.7-2.1L4.5 4l5.9 3.2z"
              />
            </svg>
          ) : (
            <span className="block w-full h-full rounded-full bg-white shadow-[0_0_6px_rgba(255,255,255,0.75)]" />
          )}
        </span>
      ))}
    </div>
  );
}
