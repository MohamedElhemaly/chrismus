"use client";

import React from "react";
import { motion } from "framer-motion";

interface HeartOrnamentProps {
  photoUrl: string;
  alt?: string;
}

export function HeartOrnament({ photoUrl, alt = "Couple photo" }: HeartOrnamentProps) {
  return (
    <motion.div
      className="relative flex flex-col items-center select-none"
      initial={{ y: -16, opacity: 0 }}
      animate={{ y: 0, opacity: 1, rotate: [0, -1.6, 1.6, 0] }}
      transition={{
        y: { duration: 0.7, ease: "easeOut" },
        opacity: { duration: 0.7 },
        rotate: { duration: 6.4, repeat: Infinity, ease: "easeInOut" },
      }}
      style={{ transformOrigin: "top center" }}
    >
      {/* Hanging golden thread */}
      <div className="h-10 w-[2px] bg-gradient-to-b from-[#d8a74c]/30 via-[#f3d48c] to-[#b98229] shadow-[0_0_8px_rgba(243,212,140,0.45)]" />

      {/* SVG heart-shaped glass ornament */}
      <div className="relative -mt-2 w-[236px] h-[230px] drop-shadow-[0_24px_38px_rgba(12,0,0,0.72)]">
        <svg viewBox="0 0 260 250" className="w-full h-full overflow-visible">
          <defs>
            <clipPath id="heartPhotoClip">
              <path d="M130,224 C124,218 28,155 24,94 C20,44 64,22 98,38 C113,45 123,58 130,70 C137,58 147,45 162,38 C196,22 240,44 236,94 C232,155 136,218 130,224 Z" />
            </clipPath>
            <linearGradient id="glassRim" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#ff8a80" />
              <stop offset="30%" stopColor="#c41920" />
              <stop offset="68%" stopColor="#750a0d" />
              <stop offset="100%" stopColor="#f5cf84" />
            </linearGradient>
            <linearGradient id="goldBow" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#ffefc2" />
              <stop offset="48%" stopColor="#e1af52" />
              <stop offset="100%" stopColor="#946317" />
            </linearGradient>
            <radialGradient id="glassSheen" cx="30%" cy="24%" r="60%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.48" />
              <stop offset="45%" stopColor="#ffffff" stopOpacity="0.06" />
              <stop offset="100%" stopColor="#000000" stopOpacity="0.28" />
            </radialGradient>
          </defs>

          {/* Outer glowing crimson rim */}
          <path
            d="M130,234 C123,227 17,160 13,92 C9,34 58,10 98,28 C114,35 124,48 130,60 C136,48 146,35 162,28 C202,10 251,34 247,92 C243,160 137,227 130,234 Z"
            fill="url(#glassRim)"
            opacity="0.96"
          />

          {/* Photo inside heart */}
          <image
            href={photoUrl}
            x="18"
            y="24"
            width="224"
            height="206"
            preserveAspectRatio="xMidYMid slice"
            clipPath="url(#heartPhotoClip)"
            aria-label={alt}
          />

          {/* Subtle glass dome shine & edge depth */}
          <path
            d="M130,224 C124,218 28,155 24,94 C20,44 64,22 98,38 C113,45 123,58 130,70 C137,58 147,45 162,38 C196,22 240,44 236,94 C232,155 136,218 130,224 Z"
            fill="url(#glassSheen)"
            stroke="#f5d48b"
            strokeWidth="2.5"
            strokeOpacity="0.72"
          />

          {/* Glossy curved highlight */}
          <path
            d="M46,96 C44,64 66,46 88,48"
            fill="none"
            stroke="#ffffff"
            strokeWidth="5.5"
            strokeLinecap="round"
            opacity="0.45"
          />
          <circle cx="96" cy="53" r="3" fill="#ffffff" opacity="0.58" />

          {/* Golden ornament cap */}
          <rect x="116" y="34" width="28" height="16" rx="4" fill="url(#goldBow)" stroke="#fff0c9" strokeWidth="1" />
          <circle cx="130" cy="28" r="7" fill="none" stroke="url(#goldBow)" strokeWidth="3.2" />

          {/* Golden satin bow */}
          <g transform="translate(130, 40)">
            <path d="M-2,0 C-26,-24 -48,-6 -34,12 C-24,24 -6,10 -2,4 Z" fill="url(#goldBow)" stroke="#9a681b" strokeWidth="1" />
            <path d="M2,0 C26,-24 48,-6 34,12 C24,24 6,10 2,4 Z" fill="url(#goldBow)" stroke="#9a681b" strokeWidth="1" />
            <path d="M-6,6 L-22,36 L-12,31 L-2,10 Z" fill="url(#goldBow)" />
            <path d="M6,6 L22,36 L12,31 L2,10 Z" fill="url(#goldBow)" />
            <ellipse cx="0" cy="2" rx="9" ry="7.5" fill="#f7dd97" stroke="#9e6d1d" strokeWidth="1.2" />
          </g>
        </svg>
      </div>
    </motion.div>
  );
}
