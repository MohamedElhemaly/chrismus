"use client";

import React, { useEffect, useState, useSyncExternalStore } from "react";

const DEFAULT_LYRICS = ["سنة جديدة… وانت معايا", "وكل اللي جاي أحلى"];

function subscribeMusic(onChange: () => void) {
  const music = document.getElementById("music") as HTMLAudioElement | null;
  if (!music) return () => {};
  music.addEventListener("play", onChange);
  music.addEventListener("pause", onChange);
  return () => {
    music.removeEventListener("play", onChange);
    music.removeEventListener("pause", onChange);
  };
}

function getMusicPlaying() {
  const music = document.getElementById("music") as HTMLAudioElement | null;
  return Boolean(music && !music.paused);
}

export function SceneSong({ lyrics, hasMusic }: { lyrics: string[]; hasMusic: boolean }) {
  const list = (lyrics.length > 0 ? lyrics : DEFAULT_LYRICS).slice(0, 4);
  const playing = useSyncExternalStore(subscribeMusic, getMusicPlaying, () => false);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (!playing || list.length === 0) return;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % list.length), 6000);
    return () => window.clearInterval(id);
  }, [playing, list.length]);

  const toggle = () => {
    const music = document.getElementById("music") as HTMLAudioElement | null;
    if (!music || !hasMusic) return;
    if (music.paused) {
      void music.play().catch(() => {});
    } else {
      music.pause();
    }
  };

  return (
    <section id="beat-song" className="beat" aria-label="أغنيتنا">
      <div className="song-card reveal" style={{ ["--i" as string]: 0 }}>
        <span className="ltr song-kicker">our song</span>
        <button
          type="button"
          id="song-play"
          className={`song-play${playing ? " is-playing" : ""}`}
          onClick={toggle}
          aria-label={playing ? "وقّف الموسيقى" : "شغّل الموسيقى"}
          disabled={!hasMusic}
        >
          {playing ? "❚❚" : "▶"}
        </button>
        <p className="song-line" aria-live="polite">
          {list[index]}
        </p>
        <div className="song-bars" aria-hidden="true">
          {Array.from({ length: 9 }).map((_, i) => (
            <span key={i} style={{ animationDelay: `${i * 0.11}s` }} />
          ))}
        </div>
      </div>
    </section>
  );
}
