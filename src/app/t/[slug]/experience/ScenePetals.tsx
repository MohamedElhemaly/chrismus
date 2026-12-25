"use client";

import React, { useEffect, useState } from "react";

const AR_DIGITS = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];
const ar = (n: number) => String(n).replace(/\d/g, (d) => AR_DIGITS[Number(d)] ?? d);

const DEFAULT_REASONS = [
  "ضحكتك الصبح",
  "طريقتك وانت بتحكي عن يومك",
  "صوتك لما بتقول اسمي",
];

const PETAL_SPOTS = [
  { x: 26, y: 30 },
  { x: 48, y: 22 },
  { x: 70, y: 30 },
  { x: 34, y: 52 },
  { x: 62, y: 52 },
  { x: 44, y: 74 },
  { x: 70, y: 72 },
];

export function ScenePetals({
  reasons,
  bouquetUrl,
}: {
  reasons: string[];
  bouquetUrl: string;
}) {
  const list = (reasons.length > 0 ? reasons : DEFAULT_REASONS).slice(0, 7);
  const [open, setOpen] = useState<number | null>(null);
  const [seen, setSeen] = useState<number[]>([]);
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (touched || list.length === 0) return;
    let step = 0;
    const start = window.setTimeout(() => {
      setOpen(0);
      step = 1;
    }, 6000);
    const tick = window.setInterval(() => {
      if (step === 0) return;
      if (step >= list.length) {
        window.clearInterval(tick);
        return;
      }
      setOpen(step);
      step += 1;
    }, 3500);
    return () => {
      window.clearTimeout(start);
      window.clearInterval(tick);
    };
  }, [touched, list.length]);

  const pick = (index: number) => {
    setTouched(true);
    setOpen(index);
    setSeen((prev) => (prev.includes(index) ? prev : [...prev, index]));
  };

  return (
    <section id="beat-petals" className="beat" aria-label="ورقة ورقة">
      <div className="beat-header reveal" style={{ ["--i" as string]: 0 }}>
        <h2 className="beat-title">ورقة ورقة</h2>
        <p className="beat-sub">دوس على وردة، ورا كل واحدة سبب</p>
      </div>

      <div className="petal-stage reveal" style={{ ["--i" as string]: 1 }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="petal-bouquet" src={bouquetUrl} alt="" />
        {list.map((_, i) => (
          <button
            key={i}
            type="button"
            className={`petal-dot${seen.includes(i) ? " seen" : ""}${open === i ? " is-open" : ""}`}
            style={{ left: `${PETAL_SPOTS[i].x}%`, top: `${PETAL_SPOTS[i].y}%` }}
            onClick={() => pick(i)}
            aria-label={`افتح السبب ${i + 1}`}
          />
        ))}
        {!touched && <span className="cue">دوس على وردة</span>}
      </div>

      <div className="petal-card reveal" style={{ ["--i" as string]: 2 }} aria-live="polite">
        {open === null ? (
          <p className="petal-placeholder">كل وردة فيها سبب</p>
        ) : (
          <p className="petal-reason">{list[open]}</p>
        )}
        <p className="petal-count">
          {open === null ? "٠" : `${ar(seen.length || open + 1)} من ${ar(list.length)}`}
        </p>
      </div>
    </section>
  );
}
