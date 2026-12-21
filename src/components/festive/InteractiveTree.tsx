"use client";

import React, { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, X, ChevronDown, Check } from "lucide-react";
import { SnowCap } from "./SnowCap";
import type { OrnamentItem } from "@/lib/types";

interface InteractiveTreeProps {
  title: string;
  subtitle: string;
  ornaments: OrnamentItem[];
  onContinue: () => void;
}

// Well-balanced ornament coordinates inside a 320x360 SVG tree viewBox (in %)
const TREE_SLOTS = [
  { x: 50, y: 26 },
  { x: 40, y: 39 },
  { x: 61, y: 40 },
  { x: 32, y: 52 },
  { x: 51, y: 51 },
  { x: 69, y: 53 },
  { x: 26, y: 65 },
  { x: 43, y: 64 },
  { x: 60, y: 66 },
  { x: 75, y: 64 },
];

const FAIRY_LIGHTS = [
  { x: 160, y: 74, c: "#ffe9a8", d: 0 },
  { x: 136, y: 112, c: "#ffcf70", d: 0.4 },
  { x: 184, y: 114, c: "#fff2c9", d: 0.9 },
  { x: 118, y: 150, c: "#ff9b9b", d: 1.2 },
  { x: 158, y: 146, c: "#ffe9a8", d: 0.2 },
  { x: 202, y: 152, c: "#ffd166", d: 0.7 },
  { x: 96, y: 192, c: "#fff2c9", d: 1.5 },
  { x: 142, y: 188, c: "#ffcf70", d: 0.6 },
  { x: 178, y: 190, c: "#ff8c8c", d: 1.1 },
  { x: 224, y: 194, c: "#ffe9a8", d: 0.3 },
  { x: 78, y: 234, c: "#ffd166", d: 0.8 },
  { x: 122, y: 232, c: "#fff2c9", d: 1.4 },
  { x: 164, y: 228, c: "#ffe9a8", d: 0.5 },
  { x: 206, y: 234, c: "#ffcf70", d: 1.0 },
  { x: 242, y: 236, c: "#ff9b9b", d: 0.2 },
];

