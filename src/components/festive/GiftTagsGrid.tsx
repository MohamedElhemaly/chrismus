"use client";

import React from "react";
import { motion } from "framer-motion";
import type { GiftTagItem } from "@/lib/types";

interface GiftTagsGridProps {
  tags: GiftTagItem[];
}

function TagDecoration({ badge }: { badge: GiftTagItem["badge"] }) {
  if (badge === "star") {
    return (
      <svg viewBox="0 0 24 24" className="w-5 h-5 text-[#c88d21] drop-shadow-sm" aria-hidden="true">
        <path
          fill="currentColor"
          d="M12 2l2.6 6.4L21 9l-5 4.4 1.5 6.6L12 16.5 6.5 20 8 13.4 3 9l6.4-.6L12 2z"
        />
      </svg>
    );
  }
  if (badge === "holly") {
    return (
      <svg viewBox="0 0 32 20" className="w-7 h-5" aria-hidden="true">
        <ellipse cx="9" cy="11" rx="7" ry="4" transform="rotate(-22 9 11)" fill="#2d7a47" />
        <ellipse cx="23" cy="11" rx="7" ry="4" transform="rotate(22 23 11)" fill="#236438" />
        <circle cx="13.5" cy="10.5" r="2.7" fill="#c1121f" />
        <circle cx="18.5" cy="10.5" r="2.7" fill="#e63946" />
        <circle cx="16" cy="7.2" r="2.7" fill="#9e0e18" />
      </svg>
    );
  }
  return null;
}

export function GiftTagsGrid({ tags }: GiftTagsGridProps) {
  if (!tags.length) return null;

  return (
    <section className="relative px-5 py-12">
      <div className="grid grid-cols-2 gap-x-4 gap-y-8 max-w-[380px] mx-auto">
        {tags.map((tag, idx) => {
          const isArabic = /[\u0600-\u06FF]/.test(tag.note);
          const rotate = idx % 2 === 0 ? -1.8 : 2.1;
          return (
            <motion.div
              key={tag.id}
              initial={{ opacity: 0, y: 20, rotate }}
              whileInView={{ opacity: 1, y: 0, rotate }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.55, delay: (idx % 4) * 0.06 }}
              className="relative flex flex-col items-center sway-slow"
              style={
                {
                  "--sway-dur": `${5 + (idx % 3) * 0.9}s`,
                  "--sway-delay": `${-(idx * 0.7)}s`,
                } as React.CSSProperties
              }
            >
              {/* Red hanging twine string */}
              <div className="w-[2px] h-7 bg-gradient-to-b from-[#d83138]/40 via-[#d83138] to-[#9b151a] rounded-full" />

              {/* Notched cardboard kraft gift tag */}
              <div
                className="relative w-full min-h-[132px] kraft-texture px-3.5 pt-7 pb-4 text-[#3b2010] shadow-[0_14px_28px_-10px_rgba(0,0,0,0.62)] flex flex-col items-center justify-center text-center"
                style={{
                  clipPath:
                    "polygon(18% 0%, 82% 0%, 100% 16%, 100% 100%, 0% 100%, 0% 16%)",
                  borderRadius: "4px",
                }}
              >
                {/* Brass eyelet ring */}
                <span className="absolute top-2.5 left-1/2 -translate-x-1/2 h-4 w-4 rounded-full border-[2.5px] border-[#9d6c37] bg-[#4a0809] shadow-inner" />

                {/* Subtle stitched inner border */}
                <span className="pointer-events-none absolute inset-[6px] top-[20px] rounded-sm border border-dashed border-[#6b4222]/30" />

                <p
                  dir={isArabic ? "rtl" : "ltr"}
                  className="relative z-10 text-[13px] font-semibold leading-relaxed text-[#381b0b]"
                  style={{
                    fontFamily: isArabic ? "var(--font-hand)" : "var(--font-playfair)",
                  }}
                >
                  {tag.note}
                </p>

                {tag.badge !== "none" && (
                  <div className="relative z-10 mt-2.5">
                    <TagDecoration badge={tag.badge} />
                  </div>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}
