"use client";

import React from "react";

interface SnowCapProps {
  className?: string;
  fill?: string;
}

export function SnowCap({ className = "", fill = "#ffffff" }: SnowCapProps) {
  return (
    <svg
      viewBox="0 0 360 44"
      preserveAspectRatio="none"
      className={`pointer-events-none select-none w-full ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="snowCapShade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={fill} />
          <stop offset="72%" stopColor="#f5f8fc" />
          <stop offset="100%" stopColor="#dce5f0" />
        </linearGradient>
      </defs>
      <path
        d="M0,22 C16,12 32,6 54,10 C70,13 80,6 98,5 C120,4 134,12 154,10 C176,8 190,2 214,4 C236,6 248,14 270,10 C292,6 312,4 334,12 C346,16 355,19 360,22 L360,28 C349,33 338,24 326,30 C316,35 304,40 295,30 C288,22 276,28 266,35 C255,42 246,32 234,27 C222,22 208,36 196,38 C184,40 174,26 160,25 C144,24 132,37 118,35 C106,33 96,24 84,27 C72,30 62,40 50,35 C38,30 28,22 14,30 C7,34 3,31 0,27 Z"
        fill="url(#snowCapShade)"
        style={{ filter: "drop-shadow(0 3px 3px rgba(72, 22, 22, 0.14))" }}
      />
      <ellipse cx="78" cy="11" rx="22" ry="3.5" fill="#ffffff" opacity="0.9" />
      <ellipse cx="206" cy="9" rx="26" ry="3.2" fill="#ffffff" opacity="0.88" />
      <ellipse cx="312" cy="12" rx="18" ry="2.8" fill="#ffffff" opacity="0.82" />
    </svg>
  );
}
