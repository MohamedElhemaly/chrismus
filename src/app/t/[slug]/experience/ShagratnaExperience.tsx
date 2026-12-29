"use client";

import React, { useEffect, useRef, useState } from "react";
import { initBeats } from "./beats";
import { StoryPlayer } from "./StoryPlayer";
import { ReplyBox } from "./ReplyBox";
import { ShareCard } from "./ShareCard";
import { SceneMessage } from "./SceneMessage";
import { SceneCode } from "./SceneCode";
import { ScenePetals } from "./ScenePetals";
import { ScenePost } from "./ScenePost";
import { SceneSong } from "./SceneSong";
import { SceneFly } from "./SceneFly";
import { ProgressRail } from "./ProgressRail";
import { HelpPill } from "./HelpPill";
import type { GateInfo, PublicPayload } from "@/lib/types";

interface ShagratnaExperienceProps {
  slug: string;
  initialUnlocked: boolean;
  initialGate: GateInfo;
  initialPayload: PublicPayload | null;
}

export function ShagratnaExperience({
  slug,
  initialUnlocked,
  initialGate,
  initialPayload,
}: ShagratnaExperienceProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [unlocked, setUnlocked] = useState(initialUnlocked);
  const [payload, setPayload] = useState<PublicPayload | null>(initialPayload);

  const gate = payload?.gate ?? initialGate;

  // The beat script reads these, but must not re-initialise when they change.
  const payloadRef = useRef(payload);
  const gateRef = useRef(gate);
  useEffect(() => {
    payloadRef.current = payload;
    gateRef.current = gate;
  }, [payload, gate]);

  // One init per phase: locked (gate only) and unlocked (the seven beats).
  // `payload` and `gate` are deliberately not dependencies — they are read
  // through the refs above, so a content change never tears the script down.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    return initBeats(root, {
      slug,
      unlocked,
      gate: gateRef.current,
      payload: payloadRef.current,
      onUnlock: (nextPayload) => {
        setPayload(nextPayload);
        setUnlocked(true);
      },
    });
  }, [slug, unlocked]);

  // Owns the "go to the content" scroll, outside the disposable instance.
  // Runs on a fresh unlock and on a restored session, and cannot be cancelled
  // by the re-init that follows an unlock.
  useEffect(() => {
    if (!unlocked) return;
    const root = rootRef.current;
    root?.classList.add("gate-handover");
    const id = window.requestAnimationFrame(() => {
      document
        .getElementById("beat-tree")
        ?.scrollIntoView({ behavior: "auto", block: "start" });
    });
    const clear = window.setTimeout(() => root?.classList.remove("gate-handover"), 900);
    return () => {
      window.cancelAnimationFrame(id);
      window.clearTimeout(clear);
    };
  }, [unlocked]);

  return (
    <div id="sg-root" ref={rootRef} dir="rtl" lang="ar">
      {/* Background full-screen snow canvas */}
      <canvas id="snow" aria-hidden="true" />

      {/* Fixed 2px gold scroll progress hairline */}
      <div id="progress-bar" aria-hidden="true" />

      {/* Optional audio elements */}
      <audio
        id="music"
        src={payload?.musicUrl ?? undefined}
        loop
        preload="none"
      />
      <audio
        id="voice"
        src={payload?.voiceUrl ?? undefined}
        preload="none"
      />

      {/* Fixed music toggle pill */}
      <button id="music-pill" type="button" aria-label="تشغيل أو إيقاف الموسيقى">
        ♪
      </button>

      {unlocked && payload && (
        <>
          <ProgressRail />
          <HelpPill />
        </>
      )}

      <main>
        {/* ========= BEAT 1: الباب ========= */}
        <section id="beat-gate" className="beat" aria-label="الباب">
          <div className="garland-string" aria-hidden="true">
            <div className="garland-wire" />
            <div className="felt-row">
              <div className="felt-orn" style={{ ["--len" as string]: "34px", ["--sz" as string]: "22px", ["--c" as string]: "#C9425F", ["--dur" as string]: "4.3s", ["--delay" as string]: "-.4s" }}><div className="felt-ball" /></div>
              <div className="felt-orn" style={{ ["--len" as string]: "48px", ["--sz" as string]: "20px", ["--c" as string]: "#F6EBD7", ["--dur" as string]: "5.4s", ["--delay" as string]: "-1.2s" }}><div className="felt-ball" /></div>
              <div className="felt-orn" style={{ ["--len" as string]: "30px", ["--sz" as string]: "24px", ["--c" as string]: "#8C9E7E", ["--dur" as string]: "4.9s", ["--delay" as string]: "-2.1s" }}><div className="felt-ball" /></div>
              <div className="felt-orn" style={{ ["--len" as string]: "42px", ["--sz" as string]: "26px", ["--c" as string]: "#D8B26A", ["--dur" as string]: "5.8s", ["--delay" as string]: "-.8s" }}><div className="felt-ball" /></div>
              <div className="felt-orn" style={{ ["--len" as string]: "32px", ["--sz" as string]: "22px", ["--c" as string]: "#E2788E", ["--dur" as string]: "4.6s", ["--delay" as string]: "-1.7s" }}><div className="felt-ball" /></div>
              <div className="felt-orn" style={{ ["--len" as string]: "50px", ["--sz" as string]: "20px", ["--c" as string]: "#C9425F", ["--dur" as string]: "5.1s", ["--delay" as string]: "-2.5s" }}><div className="felt-ball" /></div>
              <div className="felt-orn" style={{ ["--len" as string]: "36px", ["--sz" as string]: "23px", ["--c" as string]: "#8C9E7E", ["--dur" as string]: "4.2s", ["--delay" as string]: "-.3s" }}><div className="felt-ball" /></div>
            </div>
          </div>

          <div id="gate-card" className="gate-card">
            <div className="snowcap" aria-hidden="true">
              <span /><span /><span /><span /><span /><span /><span />
            </div>

            <div className="gate-year">
              <span className="ltr">{gate.yearText}</span>
            </div>
            <div className="gate-year-words">
              <span className="ltr">twenty twenty seven</span>
            </div>

            <div className="heart-frame" aria-hidden="true">
              <svg viewBox="0 0 150 140">
                <defs>
                  <clipPath id="gate-heart-clip">
                    <path d="M75,124 C71,120 22,88 22,52 C22,30 40,20 55,27 C64,31 71,38 75,45 C79,38 86,31 95,27 C110,20 128,30 128,52 C128,88 79,120 75,124 Z" />
                  </clipPath>
                  <linearGradient id="gate-heart-grad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#6E1A24" />
                    <stop offset="100%" stopColor="#B9903F" />
                  </linearGradient>
                  <linearGradient id="gate-bow-gold" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#F1DCA6" />
                    <stop offset="55%" stopColor="#D8B26A" />
                    <stop offset="100%" stopColor="#9A7228" />
                  </linearGradient>
                </defs>
                <path
                  d="M75,134 C70,129 12,92 12,50 C12,24 34,12 53,21 C63,26 70,34 75,42 C80,34 87,26 97,21 C116,12 138,24 138,50 C138,92 80,129 75,134 Z"
                  fill="#A61B2B"
                  stroke="#D8B26A"
                  strokeWidth="2"
                />
                <rect
                  x="18"
                  y="18"
                  width="114"
                  height="112"
                  fill="url(#gate-heart-grad)"
                  clipPath="url(#gate-heart-clip)"
                />
                <image
                  id="gate-photo"
                  href={gate.gatePhotoUrl}
                  x="18"
                  y="18"
                  width="114"
                  height="112"
                  preserveAspectRatio="xMidYMid slice"
                  clipPath="url(#gate-heart-clip)"
                />
                <g transform="translate(75, 22)">
                  <path d="M-2,0 C-18,-18 -34,-5 -24,9 C-16,18 -4,8 -2,2 Z" fill="url(#gate-bow-gold)" />
                  <path d="M2,0 C18,-18 34,-5 24,9 C16,18 4,8 2,2 Z" fill="url(#gate-bow-gold)" />
                  <path d="M-5,5 L-15,24 L-8,20 L-1,8 Z" fill="url(#gate-bow-gold)" />
                  <path d="M5,5 L15,24 L8,20 L1,8 Z" fill="url(#gate-bow-gold)" />
                  <ellipse cx="0" cy="1" rx="6.5" ry="5.5" fill="#F1DCA6" stroke="#9A7228" strokeWidth="1" />
                </g>
              </svg>
            </div>

            <p className="gate-script">
              <span className="ltr">{gate.heroTitle}</span>
            </p>
            <p className="gate-sub">{gate.heroSubtitle}</p>

            <form id="gate-form" className="gate-form" autoComplete="off">
              <label
                htmlFor="gate-password"
                style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0,0,0,0)" }}
              >
                كلمة السر
              </label>
              <input
                id="gate-password"
                className="gate-input"
                type="password"
                inputMode="numeric"
                maxLength={64}
                placeholder="••••"
              />
              <button type="submit" className="gate-btn">
                افتح
              </button>
            </form>

            <div id="gate-hint" className="gate-hint" />
            <div id="gate-error" className="gate-error" role="alert" aria-live="polite">
              مش ده… فكر تاني
            </div>
          </div>
        </section>

        {/* Beats 2–13 render ONLY when server-unlocked */}
        {unlocked && payload && (
          <>
            <SceneMessage messages={payload.messages} />

            {/* ========= BEAT 3: الشجرة ========= */}
            <section id="beat-tree" className="beat" aria-label="الشجرة">
              <div className="beat-header reveal" style={{ ["--i" as string]: 0 }}>
                <h2 id="tree-heading" className="beat-title">
                  {payload.treeTitle}
                </h2>
                <p className="beat-sub">{payload.treeSubtitle}</p>
                <div className="gold-rule" aria-hidden="true" />
                <div id="tree-counter" className="counter-pill" aria-live="polite">
                  ٠ من ٧ زينة على الشجرة
                </div>
              </div>

              <div id="tree-stage" className="tree-stage reveal" style={{ ["--i" as string]: 1 }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img id="tree-img" src="/assets/tree.png" alt="شجرة الكريسماس" />
                <div id="tree-fallback" className="asset-fallback">
                  شجرة
                </div>

                {!payload.photos.tree_1.isPlaceholder && (
                  <div className="tree-photo-orn p4" aria-hidden="true">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={payload.photos.tree_1.url}
                      alt=""
                      onError={(e) => {
                        e.currentTarget.style.display = "none";
                      }}
                    />
                  </div>
                )}
                {!payload.photos.tree_2.isPlaceholder && (
                  <div className="tree-photo-orn p5" aria-hidden="true">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={payload.photos.tree_2.url}
                      alt=""
                      onError={(e) => {
                        e.currentTarget.style.display = "none";
                      }}
                    />
                  </div>
                )}

                <div id="tree-lights" aria-hidden="true" />
                <div id="tree-placed" />
              </div>

              <div className="orn-tray-wrap reveal" style={{ ["--i" as string]: 2 }}>
                <div id="orn-tray" className="orn-tray" aria-label="شريط الزينة" />
              </div>
            </section>

            <SceneCode />

            {/* ========= BEAT 5: البوكيه ========= */}
            <section id="beat-bouquet" className="beat" aria-label="البوكيه">
              <div className="bouquet-meta reveal" style={{ ["--i" as string]: 0 }}>
                <span className="ltr">pixel bouquet</span>
                <span className="ltr">2048 px · 12s</span>
              </div>

              <div id="bouquet-stage" className="bouquet-stage reveal" style={{ ["--i" as string]: 1 }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img id="bouquet-img" src="/assets/bouquet.png" alt="بوكيه توليب بكسل آرت" />
                <canvas id="bouquet-canvas" aria-hidden="true" />
                <div id="bouquet-fallback" className="asset-fallback">
                  بوكيه
                </div>
              </div>

              <div className="reveal" style={{ ["--i" as string]: 2 }}>
                <h2 className="bouquet-title">من الشجرة… بوكيه</h2>
                <p className="bouquet-sub">٢٠٤٨ بكسل بيتجمّعوا وردة وردة</p>
                <pre className="bouquet-code" aria-hidden="true">
{`color = mix(color, rgb(PETAL_BASE), 0.85 * smoothstep(0.22, 0.62, s))
petal = np.cos(u * 14) * 0.12 + np.sin(v * wave) ** 3
bow   = bezier(knot, 0.95, 0.5, s) * mix(PALE, ROSE, 0.4)`}
                </pre>
                <p id="bouquet-closing" className="bouquet-closing">
                  كل ورقة فيه حاجة بحبها فيك
                </p>
              </div>
            </section>

            <ScenePetals reasons={payload.reasons} bouquetUrl="/assets/bouquet.png" />

            {/* ========= BEAT 7: الظرف ========= */}
            <section id="beat-envelope" className="beat" aria-label="الظرف">
              <div className="blob b1" aria-hidden="true" />
              <div className="blob b2" aria-hidden="true" />
              <div className="blob b3" aria-hidden="true" />
              <div className="blob b4" aria-hidden="true" />

              <div className="reveal" style={{ ["--i" as string]: 0, zIndex: 7 }}>
                <div className="env-kicker">
                  <span className="ltr">letterbox</span>
                </div>
                <h2 className="env-title">
                  <span className="ltr">{payload.letterTitle}</span>
                </h2>
                <p className="env-sub">اختار ٣ طوابع من البوكيه وارفعهم على الظرف</p>
              </div>

              <div id="envelope-wrap" className="envelope-wrap reveal" style={{ ["--i" as string]: 1 }}>
                <div id="env-count" className="env-count" aria-live="polite">
                  ٠ من ٣
                </div>
                <div id="env-labels" className="env-labels" aria-hidden="true">
                  <span data-step="stamps" className="is-active">الطوابع</span>
                  <span data-step="seal">الشمع</span>
                </div>

                <svg className="envelope-svg" viewBox="0 0 322 202" aria-hidden="true">
                  <rect x="0" y="0" width="322" height="202" rx="10" fill="#FBF2E0" stroke="#E0CFAF" strokeWidth="1.5" />
                  <polygon points="0,0 161,110 0,202" fill="#F4E6CB" />
                  <polygon points="322,0 161,110 322,202" fill="#EFE0C4" />
                  <polygon points="0,202 161,100 322,202" fill="#FAF0DD" stroke="#E0CFAF" strokeWidth="1" />
                </svg>

                <svg className="env-flap" viewBox="0 0 322 112" aria-hidden="true">
                  <polygon points="0,0 322,0 161,110" fill="#F5E7CE" stroke="#DECBA9" strokeWidth="1.5" />
                </svg>

                <div id="stamp-slots" className="stamp-slots" aria-label="أماكن الطوابع" />

                <div id="env-wax-seal" className="env-wax-seal" aria-hidden="true">
                  <span>م</span>
                  <div className="wax-ring" />
                </div>
              </div>

              <div id="stamp-tray" className="stamp-tray reveal" style={{ ["--i" as string]: 2 }} aria-label="طوابع الورد" />

              <button id="seal-btn" className="seal-btn reveal" style={{ ["--i" as string]: 3 }} type="button" disabled>
                اقفل الظرف بالشمع
              </button>
              <p className="env-hint reveal" style={{ ["--i" as string]: 3 }}>
                لو غلطت، الطابع يرجع مكانه
              </p>
            </section>

            <ScenePost />

            {/* ========= BEAT 9: الخطاب ========= */}
            <section id="beat-letter" className="beat" aria-label="الخطاب">
              <div className="letter-card-wrap reveal" style={{ ["--i" as string]: 0 }}>
                <article className="letter-card">
                  <div className="letter-head">
                    <span id="letter-from">من: {payload.fromName || "محمد"}</span>
                    <span id="letter-to">{payload.toName ? `إلى: ${payload.toName}` : "إلى: [ الاسم ]"}</span>
                  </div>
                  <div id="letter-body" className="letter-body" />
                  <div className="letter-sig">
                    <span className="ltr">always, me</span>
                  </div>
                </article>
                <div id="letter-wax-seal" className="letter-wax-seal" aria-hidden="true">
                  <span>م</span>
                  <div className="wax-ring" />
                </div>
              </div>
              <p className="letter-foot reveal" style={{ ["--i" as string]: 1 }}>
                كمّل لتحت — لسه في حاجات فاكرهالي
              </p>
            </section>

            <SceneSong lyrics={payload.lyrics} hasMusic={Boolean(payload.musicUrl)} />

            {/* ========= BEAT 11: الذكريات ========= */}
            <section id="beat-memories" className="beat" aria-label="الذكريات">
              <div className="beat-header reveal" style={{ ["--i" as string]: 0 }}>
                <h2 className="beat-title">{payload.datesTitle}</h2>
                <p className="beat-sub">اطحن على الصورة تظهر الذكرى</p>
              </div>

              <div className="polaroids-stack">
                <figure className="polaroid pol-a reveal" style={{ ["--i" as string]: 1 }}>
                  <div className="snowcap" aria-hidden="true">
                    <span /><span /><span /><span /><span /><span /><span />
                  </div>
                  <div className="pol-frame">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={payload.photos.polaroid_a.url}
                      alt={payload.photos.polaroid_a.caption || "أول شجرة ليّنا"}
                      onError={(e) => {
                        e.currentTarget.style.display = "none";
                        const fb = e.currentTarget.nextElementSibling as HTMLElement | null;
                        if (fb) fb.style.display = "block";
                      }}
                    />
                    <div className="photo-fallback" aria-hidden="true" />
                  </div>
                  <figcaption className="pol-cap">
                    {payload.photos.polaroid_a.caption || "أول شجرة ليّنا"}
                  </figcaption>
                </figure>

                <figure className="polaroid pol-b reveal" style={{ ["--i" as string]: 2 }}>
                  <div className="snowcap" aria-hidden="true">
                    <span /><span /><span /><span /><span /><span /><span />
                  </div>
                  <div className="pol-frame" id="pol-b-frame">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={payload.photos.polaroid_b.url}
                      alt={payload.photos.polaroid_b.caption || "كل سنة وأنت هنا"}
                      onError={(e) => {
                        e.currentTarget.style.display = "none";
                        const fb = e.currentTarget.nextElementSibling as HTMLElement | null;
                        if (fb) fb.style.display = "block";
                      }}
                    />
                    <div className="photo-fallback" aria-hidden="true" />
                    <canvas id="scratch-canvas" aria-label="امسح الطبقة الرمادي لإظهار الصورة" />
                  </div>
                  <figcaption className="pol-cap">
                    {payload.photos.polaroid_b.caption || "كل سنة وأنت هنا"}
                  </figcaption>
                  <div style={{ textAlign: "center" }}>
                    <button id="scratch-reveal-btn" className="scratch-reveal-btn" type="button">
                      اكشف الصورة
                    </button>
                  </div>
                </figure>
              </div>

              <div id="dates-list" className="dates-list" />
            </section>

            <SceneFly />

            {/* ========= BEAT 13: الختام ========= */}
            <section id="beat-close" className="beat" aria-label="العداد">
              <div className="clothesline reveal" style={{ ["--i" as string]: 0 }}>
                <svg className="clothesline-wires" viewBox="0 0 340 36" preserveAspectRatio="none" aria-hidden="true">
                  <path d="M-8,6 Q170,38 348,6" fill="none" stroke="#D8B26A" strokeWidth="1.6" />
                  <path d="M-8,12 Q170,42 348,12" fill="none" stroke="rgba(241,220,166,.45)" strokeWidth="1" />
                </svg>
                <div id="kraft-row" className="kraft-row" />
              </div>

              <div className="wood-sign-wrap reveal" style={{ ["--i" as string]: 1 }}>
                <svg className="sign-threads" viewBox="0 0 210 30" aria-hidden="true">
                  <circle cx="105" cy="4" r="3.5" fill="#F1DCA6" />
                  <line x1="105" y1="4" x2="22" y2="30" stroke="#D8B26A" strokeWidth="1.8" />
                  <line x1="105" y1="4" x2="188" y2="30" stroke="#D8B26A" strokeWidth="1.8" />
                </svg>
                <div className="wood-sign">
                  <h2 className="sign-title">{payload.counterTitle}</h2>
                  <p id="counter-label" className="counter-label" aria-live="polite" />
                  <div className="counter-grid" aria-live="polite">
                    <div className="counter-cell"><span id="c-days" className="counter-num">٠٠</span><span className="counter-lbl">يوم</span></div>
                    <div className="counter-cell"><span id="c-hours" className="counter-num">٠٠</span><span className="counter-lbl">ساعة</span></div>
                    <div className="counter-cell"><span id="c-mins" className="counter-num">٠٠</span><span className="counter-lbl">دقيقة</span></div>
                    <div className="counter-cell"><span id="c-secs" className="counter-num">٠٠</span><span className="counter-lbl">ثانية</span></div>
                  </div>
                  <p className="sign-sub">{payload.counterSubtitle}</p>
                </div>
              </div>

              <div id="tags-strip-panel" className="tags-strip-panel reveal" style={{ ["--i" as string]: 2 }} />

              <div id="voice-pill" className="reveal" style={{ ["--i" as string]: 3 }}>
                <button id="voice-play-btn" className="voice-play-btn" type="button" aria-label="تشغيل الرسالة الصوتية">
                  ▶
                </button>
                <div className="voice-copy">
                  <p className="voice-title">
                    اضغط <span className="ltr">play</span>، عندي حاجة ليك
                  </p>
                  <p className="voice-sub">صوتي · ٠:١١</p>
                </div>
                <div className="waveform" aria-hidden="true">
                  <span style={{ ["--h" as string]: "32%", ["--wd" as string]: ".7s", ["--wl" as string]: "0s" }} />
                  <span style={{ ["--h" as string]: "76%", ["--wd" as string]: ".85s", ["--wl" as string]: "-.2s" }} />
                  <span style={{ ["--h" as string]: "52%", ["--wd" as string]: ".62s", ["--wl" as string]: "-.4s" }} />
                  <span style={{ ["--h" as string]: "94%", ["--wd" as string]: ".78s", ["--wl" as string]: "-.1s" }} />
                  <span style={{ ["--h" as string]: "44%", ["--wd" as string]: ".68s", ["--wl" as string]: "-.35s" }} />
                  <span style={{ ["--h" as string]: "72%", ["--wd" as string]: ".82s", ["--wl" as string]: "-.15s" }} />
                  <span style={{ ["--h" as string]: "36%", ["--wd" as string]: ".65s", ["--wl" as string]: "-.3s" }} />
                </div>
              </div>

              {(payload.closing.title || payload.closing.body) && (
                <div id="closing-card" className="closing-card reveal" style={{ ["--i" as string]: 6 }}>
                  {payload.closing.title ? (
                    <h2 className="closing-title">{payload.closing.title}</h2>
                  ) : null}
                  {payload.closing.body ? (
                    <p className="closing-body">{payload.closing.body}</p>
                  ) : null}
                </div>
              )}

              <div className="reveal" style={{ ["--i" as string]: 4 }}>
                <ReplyBox slug={slug} />
              </div>

              <ShareCard slug={slug} payload={payload} />

              <StoryPlayer
                slides={payload.storySlides}
                coverUrl={
                  payload.storySlides.find((s) => s.imageUrl)?.imageUrl ??
                  payload.photos.gate.url
                }
                fromName={payload.fromName}
                closing={payload.closing}
              />
            </section>
          </>
        )}
      </main>
    </div>
  );
}
