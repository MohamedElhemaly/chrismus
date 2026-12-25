"use client";

import React, { useState } from "react";
import { renderShareCard } from "@/lib/share-card";
import type { PublicPayload } from "@/lib/types";

type ShareState = "idle" | "working" | "shared" | "saved" | "error";

export function ShareCard({ slug, payload }: { slug: string; payload: PublicPayload }) {
  const [state, setState] = useState<ShareState>("idle");

  const link =
    typeof window !== "undefined" ? `${window.location.origin}/t/${slug}` : `/t/${slug}`;

  const share = async () => {
    if (state === "working") return;
    setState("working");
    try {
      const blob = await renderShareCard({
        yearText: payload.gate.yearText,
        heroTitle: payload.gate.heroTitle,
        fromName: payload.fromName,
        toName: payload.toName,
        photoUrl: payload.photos.gate.url,
        link,
      });
      const file = new File([blob], `shagratna-${slug}.jpg`, { type: "image/jpeg" });
      const text = `${payload.gate.yearText} — ${payload.gate.heroTitle}`;

      if (navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file], text, url: link });
          setState("shared");
        } catch (err) {
          if (err instanceof DOMException && err.name === "AbortError") {
            setState("idle");
            return;
          }
          throw err;
        }
        return;
      }

      const objectUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = objectUrl;
      a.download = file.name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 4000);
      try {
        await navigator.clipboard.writeText(link);
      } catch {
        /* clipboard is a bonus */
      }
      setState("saved");
    } catch {
      setState("error");
    }
  };

  return (
    <div className="share-wrap">
      <button
        id="share-btn"
        type="button"
        className="share-btn"
        onClick={() => void share()}
        disabled={state === "working"}
      >
        {state === "working" ? "بجهّز الصورة…" : "اعمل كارت وابعته"}
      </button>
      {state === "saved" && <p className="share-note">الصورة اتنزّلت، واللينك اتنسخ. ابعتها واتساب.</p>}
      {state === "shared" && <p className="share-note">تمام.</p>}
      {state === "error" && <p className="share-note is-error">مش قادر أعمل الصورة، جرّب تاني.</p>}
    </div>
  );
}
