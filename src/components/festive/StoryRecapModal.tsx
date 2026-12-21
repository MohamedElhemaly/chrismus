"use client";

import React, { useCallback, useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Pause, Play, ChevronLeft, ChevronRight } from "lucide-react";

export interface RecapSlide {
  id: string;
  imageUrl: string;
  caption: string;
  dateLabel?: string;
}

interface StoryRecapModalProps {
  open: boolean;
  slides: RecapSlide[];
  handleText: string;
  onClose: () => void;
}

const SLIDE_DURATION_MS = 5000;

export function StoryRecapModal({
  open,
  slides,
  handleText,
  onClose,
}: StoryRecapModalProps) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const safeIndex = slides.length ? Math.min(index, slides.length - 1) : 0;

  const goNext = useCallback(() => {
    setIndex((prev) => {
      if (prev + 1 >= slides.length) {
        onClose();
        return 0;
      }
      return prev + 1;
    });
  }, [slides.length, onClose]);

  const goPrev = useCallback(() => {
    setIndex((prev) => Math.max(0, prev - 1));
  }, []);

  useEffect(() => {
    if (!open || paused || slides.length === 0) return;
    const timer = window.setTimeout(goNext, SLIDE_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [open, paused, safeIndex, slides.length, goNext]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") goNext();
      if (e.key === "ArrowLeft") goPrev();
      if (e.key === " ") {
        e.preventDefault();
        setPaused((p) => !p);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose, goNext, goPrev]);

  const current = slides[safeIndex];

  return (
    <AnimatePresence>
      {open && current && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[90] flex items-center justify-center bg-[#120101]/95 backdrop-blur-md"
        >
          <div className="relative h-full w-full max-w-[430px] overflow-hidden bg-[#220404] sm:h-[92vh] sm:max-h-[820px] sm:rounded-3xl sm:border sm:border-white/15 shadow-2xl">
            {/* Background photo */}
            <AnimatePresence mode="wait">
              <motion.img
                key={current.id}
                src={current.imageUrl}
                alt={current.caption || "Story slide"}
                initial={{ opacity: 0, scale: 1.04 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.45 }}
                className="h-full w-full object-cover object-center"
              />
            </AnimatePresence>

            {/* Dark top/bottom scrims for legibility */}
            <div className="pointer-events-none absolute inset-x-0 top-0 h-36 bg-gradient-to-b from-black/75 via-black/30 to-transparent" />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-black/85 via-black/40 to-transparent" />

            {/* Top progress bars & controls */}
            <div className="absolute inset-x-0 top-0 z-20 p-4 pt-5">
              <div className="flex gap-1.5 mb-3">
                {slides.map((s, idx) => (
                  <div
                    key={s.id}
                    className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/30"
                  >
                    {idx < safeIndex ? (
                      <div className="h-full w-full bg-white" />
                    ) : idx === safeIndex ? (
                      <motion.div
                        key={`${current.id}-${paused ? "p" : "r"}`}
                        className="h-full bg-white"
                        initial={{ width: paused ? "50%" : "0%" }}
                        animate={{ width: paused ? "50%" : "100%" }}
                        transition={{
                          duration: paused ? 0 : SLIDE_DURATION_MS / 1000,
                          ease: "linear",
                        }}
                      />
                    ) : null}
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between text-white">
                <div className="flex flex-col">
                  <span className="text-[12.5px] font-semibold tracking-wide">
                    {handleText || "Our Story"}
                  </span>
                  {current.dateLabel && (
                    <span className="text-[11px] text-white/75">{current.dateLabel}</span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPaused((p) => !p)}
                    aria-label={paused ? "Resume story" : "Pause story"}
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur hover:bg-black/60"
                  >
                    {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close story"
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur hover:bg-black/60"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Tap left / right navigation zones */}
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous slide"
              className="absolute inset-y-24 left-0 z-10 w-1/3 flex items-center justify-start pl-3 text-white/0 hover:text-white/70 transition focus:outline-none"
            >
              <ChevronLeft className="h-7 w-7 drop-shadow" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Next slide"
              className="absolute inset-y-24 right-0 z-10 w-2/3 flex items-center justify-end pr-3 text-white/0 hover:text-white/70 transition focus:outline-none"
            >
              <ChevronRight className="h-7 w-7 drop-shadow" />
            </button>

            {/* Caption overlay */}
            <div dir="rtl" className="pointer-events-none absolute inset-x-0 bottom-0 z-20 p-6 pb-9 text-center">
              {current.caption && (
                <p
                  className="text-[18px] leading-relaxed text-[#fff8ee] drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]"
                  style={{ fontFamily: "var(--font-hand)" }}
                >
                  {current.caption}
                </p>
              )}
              <p className="mt-3 text-[11px] text-white/60 font-sans tracking-widest">
                {safeIndex + 1} / {slides.length}
              </p>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
