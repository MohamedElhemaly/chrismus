"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import type { StorySlide } from "@/lib/types";

const SLIDE_MS = 5000;
const AR_DIGITS = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];
const ar = (n: number) => String(n).replace(/\d/g, (d) => AR_DIGITS[Number(d)] ?? d);

interface StoryPlayerProps {
  slides: StorySlide[];
  coverUrl: string;
  fromName: string;
  closing: { title: string; body: string };
}

export function StoryPlayer({ slides, coverUrl, fromName, closing }: StoryPlayerProps) {
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [paused, setPaused] = useState(false);
  const [closingStep, setClosingStep] = useState(false);
  const [reduced, setReduced] = useState(false);

  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const closingCloseRef = useRef<HTMLButtonElement | null>(null);
  const scrollYRef = useRef(0);
  const pausedRef = useRef(false);
  const reducedRef = useRef(false);

  const total = slides.length;

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      reducedRef.current = mq.matches;
      setReduced(mq.matches);
    };
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const close = useCallback(() => {
    setOpen(false);
    setClosingStep(false);
    document.documentElement.style.overflow = "";
    const y = scrollYRef.current;
    window.requestAnimationFrame(() => {
      window.scrollTo({ top: y, behavior: "auto" });
      triggerRef.current?.focus({ preventScroll: true });
    });
  }, []);

  const finish = useCallback(() => {
    if (closing.title.trim() || closing.body.trim()) {
      setClosingStep(true);
      return;
    }
    close();
  }, [closing.title, closing.body, close]);

  const goNext = useCallback(() => {
    if (index + 1 >= total) {
      finish();
      return;
    }
    setIndex(index + 1);
  }, [index, total, finish]);

  const goPrev = useCallback(() => {
    setIndex((i) => (i > 0 ? i - 1 : 0));
  }, []);

  const openStory = () => {
    if (total === 0) return;
    scrollYRef.current = window.scrollY;
    document.documentElement.style.overflow = "hidden";
    setIndex(0);
    setProgress(0);
    setPaused(false);
    setClosingStep(false);
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return;
    (closingStep ? closingCloseRef.current : closeRef.current)?.focus({ preventScroll: true });
  }, [open, closingStep]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        close();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        goNext();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        goPrev();
      } else if (e.key === " ") {
        e.preventDefault();
        setPaused((p) => !p);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, close, goNext, goPrev]);

  useEffect(() => {
    if (!open) return;
    const onVisibility = () => setPaused(document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [open]);

  useEffect(() => {
    if (!open || closingStep) return;
    let raf = 0;
    let elapsed = 0;
    let last = performance.now();
    const tick = (now: number) => {
      if (!pausedRef.current) elapsed += now - last;
      last = now;
      const p = Math.min(1, elapsed / SLIDE_MS);
      if (!reducedRef.current) setProgress(p);
      if (p >= 1) {
        goNext();
        return;
      }
      raf = window.requestAnimationFrame(tick);
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [open, closingStep, index, goNext]);

  const current = slides[Math.min(index, Math.max(0, total - 1))];

  return (
    <>
      {total > 0 && (
        <button
          id="story-btn"
          ref={triggerRef}
          className="story-ring reveal"
          style={{ ["--i" as string]: 5 }}
          type="button"
          onClick={openStory}
          aria-label="افتح الاستوري"
        >
          <span className="story-ring-avatar">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={coverUrl}
              alt=""
              onError={(e) => {
                e.currentTarget.style.display = "none";
              }}
            />
          </span>
          <span className="story-ring-label">
            <span className="ltr">story</span>
          </span>
          <span className="story-ring-count">{ar(total)} سلايد</span>
        </button>
      )}

      {open && (
        <div
          id="story-overlay"
          className="story-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="الاستوري"
          dir="rtl"
          onPointerDown={() => setPaused(true)}
          onPointerUp={() => setPaused(false)}
          onPointerCancel={() => setPaused(false)}
          onPointerLeave={() => setPaused(false)}
        >
          <div className="story-stage">
            {!closingStep && (
              <>
                <div className="story-progress" aria-hidden="true">
                  {slides.map((slide, i) => (
                    <span key={slide.id} className="story-seg">
                      <span
                        className="story-seg-fill"
                        style={{
                          transform: `scaleX(${
                            i < index ? 1 : i === index ? (reduced ? 1 : progress) : 0
                          })`,
                        }}
                      />
                    </span>
                  ))}
                </div>

                <div className="story-head">
                  <span className="story-handle">{fromName ? `من ${fromName}` : "حكايتنا"}</span>
                  <button
                    id="story-close"
                    ref={closeRef}
                    className="story-close"
                    type="button"
                    onClick={close}
                    aria-label="اقفل الاستوري"
                  >
                    ×
                  </button>
                </div>

                {current && (
                  <div className="story-slide" key={current.id}>
                    {current.kind === "photo" && current.imageUrl ? (
                      <>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img className="story-photo" src={current.imageUrl} alt="" />
                        {current.caption ? <p className="story-caption">{current.caption}</p> : null}
                      </>
                    ) : (
                      <div className={`story-text bg-${current.bgColor}`}>
                        <p>{current.caption}</p>
                      </div>
                    )}
                  </div>
                )}

                <button
                  className="story-zone story-zone-next"
                  type="button"
                  onClick={goNext}
                  aria-label="السلايد اللي بعده"
                />
                <button
                  className="story-zone story-zone-prev"
                  type="button"
                  onClick={goPrev}
                  aria-label="السلايد اللي قبله"
                />

                <p className="story-count" aria-hidden="true">
                  {ar(index + 1)} / {ar(total)}
                </p>
              </>
            )}

            {closingStep && (
              <div className="story-closing">
                {closing.title ? <h2 className="story-closing-title">{closing.title}</h2> : null}
                {closing.body ? <p className="story-closing-body">{closing.body}</p> : null}
                <button
                  id="story-closing-close"
                  ref={closingCloseRef}
                  className="story-closing-btn"
                  type="button"
                  onClick={close}
                >
                  اقفل
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
