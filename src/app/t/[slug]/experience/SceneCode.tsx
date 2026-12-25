"use client";

import React, { useEffect, useState } from "react";

const CODE_LINES = [
  "TULIP_M  = bezier(knot, 0.95, 0.5, s)",
  "petal    = cos(u * 14) * 0.12 + sin(v * wave) ** 3",
  "bow      = mix(PALE, ROSE, 0.4)",
  "color    = mix(color, rgb(PETAL_BASE), 0.85)",
  "bloom    = smoothstep(0.22, 0.62, s)",
];

export function SceneCode() {
  const [lineIdx, setLineIdx] = useState(0);
  const [charIdx, setCharIdx] = useState(0);
  const [petals, setPetals] = useState(0);
  const [skipped, setSkipped] = useState(false);

  useEffect(() => {
    if (skipped || lineIdx >= CODE_LINES.length) return;
    const line = CODE_LINES[lineIdx];
    if (charIdx < line.length) {
      const id = window.setTimeout(() => setCharIdx((c) => c + 1), 26);
      return () => window.clearTimeout(id);
    }
    const id = window.setTimeout(() => {
      setPetals((p) => Math.min(CODE_LINES.length, p + 1));
      setLineIdx((l) => l + 1);
      setCharIdx(0);
    }, 240);
    return () => window.clearTimeout(id);
  }, [lineIdx, charIdx, skipped]);

  const skipAll = () => {
    setSkipped(true);
    setPetals(CODE_LINES.length);
  };

  return (
    <section id="beat-code" className="beat" aria-label="سطر سطر">
      <div className="code-head reveal" style={{ ["--i" as string]: 0 }}>
        <span className="ltr code-kicker">the recipe</span>
        <h2 className="beat-title">سطر سطر</h2>
        <p className="beat-sub">كل سطر بيبقى وردة</p>
      </div>

      <button
        type="button"
        className="code-panel reveal"
        style={{ ["--i" as string]: 1 }}
        onClick={skipAll}
        aria-label="خلّص الكود"
      >
        {CODE_LINES.map((line, i) => (
          <span key={i} className={`code-line${i < lineIdx ? " done" : ""}`}>
            <span className="code-num ltr">{i + 1}</span>
            <span className="ltr">
              {i < lineIdx ? line : i === lineIdx ? line.slice(0, charIdx) : ""}
            </span>
            {i === lineIdx && !skipped && <span className="code-caret" aria-hidden="true" />}
          </span>
        ))}
      </button>

      <div className="code-petals" aria-hidden="true">
        {Array.from({ length: petals }).map((_, i) => (
          <span key={i} className="code-petal" style={{ animationDelay: `${i * 60}ms` }} />
        ))}
      </div>

      <p className="beat-sub code-foot reveal" style={{ ["--i" as string]: 2 }}>
        {petals >= CODE_LINES.length ? "الورد جاهز… كمّل لتحت" : "دوس على الكود يخلص بسرعة"}
      </p>
    </section>
  );
}
