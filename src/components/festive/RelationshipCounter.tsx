"use client";

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { SnowCap } from "./SnowCap";
import { getElapsedBreakdown, toArabicIndic } from "@/lib/format";

interface RelationshipCounterProps {
  title: string;
  startDateIso: string;
  subtitle: string;
}

export function RelationshipCounter({
  title,
  startDateIso,
  subtitle,
}: RelationshipCounterProps) {
  const [nowMs, setNowMs] = useState<number | null>(null);

  useEffect(() => {
    const tick = () => setNowMs(Date.now());
    const init = window.setTimeout(tick, 0);
    const id = window.setInterval(tick, 1000);
    return () => {
      window.clearTimeout(init);
      window.clearInterval(id);
    };
  }, []);

  const elapsed = getElapsedBreakdown(startDateIso, nowMs ?? new Date(startDateIso).getTime());

  const units = [
    { label: "يوم", value: toArabicIndic(elapsed.days) },
    { label: "ساعة", value: toArabicIndic(elapsed.hours, 2) },
    { label: "دقيقة", value: toArabicIndic(elapsed.minutes, 2) },
    { label: "ثانية", value: toArabicIndic(elapsed.seconds, 2) },
  ];

  return (
    <section className="relative flex flex-col items-center px-5 py-14">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 0.65 }}
        className="w-full max-w-[356px]"
      >
        {/* Hanging ropes & brass nail */}
        <div className="relative flex flex-col items-center mb-[-8px]">
          <div className="h-3.5 w-3.5 rounded-full bg-gradient-to-br from-[#f8e1a0] to-[#9b6a1e] shadow-[0_2px_6px_rgba(0,0,0,0.6)] z-10" />
          <svg viewBox="0 0 220 42" className="w-[220px] h-[42px] -mt-1.5 overflow-visible">
            <path d="M110,4 L24,42" stroke="#d5ae78" strokeWidth="3" strokeLinecap="round" />
            <path d="M110,4 L196,42" stroke="#d5ae78" strokeWidth="3" strokeLinecap="round" />
            <path d="M110,4 L24,42" stroke="#8a6234" strokeWidth="1" strokeDasharray="3 3" />
            <path d="M110,4 L196,42" stroke="#8a6234" strokeWidth="1" strokeDasharray="3 3" />
          </svg>
        </div>

        {/* Wooden hanging sign board */}
        <div className="relative rounded-2xl border-2 border-[#3c1e0c] px-4 pt-8 pb-6 wood-board">
          {/* Brass corner eyelets */}
          <span className="absolute top-3.5 left-5 h-3 w-3 rounded-full border border-[#f5d59c]/60 bg-[#2b1407] shadow-inner" />
          <span className="absolute top-3.5 right-5 h-3 w-3 rounded-full border border-[#f5d59c]/60 bg-[#2b1407] shadow-inner" />

          {/* Snow cap perched on top of the board */}
          <div className="pointer-events-none absolute -top-5 left-[-4px] right-[-4px]">
            <SnowCap className="h-10" />
          </div>

          <h2
            dir="rtl"
            className="text-center text-[25px] font-bold text-[#fff3de] drop-shadow-[0_2px_6px_rgba(0,0,0,0.5)] mb-4"
          >
            {title}
          </h2>

          {/* Counter tiles (RTL order: يوم | ساعة | دقيقة | ثانية) */}
          <div dir="rtl" className="grid grid-cols-4 gap-2">
            {units.map((unit) => (
              <div
                key={unit.label}
                className="flex flex-col items-center justify-center rounded-xl border border-[#f5d59c]/35 bg-[#2d1307]/65 py-3 px-1 shadow-inner"
              >
                <span className="tabular-nums text-[22px] sm:text-[24px] font-extrabold leading-none text-[#ffe9b5] drop-shadow-[0_1px_4px_rgba(0,0,0,0.45)]">
                  {nowMs === null ? "—" : unit.value}
                </span>
                <span className="mt-1.5 text-[11px] font-medium text-[#f2d6b6]/90">
                  {unit.label}
                </span>
              </div>
            ))}
          </div>

          {elapsed.isFuture && (
            <p dir="rtl" className="mt-3 text-center text-[11px] text-[#f4cf84]/90">
              العد التنازلي ليومنا الجاي ✨
            </p>
          )}
        </div>

        <p
          dir="rtl"
          className="mt-5 text-center text-[14.5px] font-medium text-[#fae3ca]/92 leading-relaxed px-2"
        >
          {subtitle}
        </p>
      </motion.div>
    </section>
  );
}
