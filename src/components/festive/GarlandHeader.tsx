"use client";

import React from "react";

export function GarlandHeader() {
  return (
    <div
      className="pointer-events-none fixed top-0 left-1/2 -translate-x-1/2 z-30 w-full max-w-[430px] h-[94px] overflow-hidden"
      aria-hidden="true"
    >
      {/* Draped pine garland */}
      <svg viewBox="0 0 430 96" className="w-full h-full overflow-visible">
        <defs>
          <linearGradient id="pineGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1b4d31" />
            <stop offset="100%" stopColor="#0e2c1b" />
          </linearGradient>
          <linearGradient id="goldOrn" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#f8e3a3" />
            <stop offset="50%" stopColor="#d8a346" />
            <stop offset="100%" stopColor="#8d5d1a" />
          </linearGradient>
          <radialGradient id="redBauble" cx="35%" cy="32%" r="70%">
            <stop offset="0%" stopColor="#ff6b6b" />
            <stop offset="45%" stopColor="#b91c1c" />
            <stop offset="100%" stopColor="#4f0606" />
          </radialGradient>
        </defs>

        {/* Main drooping pine bough */}
        <path
          d="M-10,6 Q65,42 145,16 Q215,38 285,15 Q355,40 440,5"
          fill="none"
          stroke="#0a2415"
          strokeWidth="22"
          strokeLinecap="round"
        />
        <path
          d="M-10,6 Q65,42 145,16 Q215,38 285,15 Q355,40 440,5"
          fill="none"
          stroke="url(#pineGrad)"
          strokeWidth="15"
          strokeLinecap="round"
        />
        {/* Pine needle tufts */}
        {[18, 48, 82, 114, 146, 178, 212, 246, 280, 314, 348, 382, 412].map((x, i) => {
          const y = i % 3 === 1 ? 26 : i % 3 === 2 ? 20 : 14;
          return (
            <g key={x} transform={`translate(${x}, ${y})`}>
              <line x1="0" y1="-4" x2="-9" y2="9" stroke="#245f3b" strokeWidth="2.4" strokeLinecap="round" />
              <line x1="0" y1="-4" x2="0" y2="11" stroke="#18472b" strokeWidth="2.4" strokeLinecap="round" />
              <line x1="0" y1="-4" x2="9" y2="9" stroke="#2b6e45" strokeWidth="2.4" strokeLinecap="round" />
            </g>
          );
        })}

        {/* Warm twinkling lights along garland */}
        {[34, 96, 160, 224, 294, 360, 404].map((x, i) => (
          <circle
            key={`gl-${x}`}
            cx={x}
            cy={i % 2 === 0 ? 22 : 16}
            r="3.2"
            fill="#ffe7a3"
            className="fairy-light"
            style={
              {
                "--twinkle-dur": `${2.1 + (i % 3) * 0.6}s`,
                "--twinkle-delay": `${i * 0.3}s`,
                filter: "drop-shadow(0 0 6px #ffd473)",
              } as React.CSSProperties
            }
          />
        ))}

        {/* Holly berry accents */}
        {[145, 285].map((x) => (
          <g key={`holly-${x}`} transform={`translate(${x}, 18)`}>
            <ellipse cx="-8" cy="-1" rx="7" ry="4" transform="rotate(-24 -8 -1)" fill="#2d7a47" />
            <ellipse cx="8" cy="-1" rx="7" ry="4" transform="rotate(24 8 -1)" fill="#236438" />
            <circle cx="-2.5" cy="1" r="2.8" fill="#d62828" />
            <circle cx="2.5" cy="1" r="2.8" fill="#ef233c" />
            <circle cx="0" cy="-2.2" r="2.8" fill="#b91c1c" />
          </g>
        ))}

        {/* 1. Tiny hanging tree ornament (left) */}
        <g className="sway-slow" style={{ transformOrigin: "44px 20px", "--sway-dur": "4.8s" } as React.CSSProperties}>
          <line x1="44" y1="20" x2="44" y2="44" stroke="url(#goldOrn)" strokeWidth="1.2" />
          <polygon points="44,41 34,58 54,58" fill="#2d7a47" />
          <polygon points="44,49 32,67 56,67" fill="#1e5e34" />
          <rect x="42" y="67" width="4" height="5" fill="#6b3d1e" rx="1" />
          <circle cx="44" cy="40" r="2.2" fill="#f7d781" />
          <circle cx="40" cy="54" r="1.6" fill="#ff6b6b" />
          <circle cx="48" cy="61" r="1.6" fill="#ffd97d" />
        </g>

        {/* 2. Hanging snowman charm */}
        <g className="sway-slow" style={{ transformOrigin: "108px 20px", "--sway-dur": "5.6s", "--sway-delay": "-1s" } as React.CSSProperties}>
          <line x1="108" y1="20" x2="108" y2="46" stroke="url(#goldOrn)" strokeWidth="1.2" />
          <circle cx="108" cy="62" r="8.5" fill="#fdfbf7" stroke="#e3d5c5" strokeWidth="1" />
          <circle cx="108" cy="50" r="6" fill="#ffffff" stroke="#e3d5c5" strokeWidth="1" />
          <rect x="101" y="54.5" width="14" height="3" rx="1.5" fill="#b91c1c" />
          <circle cx="106" cy="49" r="0.9" fill="#2b1b12" />
          <circle cx="110" cy="49" r="0.9" fill="#2b1b12" />
          <polygon points="108,50.5 112.5,51.5 108,52.2" fill="#e67e22" />
          <rect x="103" y="42" width="10" height="3.2" rx="1" fill="#2d1810" />
          <rect x="101" y="44.2" width="14" height="1.5" rx="0.7" fill="#2d1810" />
        </g>

        {/* 3. Hanging gold bells (center) */}
        <g className="sway-slow" style={{ transformOrigin: "214px 26px", "--sway-dur": "5.1s", "--sway-delay": "-2.1s" } as React.CSSProperties}>
          <line x1="214" y1="24" x2="214" y2="42" stroke="url(#goldOrn)" strokeWidth="1.2" />
          <g transform="translate(209, 52) rotate(-14)">
            <path d="M-6,7 C-6,-4 6,-4 6,7 Z" fill="url(#goldOrn)" />
            <circle cx="0" cy="7.5" r="2" fill="#7a4c13" />
          </g>
          <g transform="translate(219, 52) rotate(14)">
            <path d="M-6,7 C-6,-4 6,-4 6,7 Z" fill="url(#goldOrn)" />
            <circle cx="0" cy="7.5" r="2" fill="#7a4c13" />
          </g>
          {/* Red bow */}
          <path d="M214,44 C206,38 202,47 212,46 Z" fill="#c1121f" />
          <path d="M214,44 C222,38 226,47 216,46 Z" fill="#c1121f" />
          <circle cx="214" cy="44" r="2.3" fill="#ff4d6d" />
        </g>

        {/* 4. Hanging candy cane */}
        <g className="sway-slow" style={{ transformOrigin: "318px 21px", "--sway-dur": "4.9s", "--sway-delay": "-0.6s" } as React.CSSProperties}>
          <line x1="318" y1="21" x2="318" y2="40" stroke="url(#goldOrn)" strokeWidth="1.2" />
          <path
            d="M323,49 C323,42 312,42 312,49 L312,70"
            fill="none"
            stroke="#fffaf2"
            strokeWidth="5.4"
            strokeLinecap="round"
          />
          <path
            d="M323,49 C323,42 312,42 312,49 L312,70"
            fill="none"
            stroke="#c1121f"
            strokeWidth="5.2"
            strokeDasharray="4 4.5"
            strokeLinecap="round"
          />
        </g>

        {/* 5. Crimson glass bauble (right) */}
        <g className="sway-slow" style={{ transformOrigin: "386px 18px", "--sway-dur": "5.4s", "--sway-delay": "-1.5s" } as React.CSSProperties}>
          <line x1="386" y1="18" x2="386" y2="45" stroke="url(#goldOrn)" strokeWidth="1.2" />
          <rect x="382" y="43" width="8" height="4.5" rx="1.2" fill="url(#goldOrn)" />
          <circle cx="386" cy="57" r="10.5" fill="url(#redBauble)" />
          <ellipse cx="382" cy="53" rx="3.2" ry="2" transform="rotate(-25 382 53)" fill="rgba(255,255,255,0.52)" />
        </g>
      </svg>
    </div>
  );
}
