"use client";

import React, { useEffect, useState } from "react";
import { BEATS } from "./ProgressRail";

const VERBS: Record<string, string> = {
  "beat-gate": "اكتب كلمة السر اللي وصلك",
  "beat-message": "دوس على آخر رسالة",
  "beat-tree": "علّق الصور السبع على الشجرة",
  "beat-code": "دوس على الكود يخلص بسرعة",
  "beat-bouquet": "دوس على البوكيه يطلع أسرع",
  "beat-petals": "دوس على وردة تسمع سبب",
  "beat-envelope": "اختار ٣ طوابع واقفل الشمع",
  "beat-post": "دوس على صندوق البريد",
  "beat-letter": "اسحب الخطاب ودوس سطر سطر",
  "beat-song": "دوس play تسمع أغنيتنا",
  "beat-memories": "اخدش الصورة",
  "beat-fly": "دوس على الحروف تطير",
  "beat-close": "اختم التاجات واسمع الفويس",
};

export function HelpPill() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <button
        id="help-pill"
        type="button"
        onClick={() => setOpen(true)}
        aria-label="إيه اللي تقدر تعمله"
        aria-expanded={open}
      >
        ؟
      </button>
      {open && (
        <div
          className="help-sheet"
          role="dialog"
          aria-modal="true"
          aria-label="إيه اللي تقدر تعمله"
          onClick={() => setOpen(false)}
        >
          <div className="help-card" onClick={(e) => e.stopPropagation()}>
            <h2 className="help-title">في كل مشهد حاجة تعملها</h2>
            <ul className="help-list">
              {BEATS.map((beat) => (
                <li key={beat.id}>
                  <span className="help-beat">{beat.label}</span>
                  <span className="help-verb">{VERBS[beat.id] ?? ""}</span>
                </li>
              ))}
            </ul>
            <button type="button" className="help-close" onClick={() => setOpen(false)}>
              تمام
            </button>
          </div>
        </div>
      )}
    </>
  );
}
