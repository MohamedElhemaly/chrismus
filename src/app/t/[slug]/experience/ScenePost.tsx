"use client";

import React, { useEffect, useState } from "react";

export function ScenePost() {
  const [state, setState] = useState<"idle" | "flying" | "in">("idle");

  useEffect(() => {
    if (state !== "idle") return;
    const id = window.setTimeout(() => setState("flying"), 900);
    return () => window.clearTimeout(id);
  }, [state]);

  useEffect(() => {
    if (state !== "flying") return;
    const id = window.setTimeout(() => setState("in"), 1400);
    return () => window.clearTimeout(id);
  }, [state]);

  return (
    <section id="beat-post" className="beat" aria-label="البوسطجية">
      <div
        className={`post-scene reveal${state === "in" ? " is-in" : ""}`}
        style={{ ["--i" as string]: 0 }}
      >
        <svg className="post-mailbox" viewBox="0 0 160 200" aria-hidden="true">
          <rect x="76" y="96" width="8" height="104" fill="#8A6A50" />
          <rect x="30" y="40" width="100" height="62" rx="26" fill="#A61B2B" />
          <rect x="30" y="40" width="100" height="62" rx="26" fill="none" stroke="#D8B26A" strokeWidth="2" />
          <rect className="post-slot" x="44" y="62" width="72" height="9" rx="4" fill="#2B070C" />
          <rect x="34" y="102" width="92" height="6" rx="3" fill="#8A6A50" />
          <path d="M126 44 v22 h-10" stroke="#D8B26A" strokeWidth="3" fill="none" strokeLinecap="round" />
        </svg>

        <div className="post-envelope" aria-hidden="true">
          <svg viewBox="0 0 120 80">
            <rect x="1" y="1" width="118" height="78" rx="6" fill="#FBF2E0" stroke="#E0CFAF" strokeWidth="2" />
            <path d="M1 8 L60 46 L119 8" fill="none" stroke="#E0CFAF" strokeWidth="2" />
            <circle cx="60" cy="52" r="9" fill="#A61B2B" />
          </svg>
        </div>

        <button
          type="button"
          className="post-open"
          onClick={() => setState("in")}
          aria-label="افتح صندوق البريد"
        />
        {state !== "in" && <span className="cue">دوس على الصندوق</span>}
      </div>
    </section>
  );
}
