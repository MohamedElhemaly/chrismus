"use client";

import React from "react";
import { Volume2, VolumeX } from "lucide-react";

interface AudioToggleProps {
  isPlaying: boolean;
  onToggle: () => void;
  title?: string;
}

export function AudioToggle({ isPlaying, onToggle, title }: AudioToggleProps) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={isPlaying ? "Mute background music" : "Play background music"}
      title={title ? (isPlaying ? `Pause: ${title}` : `Play: ${title}`) : undefined}
      className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-full border border-[#f5d59c]/40 bg-[#4d090b]/85 px-3.5 py-2.5 text-[#fdf6e9] shadow-[0_10px_28px_rgba(0,0,0,0.55)] backdrop-blur-md transition-all hover:scale-105 hover:bg-[#6a1013] active:scale-95"
    >
      {isPlaying ? (
        <div className="flex items-end gap-[2.5px] h-4 w-4 justify-center" aria-hidden="true">
          <span
            className="eq-bar w-[2.5px] h-full rounded-full bg-[#f4cf84]"
            style={{ "--eq-dur": "0.65s", "--eq-delay": "0s" } as React.CSSProperties}
          />
          <span
            className="eq-bar w-[2.5px] h-full rounded-full bg-[#f4cf84]"
            style={{ "--eq-dur": "0.85s", "--eq-delay": "-0.2s" } as React.CSSProperties}
          />
          <span
            className="eq-bar w-[2.5px] h-full rounded-full bg-[#f4cf84]"
            style={{ "--eq-dur": "0.55s", "--eq-delay": "-0.4s" } as React.CSSProperties}
          />
        </div>
      ) : (
        <VolumeX className="h-4 w-4 text-[#f5d59c]/85" />
      )}
      <span className="hidden sm:inline text-[11px] font-medium tracking-wide text-[#fdf6e9]/90">
        {isPlaying ? "On" : "Muted"}
      </span>
      <Volume2 className="hidden" />
    </button>
  );
}
