"use client";

import React, { useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Lock, ChevronRight, Snowflake, Sparkles } from "lucide-react";
import { Snowfall } from "./Snowfall";
import { GarlandHeader } from "./GarlandHeader";
import { AudioToggle } from "./AudioToggle";
import { HeartOrnament } from "./HeartOrnament";
import { SnowCap } from "./SnowCap";
import { InteractiveTree } from "./InteractiveTree";
import { RelationshipCounter } from "./RelationshipCounter";
import { GiftTagsGrid } from "./GiftTagsGrid";
import { StoryRecapModal, type RecapSlide } from "./StoryRecapModal";
import type { PublicGiftPayload } from "@/lib/types";

interface GiftExperienceProps {
  initialData: PublicGiftPayload;
}

export function GiftExperience({ initialData }: GiftExperienceProps) {
  const [unlocked, setUnlocked] = useState(initialData.unlocked);
  const [content, setContent] = useState(initialData.content);
  const [gate] = useState(initialData.gate);

  const [password, setPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [shakeTick, setShakeTick] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const [stage, setStage] = useState<"letter" | "journey">("letter");
  const [storyOpen, setStoryOpen] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const polaroidsRef = useRef<HTMLElement | null>(null);
  const journeyRef = useRef<HTMLDivElement | null>(null);

  const activeAudioUrl = content?.settings.audioUrl ?? gate.audioUrl;
  const activeAudioTitle = content?.settings.audioTitle ?? gate.audioTitle;

  const tryPlayAudio = async () => {
    const el = audioRef.current;
    if (!el || !activeAudioUrl) return;
    try {
      el.volume = 0.55;
      await el.play();
      setIsPlaying(true);
    } catch {
      // Browser autoplay policy blocked; user can toggle manually
      setIsPlaying(false);
    }
  };

  const toggleAudio = async () => {
    const el = audioRef.current;
    if (!el || !activeAudioUrl) return;
    if (el.paused) {
      await tryPlayAudio();
    } else {
      el.pause();
      setIsPlaying(false);
    }
  };

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password.trim() || submitting) return;
    setSubmitting(true);
    setErrorMsg("");

    try {
      const res = await fetch("/api/unlock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg("كلمة السر مش صح.. جربي تاني ❤️");
        setShakeTick((t) => t + 1);
        setSubmitting(false);
        return;
      }

      setContent(json.content);
      setUnlocked(true);
      setStage("letter");
      await tryPlayAudio();
    } catch {
      setErrorMsg("حصل خطأ بسيط، جربي تاني");
      setShakeTick((t) => t + 1);
    } finally {
      setSubmitting(false);
    }
  };

  const handleNextFromLetter = () => {
    setStage("journey");
    window.setTimeout(() => {
      journeyRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 120);
  };

  const handleContinueFromTree = () => {
    polaroidsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const storySlides = useMemo<RecapSlide[]>(() => {
    if (!content) return [];
    if (content.settings.storyUseGallery && content.polaroids.length > 0) {
      return content.polaroids.map((p) => ({
        id: p.id,
        imageUrl: p.imageUrl,
        caption: p.caption,
        dateLabel: p.dateLabel,
      }));
    }
    if (content.storySlides.length > 0) {
      return content.storySlides.map((s) => ({
        id: s.id,
        imageUrl: s.imageUrl,
        caption: s.caption,
        dateLabel: s.dateLabel,
      }));
    }
    return content.polaroids.map((p) => ({
      id: p.id,
      imageUrl: p.imageUrl,
      caption: p.caption,
      dateLabel: p.dateLabel,
    }));
  }, [content]);

  return (
    <div className="desktop-backdrop min-h-screen w-full flex justify-center relative overflow-x-hidden">
      {/* Hidden looping background audio */}
      {activeAudioUrl && (
        <audio
          ref={audioRef}
          src={activeAudioUrl}
          loop
          preload="metadata"
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
        />
      )}

      {/* Subtle ambient snowflakes across full viewport */}
      <Snowfall />

      {/* Centered mobile-first gift app frame */}
      <main className="festive-bg relative z-20 w-full max-w-[430px] min-h-screen shadow-[0_0_90px_rgba(0,0,0,0.85)] sm:border-x sm:border-[#f5d59c]/15 overflow-x-hidden">
        {/* Fixed top garland with hanging charms */}
        <GarlandHeader />

        <AnimatePresence mode="wait">
          {/* SCREEN 1 — PASSWORD GATE */}
          {!unlocked && (
            <motion.section
              key="gate-screen"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, scale: 0.96, y: -24 }}
              transition={{ duration: 0.55 }}
              className="flex min-h-screen flex-col items-center justify-center px-6 pt-16 pb-12 text-center"
            >
              <HeartOrnament photoUrl={gate.heroPhotoUrl} alt="Our photo" />

              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.25, duration: 0.6 }}
                className="mt-5"
              >
                <div
                  className="text-[48px] font-bold leading-none tracking-[0.06em] text-[#ffe9be] drop-shadow-[0_4px_18px_rgba(0,0,0,0.65)]"
                  style={{ fontFamily: "var(--font-serif)" }}
                >
                  {gate.yearText}
                </div>
                <h1
                  className="mt-1.5 text-[27px] italic font-semibold tracking-wide text-[#fff6ea]"
                  style={{ fontFamily: "var(--font-serif)" }}
                >
                  {gate.heroTitle}
                </h1>
                <p
                  dir="rtl"
                  className="mt-2 text-[15px] font-medium text-[#f4d8c0]/92"
                >
                  {gate.heroSubtitle}
                </p>
              </motion.div>

              <motion.form
                key={shakeTick}
                onSubmit={handleUnlock}
                initial={false}
                animate={
                  shakeTick > 0
                    ? { x: [0, -10, 10, -8, 8, -4, 4, 0] }
                    : { x: 0 }
                }
                transition={{ duration: 0.42 }}
                className="mt-7 w-full max-w-[290px] space-y-3"
              >
                <input
                  type="password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errorMsg) setErrorMsg("");
                  }}
                  placeholder="Password"
                  autoComplete="off"
                  className="w-full rounded-full border border-white/60 bg-white/85 px-5 py-3 text-center text-[15px] font-semibold tracking-[0.18em] text-[#450809] placeholder:font-normal placeholder:tracking-normal placeholder:text-[#7c4a4b]/75 shadow-[0_10px_28px_rgba(0,0,0,0.3)] backdrop-blur-md focus:border-[#f5d59c] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#f5d59c]/60 transition"
                />

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-full border border-[#f5d59c]/45 bg-gradient-to-b from-[#9c161c] to-[#5a0709] px-6 py-3 text-[15px] font-bold text-[#fff8ee] shadow-[0_12px_28px_rgba(0,0,0,0.48)] transition hover:brightness-110 active:scale-[0.98] disabled:opacity-70"
                >
                  <Lock className="h-4 w-4 text-[#f6d992]" />
                  <span>{submitting ? "Unlocking..." : "Unlock"}</span>
                </button>

                <AnimatePresence>
                  {errorMsg && (
                    <motion.p
                      dir="rtl"
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className="text-[12.5px] font-medium text-[#ffd0c7]"
                    >
                      {errorMsg}
                    </motion.p>
                  )}
                </AnimatePresence>
              </motion.form>
            </motion.section>
          )}

          {/* UNLOCKED EXPERIENCE */}
          {unlocked && content && (
            <motion.div
              key="unlocked-content"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6 }}
            >
              {/* SCREEN 2 — LOVE LETTER CARD */}
              <section className="flex min-h-screen flex-col items-center justify-center px-5 pt-24 pb-12">
                <motion.div
                  initial={{ opacity: 0, y: 28, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.7, ease: "easeOut" }}
                  className="relative w-full max-w-[360px] rounded-[26px] border border-[#e6d2b3] bg-gradient-to-b from-[#fffaf0] via-[#fdf4e3] to-[#f4e4c7] px-6 pt-11 pb-7 text-[#451717] cream-card-shadow"
                >
                  {/* Realistic snow cap edge */}
                  <div className="pointer-events-none absolute -top-5 left-[-3px] right-[-3px]">
                    <SnowCap className="h-11" />
                  </div>

                  {/* Subtle top golden sparkle flourish */}
                  <div className="flex items-center justify-center gap-2 text-[#b88635] mb-2">
                    <span className="h-px w-8 bg-[#b88635]/35" />
                    <Sparkles className="h-4 w-4" />
                    <span className="h-px w-8 bg-[#b88635]/35" />
                  </div>

                  <h2
                    className="text-center text-[30px] font-semibold italic text-[#7a1618] leading-snug"
                    style={{ fontFamily: "var(--font-serif)" }}
                  >
                    {content.settings.letterTitle}
                  </h2>

                  <div className="soft-scroll mt-5 max-h-[52vh] overflow-y-auto px-1">
                    <p
                      dir="rtl"
                      className="whitespace-pre-line text-center text-[15.5px] leading-[2.05] font-medium text-[#4a1d1d]"
                    >
                      {content.settings.letterBody}
                    </p>
                  </div>
                </motion.div>

                {/* Bottom frosted pill button */}
                <motion.button
                  type="button"
                  onClick={handleNextFromLetter}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.35, duration: 0.5 }}
                  whileTap={{ scale: 0.96 }}
                  className="mt-7 inline-flex items-center gap-1.5 rounded-full border border-white/45 bg-white/20 px-7 py-2.5 text-[15px] font-semibold text-[#fff7eb] shadow-[0_12px_28px_rgba(0,0,0,0.35)] backdrop-blur-md transition hover:bg-white/30"
                >
                  <span>next</span>
                  <ChevronRight className="h-4 w-4" />
                </motion.button>
              </section>

              {/* SCREENS 3–8 */}
              {stage === "journey" && (
                <div ref={journeyRef} className="pb-20">
                  {/* SCREEN 3 — INTERACTIVE CHRISTMAS TREE */}
                  <InteractiveTree
                    title={content.settings.treeTitle}
                    subtitle={content.settings.treeSubtitle}
                    ornaments={content.ornaments}
                    onContinue={handleContinueFromTree}
                  />

                  {/* Subtle festive divider */}
                  <div className="flex items-center justify-center gap-3 px-10 py-3 text-[#f5d59c]/40">
                    <span className="h-px flex-1 bg-gradient-to-r from-transparent to-[#f5d59c]/40" />
                    <Snowflake className="h-4 w-4" />
                    <span className="h-px flex-1 bg-gradient-to-l from-transparent to-[#f5d59c]/40" />
                  </div>

                  {/* SCREEN 4 — MEMORIES POLAROID GALLERY */}
                  <section
                    ref={polaroidsRef}
                    className="relative px-6 py-12 space-y-12"
                  >
                    {content.polaroids.map((item, idx) => (
                      <motion.figure
                        key={item.id}
                        initial={{ opacity: 0, y: 34, rotate: item.tilt * 1.4 }}
                        whileInView={{ opacity: 1, y: 0, rotate: item.tilt }}
                        viewport={{ once: true, amount: 0.22 }}
                        transition={{ duration: 0.65, delay: Math.min(idx * 0.05, 0.2) }}
                        className="relative mx-auto w-full max-w-[310px] rounded-[5px] bg-[#fdf8f0] p-3 pb-6 pt-4 text-[#3b1818] polaroid-shadow"
                      >
                        {/* Snow cap perched across top of polaroid */}
                        <div className="pointer-events-none absolute -top-4 left-[-2px] right-[-2px]">
                          <SnowCap className="h-9" />
                        </div>

                        <div className="aspect-[4/4.2] w-full overflow-hidden rounded-[2px] bg-[#e9dac4]">
                          <img
                            src={item.imageUrl}
                            alt={item.caption || "Memory photo"}
                            loading="lazy"
                            className="h-full w-full object-cover object-top"
                          />
                        </div>

                        <figcaption dir="rtl" className="mt-4 px-1.5 text-center">
                          {item.dateLabel && (
                            <span className="mb-1 inline-block text-[11px] font-semibold text-[#8c272a]/80">
                              {item.dateLabel}
                            </span>
                          )}
                          <p
                            className="text-[15.5px] leading-relaxed text-[#3c1919]"
                            style={{ fontFamily: "var(--font-hand)" }}
                          >
                            {item.caption}
                          </p>
                        </figcaption>
                      </motion.figure>
                    ))}
                  </section>

                  {/* SCREEN 5 — LIVE RELATIONSHIP COUNTER */}
                  <RelationshipCounter
                    title={content.settings.counterTitle}
                    startDateIso={content.settings.counterStartDate}
                    subtitle={content.settings.counterSubtitle}
                  />

                  {/* SCREEN 6 — UNFORGETTABLE DATES */}
                  {content.milestones.length > 0 && (
                    <section className="relative px-5 py-12">
                      <motion.h2
                        dir="rtl"
                        initial={{ opacity: 0, y: 16 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, amount: 0.3 }}
                        className="mb-8 text-center text-[27px] font-bold text-[#fff5e4] drop-shadow-[0_3px_10px_rgba(0,0,0,0.45)]"
                      >
                        {content.settings.datesTitle}
                      </motion.h2>

                      <div className="space-y-6 max-w-[350px] mx-auto">
                        {content.milestones.map((ms, idx) => (
                          <motion.div
                            key={ms.id}
                            dir="rtl"
                            initial={{ opacity: 0, y: 20 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true, amount: 0.3 }}
                            transition={{ duration: 0.55, delay: idx * 0.06 }}
                            className="relative rounded-2xl border border-[#f0e4d8] bg-gradient-to-b from-white to-[#fcf5ec] px-5 pt-7 pb-5 text-[#4a1617] cream-card-shadow flex items-center justify-between gap-4"
                          >
                            {/* Snow cap edge */}
                            <div className="pointer-events-none absolute -top-3.5 left-[-2px] right-[-2px]">
                              <SnowCap className="h-8" />
                            </div>

                            <div className="min-w-0">
                              <h3 className="text-[16.5px] font-bold text-[#5c1113] leading-snug">
                                {ms.title}
                              </h3>
                              <p className="mt-1 text-[13.5px] font-semibold text-[#9a3b3e]">
                                {ms.dateText}
                              </p>
                            </div>

                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#b91c22]/10 text-[#b91c22]">
                              <Snowflake className="h-5 w-5" />
                            </div>
                          </motion.div>
                        ))}
                      </div>
                    </section>
                  )}

                  {/* SCREEN 7 — HANGING GIFT TAGS */}
                  <GiftTagsGrid tags={content.giftTags} />

                  {/* SCREEN 8 — STORY FOOTER BUTTON */}
                  <footer className="mt-8 flex flex-col items-center px-6 pt-6 pb-12 text-center">
                    <motion.button
                      type="button"
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => setStoryOpen(true)}
                      disabled={storySlides.length === 0}
                      className="rounded-full border border-[#e8d6bc] bg-[#fdf6e9] px-11 py-3 text-[16px] font-semibold tracking-wider text-[#641013] shadow-[0_14px_32px_rgba(0,0,0,0.48)] transition hover:bg-white disabled:opacity-50"
                      style={{ fontFamily: "var(--font-serif)" }}
                    >
                      {content.settings.storyButtonLabel || "story"}
                    </motion.button>

                    {content.settings.footerHandle && (
                      <p className="mt-5 text-[13px] tracking-wide text-[#f2d3b8]/75">
                        {content.settings.footerHandle}
                      </p>
                    )}
                  </footer>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Floating bottom-right audio visualizer / mute button */}
      {activeAudioUrl && (
        <AudioToggle
          isPlaying={isPlaying}
          onToggle={toggleAudio}
          title={activeAudioTitle}
        />
      )}

      {/* Full-screen Story Recap Viewer */}
      <StoryRecapModal
        open={storyOpen}
        slides={storySlides}
        handleText={content?.settings.footerHandle || "Our Story"}
        onClose={() => setStoryOpen(false)}
      />
    </div>
  );
}
