"use client";

import React, { useEffect, useState } from "react";

export function SceneFly() {
  const [gone, setGone] = useState(false);
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (touched || gone) return;
    const id = window.setTimeout(() => setGone(true), 5200);
    return () => window.clearTimeout(id);
  }, [touched, gone]);

  const fly = () => {
    setTouched(true);
    setGone(true);
  };

  return (
    <section id="beat-fly" className="beat" aria-label="طيّرها">
      <button
        type="button"
        className={`fly-stage reveal${gone ? " gone" : ""}`}
        style={{ ["--i" as string]: 0 }}
        onClick={fly}
        aria-label="طيّر الحروف"
      >
        <span className="fly-letter fly-i">I</span>
        <span className="fly-letter fly-heart">♡</span>
        <span className="fly-letter fly-u">U</span>
        {!touched && <span className="cue">دوس</span>}
      </button>

      <div className="fly-cats" aria-hidden="true">
        <svg viewBox="0 0 80 70">
          <path d="M18 66 V44 c0-10 8-18 18-18 s18 8 18 18 v22 Z" fill="#1B0508" />
          <path d="M22 30 l-4-14 12 8 Z M54 30 l4-14 -12 8 Z" fill="#1B0508" />
          <circle cx="31" cy="42" r="2.2" fill="#F1DCA6" />
          <circle cx="45" cy="42" r="2.2" fill="#F1DCA6" />
          <path d="M60 66 c14 0 16-10 12-18" fill="none" stroke="#1B0508" strokeWidth="6" strokeLinecap="round" />
        </svg>
        <svg viewBox="0 0 80 70">
          <path d="M18 66 V46 c0-9 7-16 16-16 s16 7 16 16 v20 Z" fill="#2B070C" />
          <path d="M21 32 l-3-12 10 7 Z M50 32 l3-12 -10 7 Z" fill="#2B070C" />
          <circle cx="29" cy="44" r="2" fill="#F1DCA6" />
          <circle cx="41" cy="44" r="2" fill="#F1DCA6" />
        </svg>
      </div>
    </section>
  );
}
