"use client";

import React, { useEffect, useState } from "react";

const DEFAULT_MESSAGES = [
  "صباح الخير…",
  "فيه حاجة مستنياك تحت",
  "دوس هنا، الشجرة مستنياك",
];

export function SceneMessage({ messages }: { messages: string[] }) {
  const bubbles = (messages.length > 0 ? messages : DEFAULT_MESSAGES).slice(0, 3);
  const [arrived, setArrived] = useState(0);
  const [grown, setGrown] = useState(false);
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    const timers = bubbles.map((_, i) =>
      window.setTimeout(() => setArrived((n) => Math.max(n, i + 1)), 240 + i * 520)
    );
    return () => timers.forEach((id) => window.clearTimeout(id));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bubbles.length]);

  useEffect(() => {
    if (touched) return;
    const id = window.setTimeout(() => setGrown(true), 5200);
    return () => window.clearTimeout(id);
  }, [touched]);

  const grow = () => {
    setTouched(true);
    setGrown(true);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.setTimeout(() => {
      document
        .getElementById("beat-tree")
        ?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    }, 900);
  };

  return (
    <section id="beat-message" className="beat" aria-label="الرسالة">
      <div className={`msg-thread reveal${grown ? " grown" : ""}`} style={{ ["--i" as string]: 0 }}>
        {bubbles.map((text, i) => (
          <div
            key={i}
            className={`msg-bubble${i < arrived ? " in" : ""}${i === bubbles.length - 1 ? " is-last" : ""}`}
            style={{ transitionDelay: `${i * 90}ms` }}
          >
            <span>{text}</span>
          </div>
        ))}

        <button
          type="button"
          className="msg-open"
          onClick={grow}
          aria-label="افتح الشجرة"
        >
          <svg className="msg-sprout" viewBox="0 0 120 170" aria-hidden="true">
            <path d="M60 168 V96" stroke="#D8B26A" strokeWidth="5" fill="none" strokeLinecap="round" />
            <path d="M60 120 L34 104 M60 132 L86 116" stroke="#8C9E7E" strokeWidth="4" fill="none" strokeLinecap="round" />
            <path d="M60 96 L30 74 L48 70 L60 46 L72 70 L90 74 Z" fill="#587C50" />
            <path d="M60 70 L36 50 L52 48 L60 28 L68 48 L84 50 Z" fill="#43633D" />
            <path d="M60 46 L44 30 L56 30 L60 14 L64 30 L76 30 Z" fill="#587C50" />
            <circle cx="60" cy="12" r="5" fill="#F1DCA6" />
          </svg>
          {!touched && <span className="cue">دوس</span>}
        </button>
      </div>
    </section>
  );
}