export function InteractiveTree({
  title,
  subtitle,
  ornaments,
  onContinue,
}: InteractiveTreeProps) {
  const [hungIds, setHungIds] = useState<string[]>([]);
  const [activeOrnament, setActiveOrnament] = useState<OrnamentItem | null>(null);
  const [justHungId, setJustHungId] = useState<string | null>(null);

  const boxOrnaments = useMemo(
    () => ornaments.filter((o) => !hungIds.includes(o.id)),
    [ornaments, hungIds]
  );

  const hungOrnaments = useMemo(
    () => ornaments.filter((o) => hungIds.includes(o.id)),
    [ornaments, hungIds]
  );

  const handleCloseModal = () => {
    if (activeOrnament && !hungIds.includes(activeOrnament.id)) {
      const idToHang = activeOrnament.id;
      setHungIds((prev) => [...prev, idToHang]);
      setJustHungId(idToHang);
      window.setTimeout(() => setJustHungId((cur) => (cur === idToHang ? null : cur)), 1400);
    }
    setActiveOrnament(null);
  };

  const handleHangAll = () => {
    setHungIds(ornaments.map((o) => o.id));
  };

  const allHung = ornaments.length > 0 && hungIds.length === ornaments.length;

  return (
    <section
      id="tree-section"
      className="relative flex flex-col items-center px-5 pt-16 pb-14"
    >
      {/* Heading */}
      <motion.div
        dir="rtl"
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 0.6 }}
        className="text-center mb-5"
      >
        <div className="inline-flex items-center gap-1.5 rounded-full border border-[#f5d59c]/30 bg-[#3f0707]/60 px-3 py-1 text-[11px] font-medium text-[#f5d59c] mb-3">
          <Sparkles className="w-3.5 h-3.5" />
          <span>{hungIds.length} / {ornaments.length}</span>
        </div>
        <h2 className="text-[28px] font-bold text-[#fff4e3] drop-shadow-[0_3px_12px_rgba(0,0,0,0.45)] leading-tight">
          {title}
        </h2>
        <p className="mt-1.5 text-[14px] text-[#f4d8c0]/90 max-w-[300px] mx-auto leading-relaxed">
          {subtitle}
        </p>
      </motion.div>

      {/* Christmas Tree Stage */}
      <div className="relative w-full max-w-[330px] aspect-[320/360] mx-auto select-none">
        {/* Soft warm glow behind tree */}
        <div
          className="absolute inset-x-8 top-10 bottom-14 rounded-full blur-3xl pointer-events-none"
          style={{
            background:
              "radial-gradient(circle, rgba(255, 206, 112, 0.24) 0%, rgba(190, 28, 32, 0.14) 55%, transparent 75%)",
          }}
        />

        {/* Illustrated 3D-style evergreen tree SVG */}
        <svg viewBox="0 0 320 360" className="w-full h-full overflow-visible drop-shadow-[0_18px_32px_rgba(0,0,0,0.55)]">
          <defs>
            <linearGradient id="treeTier1" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#2f854d" />
              <stop offset="55%" stopColor="#1b5e36" />
              <stop offset="100%" stopColor="#0f3820" />
            </linearGradient>
            <linearGradient id="treeTier2" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#277341" />
              <stop offset="60%" stopColor="#16502d" />
              <stop offset="100%" stopColor="#0c2f1a" />
            </linearGradient>
            <linearGradient id="treeTier3" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#206338" />
              <stop offset="65%" stopColor="#114024" />
              <stop offset="100%" stopColor="#092414" />
            </linearGradient>
            <linearGradient id="redPot" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#7a0d12" />
              <stop offset="35%" stopColor="#c81e28" />
              <stop offset="68%" stopColor="#a01219" />
              <stop offset="100%" stopColor="#5d080c" />
            </linearGradient>
            <linearGradient id="starGold" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fff6cf" />
              <stop offset="48%" stopColor="#f2c45a" />
              <stop offset="100%" stopColor="#b07718" />
            </linearGradient>
            <linearGradient id="tinselGold" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#f8e3a1" stopOpacity="0.2" />
              <stop offset="50%" stopColor="#f8e3a1" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#f8e3a1" stopOpacity="0.25" />
            </linearGradient>
          </defs>

          {/* Ground shadow */}
          <ellipse cx="160" cy="340" rx="68" ry="11" fill="rgba(0,0,0,0.42)" />

          {/* Red pot */}
          <path d="M126,286 L194,286 L184,336 Q160,342 136,336 Z" fill="url(#redPot)" />
          <rect x="120" y="276" width="80" height="14" rx="5" fill="#d32732" />
          <rect x="120" y="276" width="80" height="4" rx="2" fill="#f36c73" opacity="0.45" />
          {/* Golden band on pot */}
          <path d="M129,304 Q160,311 191,304 L190,311 Q160,318 130,311 Z" fill="url(#starGold)" opacity="0.92" />

          {/* Tree trunk */}
          <rect x="148" y="256" width="24" height="24" fill="#593118" rx="3" />

          {/* Bottom tier */}
          <path
            d="M160,152 C125,192 78,228 42,256 Q72,268 102,262 Q132,272 160,264 Q188,272 218,262 Q248,268 278,256 C242,228 195,192 160,152 Z"
            fill="url(#treeTier3)"
          />
          {/* Middle-bottom tier */}
          <path
            d="M160,108 C132,144 96,174 64,200 Q92,211 118,205 Q140,214 160,208 Q180,214 202,205 Q228,211 256,200 C224,174 188,144 160,108 Z"
            fill="url(#treeTier2)"
          />
          {/* Middle-top tier */}
          <path
            d="M160,68 C138,100 112,126 88,148 Q112,158 134,152 Q148,160 160,156 Q172,160 186,152 Q208,158 232,148 C208,126 182,100 160,68 Z"
            fill="url(#treeTier1)"
          />
          {/* Top crown */}
          <path
            d="M160,34 C146,60 128,82 110,100 Q132,109 160,103 Q188,109 210,100 C192,82 174,60 160,34 Z"
            fill="url(#treeTier1)"
          />

          {/* Soft snow dusting along branch tips */}
          <path d="M114,98 Q134,106 150,102" stroke="#f7fbff" strokeWidth="3.2" strokeLinecap="round" opacity="0.65" fill="none" />
          <path d="M174,103 Q192,107 206,99" stroke="#f7fbff" strokeWidth="3" strokeLinecap="round" opacity="0.6" fill="none" />
          <path d="M90,147 Q112,155 130,151" stroke="#f7fbff" strokeWidth="3.2" strokeLinecap="round" opacity="0.55" fill="none" />
          <path d="M192,151 Q212,156 229,147" stroke="#f7fbff" strokeWidth="3" strokeLinecap="round" opacity="0.55" fill="none" />
          <path d="M68,199 Q94,208 115,203" stroke="#f7fbff" strokeWidth="3.2" strokeLinecap="round" opacity="0.5" fill="none" />
          <path d="M206,204 Q228,209 252,199" stroke="#f7fbff" strokeWidth="3.2" strokeLinecap="round" opacity="0.5" fill="none" />

          {/* Sweeping golden ribbon garlands */}
          <path d="M126,98 Q160,118 198,102" fill="none" stroke="url(#tinselGold)" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M98,148 Q158,176 224,154" fill="none" stroke="url(#tinselGold)" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M72,202 Q156,238 250,206" fill="none" stroke="url(#tinselGold)" strokeWidth="3.5" strokeLinecap="round" />

          {/* Decorative tiny red & gold baubles */}
          <circle cx="145" cy="92" r="3.5" fill="#d62828" />
          <circle cx="176" cy="86" r="3" fill="#f3c669" />
          <circle cx="128" cy="136" r="4" fill="#f3c669" />
          <circle cx="192" cy="138" r="4" fill="#d62828" />
          <circle cx="106" cy="184" r="4.5" fill="#d62828" />
          <circle cx="216" cy="186" r="4.2" fill="#f3c669" />
          <circle cx="88" cy="242" r="4.6" fill="#f3c669" />
          <circle cx="232" cy="246" r="4.6" fill="#d62828" />

          {/* Twinkling fairy lights */}
          {FAIRY_LIGHTS.map((light, i) => (
            <circle
              key={`fl-${i}`}
              cx={light.x}
              cy={light.y}
              r="3.4"
              fill={light.c}
              className="fairy-light"
              style={
                {
                  "--twinkle-dur": `${1.9 + (i % 4) * 0.45}s`,
                  "--twinkle-delay": `${light.d}s`,
                  filter: `drop-shadow(0 0 6px ${light.c})`,
                } as React.CSSProperties
              }
            />
          ))}

          {/* Glowing Top Star */}
          <g transform="translate(160, 26)">
            <circle r="22" fill="#ffe69b" opacity="0.22" />
            <polygon
              points="0,-20 5.5,-6.5 20,-6 8.5,3 12.5,17 0,9 -12.5,17 -8.5,3 -20,-6 -5.5,-6.5"
              fill="url(#starGold)"
              style={{ filter: "drop-shadow(0 0 10px rgba(255, 224, 130, 0.85))" }}
            />
          </g>
        </svg>

        {/* Hung photo ornaments overlaid at slot positions */}
        {hungOrnaments.map((orn, idx) => {
          const slot = TREE_SLOTS[(orn.slotIndex ?? idx) % TREE_SLOTS.length];
          const isJustHung = justHungId === orn.id;
          return (
            <motion.button
              key={orn.id}
              type="button"
              onClick={() => setActiveOrnament(orn)}
              initial={{ scale: 0, y: 80, opacity: 0 }}
              animate={{
                scale: isJustHung ? [1.28, 0.95, 1] : 1,
                y: 0,
                opacity: 1,
              }}
              transition={{ type: "spring", stiffness: 260, damping: 18 }}
              style={{ left: `${slot.x}%`, top: `${slot.y}%` }}
              className="group absolute -translate-x-1/2 -translate-y-1/2 z-20 flex flex-col items-center focus:outline-none"
              aria-label={orn.caption || "Open ornament memory"}
            >
              <span className="h-2.5 w-[1.5px] bg-[#f4cf84]" />
              <span className="relative h-11 w-11 rounded-full border-2 border-[#f4cf84] bg-[#780e12] p-0.5 shadow-[0_6px_16px_rgba(0,0,0,0.65),0_0_12px_rgba(244,207,132,0.5)] transition-transform group-hover:scale-115 group-active:scale-95">
                <img
                  src={orn.imageUrl}
                  alt={orn.caption || "Memory ornament"}
                  className="h-full w-full rounded-full object-cover object-top"
                />
                {isJustHung && (
                  <span className="absolute inset-0 rounded-full ring-2 ring-[#ffe8a3] animate-ping" />
                )}
              </span>
            </motion.button>
          );
        })}
      </div>

      {/* Open Red Gift Box holding unhung ornaments */}
      <div className="relative w-full max-w-[330px] mt-1">
        <div className="relative mx-auto flex flex-col items-center">
          {/* Open tilted lid */}
          <div className="relative z-0 -mb-3 w-[84%] h-7 rounded-t-lg bg-gradient-to-b from-[#b91c22] to-[#7d0d12] border-t border-[#ff9292]/35 shadow-lg transform -rotate-[2.5deg]">
            <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-8 bg-gradient-to-b from-[#f7dc96] to-[#c79134]" />
            {/* Ribbon bow loops */}
            <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 flex items-center gap-0.5">
              <span className="h-4 w-5 rounded-full border-[3px] border-[#f4cf84] bg-[#d6a244]/50 -rotate-12" />
              <span className="h-4 w-5 rounded-full border-[3px] border-[#f4cf84] bg-[#d6a244]/50 rotate-12" />
            </div>
          </div>

          {/* Gift box interior + ornaments tray */}
          <div className="relative z-10 w-full rounded-2xl border border-[#f5d59c]/40 bg-gradient-to-b from-[#6e0b0f] via-[#8f1116] to-[#5a080b] p-4 shadow-[0_18px_36px_rgba(0,0,0,0.6),inset_0_8px_20px_rgba(20,0,0,0.45)]">
            {/* Golden vertical ribbon accents on box front */}
            <div className="pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 w-9 bg-gradient-to-r from-[#b88228] via-[#f5d78c] to-[#b88228] opacity-20" />

            {boxOrnaments.length > 0 ? (
              <>
                <p dir="rtl" className="text-center text-[12px] text-[#fae1c8]/90 mb-3 font-medium">
                  اضغطي على أي زينة عشان تشوفي الذكرى وتعلّقيها
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3.5">
                  {boxOrnaments.map((orn) => (
                    <motion.button
                      key={orn.id}
                      type="button"
                      layoutId={`box-${orn.id}`}
                      whileHover={{ y: -5, scale: 1.07 }}
                      whileTap={{ scale: 0.94 }}
                      onClick={() => setActiveOrnament(orn)}
                      className="group relative flex flex-col items-center focus:outline-none"
                    >
                      <span className="h-2.5 w-3.5 rounded-t-sm bg-gradient-to-r from-[#b88228] via-[#f8df9c] to-[#b88228] shadow-sm" />
                      <span className="relative h-14 w-14 rounded-full border-[2.5px] border-[#f4cf84] bg-[#fdf6e9] p-[2px] shadow-[0_8px_20px_rgba(0,0,0,0.5)]">
                        <img
                          src={orn.imageUrl}
                          alt={orn.caption || "Ornament"}
                          className="h-full w-full rounded-full object-cover object-top"
                        />
                        <span className="absolute inset-0 rounded-full bg-gradient-to-tr from-transparent via-white/10 to-white/35 pointer-events-none" />
                      </span>
                    </motion.button>
                  ))}
                </div>
              </>
            ) : (
              <div dir="rtl" className="flex flex-col items-center justify-center py-3 text-center">
                <div className="mb-1.5 flex h-8 w-8 items-center justify-center rounded-full bg-[#f4cf84]/20 text-[#f6d992]">
                  <Check className="h-4 w-4" />
                </div>
                <p className="text-[13.5px] font-semibold text-[#fff3e2]">
                  شجرتنا نورت بكل ذكرياتنا ✨
                </p>
                <p className="text-[11.5px] text-[#f3d4b8]/80 mt-0.5">
                  اضغطي على أي صورة على الشجرة عشان تشوفيها تاني
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Subtle actions under the gift box */}
        <div className="mt-5 flex items-center justify-center gap-3">
          {!allHung && boxOrnaments.length > 0 && (
            <button
              type="button"
              onClick={handleHangAll}
              className="rounded-full border border-[#f5d59c]/25 bg-white/5 px-3.5 py-1.5 text-[12px] text-[#f5d59c]/90 hover:bg-white/10 transition"
            >
              علّقيهم كلهم
            </button>
          )}
          <button
            type="button"
            onClick={onContinue}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/40 bg-white/15 px-5 py-2 text-[13px] font-semibold text-[#fff8ee] backdrop-blur-md shadow-[0_8px_22px_rgba(0,0,0,0.3)] transition hover:bg-white/25 active:scale-95"
          >
            <span dir="rtl">كمّلي باقي الحكاية</span>
            <ChevronDown className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Snow-topped Polaroid Preview Modal */}
      <AnimatePresence>
        {activeOrnament && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-5 backdrop-blur-sm"
            onClick={handleCloseModal}
          >
            <motion.div
              initial={{ scale: 0.84, y: 24, opacity: 0, rotate: -3 }}
              animate={{ scale: 1, y: 0, opacity: 1, rotate: 0 }}
              exit={{ scale: 0.5, y: -120, opacity: 0 }}
              transition={{ type: "spring", stiffness: 260, damping: 22 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-[320px] rounded-[6px] bg-[#fcf7ef] p-3.5 pb-5 pt-5 text-[#3a1616] polaroid-shadow"
            >
              {/* Snow cap */}
              <div className="absolute -top-4 left-0 right-0">
                <SnowCap className="h-9" />
              </div>

              <button
                type="button"
                onClick={handleCloseModal}
                aria-label="Close and hang ornament"
                className="absolute right-2.5 top-2.5 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-[#4c0707]/85 text-white shadow hover:bg-[#6a0e12] transition"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="aspect-square w-full overflow-hidden rounded-[3px] bg-[#eadcc9]">
                <img
                  src={activeOrnament.imageUrl}
                  alt={activeOrnament.caption || "Ornament memory"}
                  className="h-full w-full object-cover object-top"
                />
              </div>

              <div dir="rtl" className="mt-4 text-center px-1">
                {activeOrnament.dateLabel && (
                  <span className="inline-block rounded-full bg-[#751013]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#751013] mb-1.5">
                    {activeOrnament.dateLabel}
                  </span>
                )}
                <p
                  className="text-[15.5px] leading-relaxed text-[#3c1919]"
                  style={{ fontFamily: "var(--font-hand)" }}
                >
                  {activeOrnament.caption || "ذكرى حلوة بينا مش هنساها ❤️"}
                </p>
              </div>

              <button
                type="button"
                onClick={handleCloseModal}
                className="mt-4 w-full rounded-full bg-gradient-to-r from-[#7e1114] to-[#560709] py-2.5 text-[13.5px] font-bold text-[#fff6ea] shadow-md transition hover:brightness-110 active:scale-[0.98]"
              >
                {hungIds.includes(activeOrnament.id)
                  ? "إغلاق"
                  : "علّقيها على الشجرة ✨"}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
