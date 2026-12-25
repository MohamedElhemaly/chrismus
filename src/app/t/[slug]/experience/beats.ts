import type { GateInfo, PublicPayload } from "@/lib/types";

export interface BeatsConfig {
  slug: string;
  unlocked: boolean;
  gate: GateInfo;
  payload: PublicPayload | null;
  onUnlock: (payload: PublicPayload) => void;
}

const ARABIC_DIGITS = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];

function toArabic(n: number, pad = 2): string {
  return String(n).padStart(pad, "0").replace(/\d/g, (d) => ARABIC_DIGITS[Number(d)] ?? d);
}

function toArabicRaw(n: number): string {
  return String(n).replace(/\d/g, (d) => ARABIC_DIGITS[Number(d)] ?? d);
}

const ORNAMENTS = [
  {
    id: "red",
    label: "كورة حمراء",
    svg: `<svg viewBox="0 0 36 36" width="32" height="32"><rect x="14" y="4" width="8" height="5" rx="1.5" fill="#D8B26A"/><circle cx="18" cy="21" r="12" fill="#C9425F"/><ellipse cx="14" cy="16" rx="4" ry="2.6" transform="rotate(-25 14 16)" fill="rgba(255,255,255,.48)"/></svg>`,
  },
  {
    id: "cream",
    label: "كورة كريمي",
    svg: `<svg viewBox="0 0 36 36" width="32" height="32"><rect x="14" y="4" width="8" height="5" rx="1.5" fill="#B9903F"/><circle cx="18" cy="21" r="12" fill="#F6EBD7" stroke="#D8B26A" stroke-width="1"/><path d="M8,21 Q18,27 28,21" fill="none" stroke="#D8B26A" stroke-width="1.8"/><ellipse cx="14" cy="16" rx="3.8" ry="2.4" transform="rotate(-25 14 16)" fill="rgba(255,255,255,.7)"/></svg>`,
  },
  {
    id: "sage",
    label: "كورة سيج",
    svg: `<svg viewBox="0 0 36 36" width="32" height="32"><rect x="14" y="4" width="8" height="5" rx="1.5" fill="#D8B26A"/><circle cx="18" cy="21" r="12" fill="#8C9E7E"/><ellipse cx="14" cy="16" rx="4" ry="2.6" transform="rotate(-25 14 16)" fill="rgba(255,255,255,.4)"/></svg>`,
  },
  {
    id: "star",
    label: "نجمة دهبي",
    svg: `<svg viewBox="0 0 36 36" width="32" height="32"><polygon points="18,3 22,13 33,14 24.5,21 27,32 18,26 9,32 11.5,21 3,14 14,13" fill="#F1DCA6" stroke="#B9903F" stroke-width="1.2"/></svg>`,
  },
  {
    id: "flake",
    label: "ندفة ثلج",
    svg: `<svg viewBox="0 0 36 36" width="30" height="30"><g stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round"><line x1="18" y1="4" x2="18" y2="32"/><line x1="6" y1="11" x2="30" y2="25"/><line x1="30" y1="11" x2="6" y2="25"/></g><circle cx="18" cy="18" r="3.5" fill="#F1DCA6"/></svg>`,
  },
  {
    id: "gift",
    label: "هدية صغيرة",
    svg: `<svg viewBox="0 0 36 36" width="30" height="30"><rect x="6" y="13" width="24" height="17" rx="2.5" fill="#A61B2B"/><rect x="5" y="11" width="26" height="5" rx="1.5" fill="#C9425F"/><rect x="16" y="11" width="4" height="19" fill="#F1DCA6"/><path d="M18,11 C12,5 9,10 15,11 Z M18,11 C24,5 27,10 21,11 Z" fill="#D8B26A"/></svg>`,
  },
  {
    id: "holly",
    label: "ورق هولي",
    svg: `<svg viewBox="0 0 36 36" width="32" height="32"><ellipse cx="12" cy="20" rx="8" ry="5" transform="rotate(-24 12 20)" fill="#587C50"/><ellipse cx="24" cy="20" rx="8" ry="5" transform="rotate(24 24 20)" fill="#43633D"/><circle cx="16" cy="20" r="3.2" fill="#C9425F"/><circle cx="20" cy="20" r="3.2" fill="#A61B2B"/><circle cx="18" cy="16" r="3.2" fill="#E2788E"/></svg>`,
  },
];

const ANCHORS = [
  { x: 50, y: 27 },
  { x: 38, y: 37 },
  { x: 60, y: 39 },
  { x: 31, y: 51 },
  { x: 66, y: 52 },
  { x: 36, y: 65 },
  { x: 63, y: 64 },
];

const LIGHT_POS = [
  { x: 46, y: 32 },
  { x: 56, y: 34 },
  { x: 42, y: 45 },
  { x: 54, y: 46 },
  { x: 34, y: 58 },
  { x: 49, y: 58 },
  { x: 64, y: 59 },
];

const STAMPS = [
  { id: "tulip", color: "#E2788E" },
  { id: "sage", color: "#8C9E7E" },
  { id: "gold", color: "#D8B26A" },
  { id: "lavender", color: "#A98AC4" },
  { id: "rose", color: "#C9425F" },
  { id: "blue", color: "#7B98B2" },
  { id: "blush", color: "#F2A5B5" },
  { id: "plum", color: "#8F4A65" },
];

function flowerSvg(color: string): string {
  return `<svg viewBox="0 0 40 40" width="32" height="32" aria-hidden="true"><g transform="translate(20,20)"><ellipse rx="6.2" ry="9.5" cy="-9" fill="${color}"/><ellipse rx="6.2" ry="9.5" cy="-9" transform="rotate(72)" fill="${color}"/><ellipse rx="6.2" ry="9.5" cy="-9" transform="rotate(144)" fill="${color}"/><ellipse rx="6.2" ry="9.5" cy="-9" transform="rotate(216)" fill="${color}"/><ellipse rx="6.2" ry="9.5" cy="-9" transform="rotate(288)" fill="${color}"/><circle r="5" fill="#F1DCA6" stroke="#B9903F" stroke-width="1"/></g></svg>`;
}

export function initBeats(root: HTMLElement, cfg: BeatsConfig): () => void {
  const reducedMotion =
    typeof window !== "undefined" &&
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const timers: number[] = [];
  const intervals: number[] = [];
  const rafIds: number[] = [];
  const observers: IntersectionObserver[] = [];
  const appendedNodes: HTMLElement[] = [];
  const cleanups: Array<() => void> = [];
  let disposed = false;

  const safeTimeout = (fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      if (!disposed) fn();
    }, ms);
    timers.push(id);
    return id;
  };

  const safeInterval = (fn: () => void, ms: number) => {
    const id = window.setInterval(() => {
      if (!disposed) fn();
    }, ms);
    intervals.push(id);
    return id;
  };

  const on = <K extends keyof HTMLElementEventMap>(
    el: EventTarget | null,
    type: string,
    handler: EventListenerOrEventListenerObject,
    opts?: AddEventListenerOptions | boolean
  ) => {
    if (!el) return;
    el.addEventListener(type, handler, opts);
    cleanups.push(() => el.removeEventListener(type, handler, opts));
    void (null as unknown as K);
  };

  // Per-slug namespaced localStorage
  const keyPrefix = `sg.${cfg.slug}.`;
  const Store = {
    get<T>(name: string, fallback: T): T {
      try {
        const v = localStorage.getItem(keyPrefix + name);
        return v === null ? fallback : (JSON.parse(v) as T);
      } catch {
        return fallback;
      }
    },
    set(name: string, val: unknown) {
      try {
        localStorage.setItem(keyPrefix + name, JSON.stringify(val));
      } catch {
        /* ignore private mode */
      }
    },
  };

  function spawnSparkles(x: number, y: number, count = 10) {
    if (reducedMotion) return;
    for (let i = 0; i < count; i++) {
      const el = document.createElement("span");
      el.className = "sparkle-burst";
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const dist = 26 + Math.random() * 34;
      el.style.left = `${x}px`;
      el.style.top = `${y}px`;
      el.style.setProperty("--tx", `${Math.cos(angle) * dist}px`);
      el.style.setProperty("--ty", `${Math.sin(angle) * dist}px`);
      el.style.background = i % 2 === 0 ? "#F1DCA6" : "#E2788E";
      root.appendChild(el);
      appendedNodes.push(el);
      safeTimeout(() => el.remove(), 620);
    }
  }

  function spawnPetals(originX: number, originY: number, count = 24) {
    if (reducedMotion) return;
    const colors = ["#E2788E", "#C9425F", "#F4AAB8", "#F1DCA6"];
    for (let i = 0; i < count; i++) {
      const p = document.createElement("span");
      p.className = "petal-particle";
      p.style.left = `${originX + (Math.random() - 0.5) * 90}px`;
      p.style.top = `${originY + (Math.random() - 0.5) * 40}px`;
      p.style.background = colors[i % colors.length];
      p.style.setProperty("--tx", `${(Math.random() - 0.5) * 260}px`);
      p.style.setProperty("--ty", `${-(160 + Math.random() * 240)}px`);
      p.style.setProperty("--rot", `${(Math.random() - 0.5) * 420}deg`);
      p.style.setProperty("--dur", `${1.2 + Math.random() * 0.9}s`);
      root.appendChild(p);
      appendedNodes.push(p);
      safeTimeout(() => p.remove(), 2200);
    }
  }

  // ========= SNOW CANVAS =========
  const snowCanvas = document.getElementById("snow") as HTMLCanvasElement | null;
  let snowBoost = 0;
  let snowRaf = 0;
  if (snowCanvas) {
    const sCtx = snowCanvas.getContext("2d");
    let snowFlakes: Array<{
      x: number;
      y: number;
      r: number;
      vy: number;
      phase: number;
      amp: number;
    }> = [];

    const drawSnowStatic = () => {
      if (!sCtx) return;
      sCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      sCtx.fillStyle = "rgba(255,255,255,0.5)";
      for (const f of snowFlakes) {
        sCtx.beginPath();
        sCtx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        sCtx.fill();
      }
    };

    const initSnow = () => {
      if (!sCtx) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      snowCanvas.width = w * dpr;
      snowCanvas.height = h * dpr;
      snowCanvas.style.width = `${w}px`;
      snowCanvas.style.height = `${h}px`;
      sCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const count = reducedMotion ? 20 : w < 768 ? 70 : 110;
      snowFlakes = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 1 + Math.random() * 2,
        vy: 0.28 + Math.random() * 0.55,
        phase: Math.random() * Math.PI * 2,
        amp: 0.25 + Math.random() * 0.45,
      }));
      if (reducedMotion) drawSnowStatic();
    };

    let lastSnowTime = 0;
    const tickSnow = (now: number) => {
      if (disposed || reducedMotion || !sCtx) return;
      const dt = Math.min((now - lastSnowTime) / 16.67, 2.5);
      lastSnowTime = now;
      const w = window.innerWidth;
      const h = window.innerHeight;
      sCtx.clearRect(0, 0, w, h);
      sCtx.fillStyle = "rgba(255,255,255,0.5)";
      const speedMult = 1 + snowBoost;
      if (snowBoost > 0.01) snowBoost *= 0.94;
      else snowBoost = 0;
      for (const f of snowFlakes) {
        f.y += f.vy * dt * speedMult;
        f.phase += 0.014 * dt;
        f.x += Math.sin(f.phase) * f.amp * dt;
        if (f.y > h + 8) {
          f.y = -6;
          f.x = Math.random() * w;
        }
        if (f.x > w + 8) f.x = -6;
        if (f.x < -8) f.x = w + 6;
        sCtx.beginPath();
        sCtx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        sCtx.fill();
      }
      snowRaf = requestAnimationFrame(tickSnow);
      rafIds.push(snowRaf);
    };

    initSnow();
    on(window, "resize", initSnow);
    if (!reducedMotion) {
      snowRaf = requestAnimationFrame(tickSnow);
      rafIds.push(snowRaf);
    }
  }

  // ========= PROGRESS BAR =========
  const progressBar = document.getElementById("progress-bar");
  if (progressBar) {
    const updateProgress = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const pct = max > 0 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 0;
      progressBar.style.width = `${pct}%`;
    };
    on(window, "scroll", updateProgress, { passive: true });
    updateProgress();
  }

  // ========= AUDIO =========
  const musicEl = document.getElementById("music") as HTMLAudioElement | null;
  const musicPill = document.getElementById("music-pill");
  const voiceEl = document.getElementById("voice") as HTMLAudioElement | null;
  const voicePill = document.getElementById("voice-pill");
  const voicePlayBtn = document.getElementById("voice-play-btn");
  let musicAvailable = Boolean(cfg.payload?.musicUrl);

  if (musicEl && musicPill) {
    if (!cfg.payload?.musicUrl) {
      musicPill.classList.add("is-hidden-missing");
    } else {
      musicEl.volume = 0.35;
      on(musicEl, "error", () => {
        musicAvailable = false;
        musicPill.classList.add("is-hidden-missing");
      });
      on(musicEl, "playing", () => {
        musicPill.classList.add("playing");
        musicPill.classList.remove("is-muted");
      });
      on(musicEl, "pause", () => {
        musicPill.classList.remove("playing");
        musicPill.classList.add("is-muted");
      });
      on(musicPill, "click", () => {
        if (!musicAvailable) return;
        if (musicEl.paused) {
          musicEl
            .play()
            .then(() => Store.set("audio", true))
            .catch(() => musicPill.classList.add("is-hidden-missing"));
        } else {
          musicEl.pause();
          Store.set("audio", false);
        }
      });
    }
  }

  if (voiceEl && voicePill && voicePlayBtn) {
    if (!cfg.payload?.voiceUrl) {
      voicePill.classList.add("hidden-missing");
    } else {
      on(voiceEl, "error", () => {
        voicePill.classList.add("hidden-missing");
      });
      on(voicePlayBtn, "click", () => {
        if (voiceEl.paused) {
          voiceEl
            .play()
            .then(() => {
              voicePill.classList.add("playing");
              voicePlayBtn.textContent = "❚❚";
            })
            .catch(() => voicePill.classList.add("hidden-missing"));
        } else {
          voiceEl.pause();
          voicePill.classList.remove("playing");
          voicePlayBtn.textContent = "▶";
        }
      });
      on(voiceEl, "ended", () => {
        voicePill.classList.remove("playing");
        voicePlayBtn.textContent = "▶";
      });
    }
  }

  const startMusicIfAllowed = () => {
    if (!musicEl || !musicPill || !musicAvailable || reducedMotion) return;
    musicEl
      .play()
      .then(() => {
        musicPill.classList.add("visible", "playing");
        Store.set("audio", true);
      })
      .catch(() => {
        if (musicEl.error) musicPill.classList.add("is-hidden-missing");
      });
  };

  // ========= GATE (SERVER-VERIFIED) =========
  const gateSection = document.getElementById("beat-gate");
  const gateCard = document.getElementById("gate-card");
  const gateForm = document.getElementById("gate-form");
  const gateInput = document.getElementById("gate-password") as HTMLInputElement | null;
  const gateHint = document.getElementById("gate-hint");
  const gateError = document.getElementById("gate-error");
  const gatePhoto = document.getElementById("gate-photo");

  if (gateHint) gateHint.textContent = cfg.gate.gateHint;
  if (gatePhoto) {
    on(gatePhoto, "error", () => {
      gatePhoto.style.display = "none";
    });
  }

  if (cfg.unlocked) {
    root.classList.add("is-unlocked");
    // Already through the gate: take the door out of the page instead of
    // leaving an empty full screen above the content.
    gateSection?.classList.add("beat-hidden-gate");
    if (musicPill && musicAvailable && cfg.payload?.musicUrl) {
      musicPill.classList.add("visible", "is-muted");
    }
  }

  // The form is always handled. If it is ever submitted while unlocked it must
  // go to the content — never fall through to a native GET, which is a reload.
  if (gateForm && gateInput && gateCard && gateError) {
    let busy = false;
    on(gateForm, "submit", async (e: Event) => {
      e.preventDefault();
      if (cfg.unlocked) {
        document
          .getElementById("beat-tree")
          ?.scrollIntoView({ behavior: "auto", block: "start" });
        return;
      }
      if (busy) return;
      const val = gateInput.value.trim();
      if (!val) return;
      busy = true;
      try {
        const res = await fetch(`/api/t/${encodeURIComponent(cfg.slug)}/unlock`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ password: val }),
        });
        const json = await res.json().catch(() => ({}));
        if (res.ok && json.payload) {
          Store.set("unlocked", true);
          gateError.classList.remove("show");
          gateSection?.classList.add("beat-hidden-gate");
          snowBoost = 4.2;
          spawnSparkles(window.innerWidth / 2, window.innerHeight / 2, 16);
          cfg.onUnlock(json.payload as PublicPayload);
        } else {
          gateError.textContent =
            typeof json.error === "string" ? json.error : "مش ده… فكر تاني";
          gateForm.classList.remove("shake");
          void gateForm.offsetWidth;
          gateForm.classList.add("shake");
          gateError.classList.add("show");
          safeTimeout(() => gateError.classList.remove("show"), 2000);
        }
      } catch {
        gateError.textContent = "مش ده… فكر تاني";
        gateError.classList.add("show");
        safeTimeout(() => gateError.classList.remove("show"), 2000);
      } finally {
        busy = false;
      }
    });
  }

  // If still locked, skip initializing the private 7-beat logic
  const payload = cfg.payload;
  if (!cfg.unlocked || !payload) {
    return () => {
      disposed = true;
      timers.forEach((id) => window.clearTimeout(id));
      intervals.forEach((id) => window.clearInterval(id));
      rafIds.forEach((id) => cancelAnimationFrame(id));
      observers.forEach((o) => o.disconnect());
      appendedNodes.forEach((node) => node.remove());
      cleanups.forEach((fn) => fn());
      musicEl?.pause();
      voiceEl?.pause();
    };
  }

  // Start music only if user had just unlocked via gesture? Browser allows play if gesture happened recently
  if (Store.get("audio", false) && !reducedMotion) {
    startMusicIfAllowed();
  }

  // ========= BEAT 2: DECORATE TREE =========
  const treeImg = document.getElementById("tree-img") as HTMLImageElement | null;
  const treeFallback = document.getElementById("tree-fallback");
  const treeStage = document.getElementById("tree-stage");
  const treeLights = document.getElementById("tree-lights");
  const treePlaced = document.getElementById("tree-placed");
  const treeCounter = document.getElementById("tree-counter");
  const treeHeading = document.getElementById("tree-heading");
  const ornTray = document.getElementById("orn-tray");

  if (treeImg && treeFallback) {
    on(treeImg, "error", () => {
      treeImg.style.display = "none";
      treeFallback.style.display = "flex";
    });
  }

  if (treeStage && treeLights && treePlaced && treeCounter && treeHeading && ornTray) {
    treeLights.textContent = "";
    LIGHT_POS.forEach((p, idx) => {
      const d = document.createElement("span");
      d.className = "fairy-dot";
      d.style.left = `${p.x}%`;
      d.style.top = `${p.y}%`;
      d.style.animationDelay = `${idx * 0.25}s`;
      treeLights.appendChild(d);
    });

    const placedMap: Record<string, number> = { ...Store.get<Record<string, number>>("ornaments", {}) };
    let treeCompletedFired = Object.keys(placedMap).length >= 7;

    const updateTreeUI = (justFinished = false) => {
      const count = Object.keys(placedMap).length;
      treeCounter.textContent = `${toArabicRaw(count)} من ٧ زينة على الشجرة`;
      const dots = treeLights.querySelectorAll(".fairy-dot");
      dots.forEach((d, idx) => d.classList.toggle("on", idx < count));

      ornTray.querySelectorAll<HTMLButtonElement>(".orn-item").forEach((btn) => {
        btn.classList.toggle("used", (btn.dataset.id || "") in placedMap);
      });

      treePlaced.textContent = "";
      Object.entries(placedMap).forEach(([id, anchorIdx]) => {
        const orn = ORNAMENTS.find((o) => o.id === id);
        const anchor = ANCHORS[anchorIdx];
        if (!orn || !anchor) return;
        const el = document.createElement("div");
        el.className = "placed-orn";
        el.style.left = `${anchor.x}%`;
        el.style.top = `${anchor.y}%`;
        el.innerHTML = orn.svg;
        treePlaced.appendChild(el);
      });

      if (count >= 7) {
        treeStage.classList.add("complete");
        treeHeading.textContent = "خلصت… خلاص بقى شوف";
        if (justFinished && !treeCompletedFired) {
          treeCompletedFired = true;
          const r = treeStage.getBoundingClientRect();
          spawnPetals(r.left + r.width / 2, r.top + r.height * 0.45, 24);
          safeTimeout(() => {
            document
              .getElementById("beat-bouquet")
              ?.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth" });
          }, 900);
        }
      }
    };

    const freeAnchorNear = (clientX: number | null, clientY: number | null): number => {
      const used = new Set(Object.values(placedMap));
      const free = ANCHORS.map((a, i) => ({ a, i })).filter((item) => !used.has(item.i));
      if (!free.length) return -1;
      if (clientX === null || clientY === null) return free[0].i;
      const r = treeStage.getBoundingClientRect();
      let best = free[0];
      let bestD = Infinity;
      for (const item of free) {
        const ax = r.left + (item.a.x / 100) * r.width;
        const ay = r.top + (item.a.y / 100) * r.height;
        const d = Math.hypot(clientX - ax, clientY - ay);
        if (d < bestD) {
          bestD = d;
          best = item;
        }
      }
      return best.i;
    };

    const placeOrnament = (id: string, clientX: number | null, clientY: number | null) => {
      if (id in placedMap) return;
      const anchorIdx = freeAnchorNear(clientX, clientY);
      if (anchorIdx < 0) return;
      placedMap[id] = anchorIdx;
      Store.set("ornaments", placedMap);
      const r = treeStage.getBoundingClientRect();
      const a = ANCHORS[anchorIdx];
      spawnSparkles(
        r.left + (a.x / 100) * r.width,
        r.top + (a.y / 100) * r.height,
        10
      );
      updateTreeUI(true);
    };

    ornTray.textContent = "";
    ORNAMENTS.forEach((orn) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "orn-item";
      btn.dataset.id = orn.id;
      btn.setAttribute("aria-label", `إضافة ${orn.label} للشجرة`);
      btn.innerHTML = `${orn.svg}<span>${orn.label}</span>`;

      let startX = 0;
      let startY = 0;
      let dragging = false;
      let ghost: HTMLElement | null = null;

      on(btn, "pointerdown", (ev: Event) => {
        const e = ev as PointerEvent;
        if (orn.id in placedMap) return;
        startX = e.clientX;
        startY = e.clientY;
        dragging = false;
        btn.setPointerCapture(e.pointerId);
      });
      on(btn, "pointermove", (ev: Event) => {
        const e = ev as PointerEvent;
        if (!btn.hasPointerCapture(e.pointerId)) return;
        if (!dragging && Math.hypot(e.clientX - startX, e.clientY - startY) > 10) {
          dragging = true;
          ghost = document.createElement("div");
          ghost.className = "orn-ghost";
          ghost.innerHTML = orn.svg;
          root.appendChild(ghost);
          appendedNodes.push(ghost);
        }
        if (ghost) {
          ghost.style.left = `${e.clientX}px`;
          ghost.style.top = `${e.clientY}px`;
        }
      });
      on(btn, "pointerup", (ev: Event) => {
        const e = ev as PointerEvent;
        if (ghost) {
          ghost.remove();
          ghost = null;
        }
        if (!dragging) {
          placeOrnament(orn.id, null, null);
        } else {
          const r = treeStage.getBoundingClientRect();
          if (
            e.clientX >= r.left - 16 &&
            e.clientX <= r.right + 16 &&
            e.clientY >= r.top - 16 &&
            e.clientY <= r.bottom + 16
          ) {
            placeOrnament(orn.id, e.clientX, e.clientY);
          }
        }
        dragging = false;
      });
      on(btn, "pointercancel", () => {
        if (ghost) {
          ghost.remove();
          ghost = null;
        }
        dragging = false;
      });

      ornTray.appendChild(btn);
    });

    updateTreeUI(false);
  }

  // ========= BEAT 3: PIXEL BOUQUET BUILD =========
  const bouquetImg = document.getElementById("bouquet-img") as HTMLImageElement | null;
  const bouquetCanvas = document.getElementById("bouquet-canvas") as HTMLCanvasElement | null;
  const bouquetFallback = document.getElementById("bouquet-fallback");
  const bouquetClosing = document.getElementById("bouquet-closing");
  let bouquetRaf: number | null = null;
  let bouquetPlayed = false;
  let bouquetDone = false;
  let bouquetMissing = false;

  if (bouquetImg && bouquetCanvas && bouquetFallback) {
    on(bouquetImg, "error", () => {
      bouquetMissing = true;
      bouquetImg.style.display = "none";
      bouquetCanvas.style.display = "none";
      bouquetFallback.style.display = "flex";
    });
  }

  const runBouquetBuild = () => {
    if (!bouquetImg || !bouquetCanvas || !bouquetClosing) return;
    if (bouquetPlayed || bouquetDone || bouquetMissing) return;
    if (reducedMotion) {
      bouquetPlayed = true;
      bouquetDone = true;
      bouquetImg.classList.add("shown");
      bouquetCanvas.classList.add("fade-out");
      bouquetClosing.classList.add("shown");
      return;
    }

    if (!bouquetImg.complete || bouquetImg.naturalWidth === 0) {
      on(bouquetImg, "load", runBouquetBuild, { once: true });
      return;
    }
    bouquetPlayed = true;

    const natW = bouquetImg.naturalWidth;
    const natH = bouquetImg.naturalHeight;
    bouquetCanvas.width = natW;
    bouquetCanvas.height = natH;
    const ctx = bouquetCanvas.getContext("2d");
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, natW, natH);

    const cellSize = 7 * Math.max(1, Math.round(natW / 300));
    const cells: Array<[number, number, number, number]> = [];
    for (let y = 0; y < natH; y += cellSize) {
      for (let x = 0; x < natW; x += cellSize) {
        cells.push([x, y, Math.min(cellSize, natW - x), Math.min(cellSize, natH - y)]);
      }
    }
    for (let i = cells.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [cells[i], cells[j]] = [cells[j], cells[i]];
    }

    const floaters = Array.from({ length: 40 }, () => ({
      x: Math.random() * natW,
      y: natH * (0.15 + Math.random() * 0.8),
      vy: 1.8 + Math.random() * 3.2,
      color: Math.random() < 0.5 ? "#E2788E" : "#C9425F",
      size: 4 * Math.max(2, Math.round(natW / 300)),
      life: Math.random(),
    }));

    const revealedCanvas = document.createElement("canvas");
    revealedCanvas.width = natW;
    revealedCanvas.height = natH;
    const rCtx = revealedCanvas.getContext("2d");
    if (!rCtx) return;
    rCtx.imageSmoothingEnabled = false;

    const startTime = performance.now();
    const DURATION = 2800;
    let cursor = 0;

    const frame = (now: number) => {
      if (disposed) return;
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / DURATION);
      const speedFactor = 6 + (90 - 6) * (1 - Math.pow(1 - t, 2));
      const targetCursor =
        t >= 1
          ? cells.length
          : Math.min(cells.length, Math.floor(cursor + speedFactor * (cells.length / 4600)));
      const batchEnd = Math.max(
        targetCursor,
        Math.min(cells.length, cursor + Math.round(speedFactor))
      );
      const limit = t >= 1 ? cells.length : Math.min(cells.length, batchEnd);

      for (; cursor < limit; cursor++) {
        const [cx, cy, cw, ch] = cells[cursor];
        rCtx.drawImage(bouquetImg, cx, cy, cw, ch, cx, cy, cw, ch);
      }

      ctx.clearRect(0, 0, natW, natH);
      ctx.drawImage(revealedCanvas, 0, 0);

      if (t < 1.08) {
        for (const fl of floaters) {
          fl.y -= fl.vy;
          fl.life += 0.015;
          if (fl.life > 1 || fl.y < -12) {
            fl.y = natH * (0.55 + Math.random() * 0.45);
            fl.x = Math.random() * natW;
            fl.life = 0;
          }
          ctx.globalAlpha = (1 - fl.life) * (1 - Math.min(1, t * 0.85)) * 0.85;
          ctx.fillStyle = fl.color;
          ctx.fillRect(fl.x, fl.y, fl.size, fl.size);
        }
        ctx.globalAlpha = 1;
      }

      if (cursor < cells.length || t < 1) {
        bouquetRaf = requestAnimationFrame(frame);
        rafIds.push(bouquetRaf);
      } else {
        bouquetDone = true;
        bouquetImg.classList.add("shown");
        bouquetCanvas.classList.add("fade-out");
        bouquetClosing.classList.add("shown");
        bouquetRaf = null;
      }
    };

    bouquetRaf = requestAnimationFrame(frame);
    rafIds.push(bouquetRaf);
  };

  // ========= BEAT 4: ENVELOPE + 3 STAMPS =========
  const stampSlotsEl = document.getElementById("stamp-slots");
  const stampTrayEl = document.getElementById("stamp-tray");
  const envCountEl = document.getElementById("env-count");
  const sealBtn = document.getElementById("seal-btn") as HTMLButtonElement | null;
  const envelopeWrap = document.getElementById("envelope-wrap");
  const envWaxSeal = document.getElementById("env-wax-seal");

  if (stampSlotsEl && stampTrayEl && envCountEl && sealBtn && envelopeWrap && envWaxSeal) {
    let chosenStamps = Store.get<string[]>("stamps", []).slice(0, 3);

    const renderEnvelope = () => {
      envCountEl.textContent = `${toArabicRaw(chosenStamps.length)} من ٣`;
      sealBtn.disabled = chosenStamps.length < 3;

      stampSlotsEl.textContent = "";
      for (let i = 0; i < 3; i++) {
        const sid = chosenStamps[i];
        const st = STAMPS.find((s) => s.id === sid);
        const slot = document.createElement("button");
        slot.type = "button";
        slot.className = `stamp-slot${st ? " filled" : ""}`;
        slot.setAttribute("aria-label", st ? "إزالة الطابع" : `مكان طابع ${i + 1}`);
        if (st) {
          slot.innerHTML = flowerSvg(st.color);
          on(slot, "click", () => {
            chosenStamps = chosenStamps.filter((id) => id !== sid);
            Store.set("stamps", chosenStamps);
            renderEnvelope();
          });
        }
        stampSlotsEl.appendChild(slot);
      }

      stampTrayEl.querySelectorAll<HTMLButtonElement>(".stamp-btn").forEach((btn) => {
        btn.classList.toggle("used", chosenStamps.includes(btn.dataset.id || ""));
      });
    };

    const tryAddStamp = (id: string, btnEl: HTMLButtonElement) => {
      if (chosenStamps.includes(id)) return;
      if (chosenStamps.length >= 3) {
        btnEl.classList.remove("refuse");
        void btnEl.offsetWidth;
        btnEl.classList.add("refuse");
        return;
      }
      chosenStamps.push(id);
      Store.set("stamps", chosenStamps);
      renderEnvelope();
    };

    stampTrayEl.textContent = "";
    STAMPS.forEach((st) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "stamp-btn";
      btn.dataset.id = st.id;
      btn.setAttribute("aria-label", `اختيار طابع وردة ${st.id}`);
      btn.innerHTML = flowerSvg(st.color);

      let sX = 0;
      let sY = 0;
      let moved = false;
      let ghost: HTMLElement | null = null;

      on(btn, "pointerdown", (ev: Event) => {
        const e = ev as PointerEvent;
        sX = e.clientX;
        sY = e.clientY;
        moved = false;
        btn.setPointerCapture(e.pointerId);
      });
      on(btn, "pointermove", (ev: Event) => {
        const e = ev as PointerEvent;
        if (!btn.hasPointerCapture(e.pointerId)) return;
        if (!moved && Math.hypot(e.clientX - sX, e.clientY - sY) > 10) {
          moved = true;
          ghost = document.createElement("div");
          ghost.className = "orn-ghost";
          ghost.innerHTML = flowerSvg(st.color);
          root.appendChild(ghost);
          appendedNodes.push(ghost);
        }
        if (ghost) {
          ghost.style.left = `${e.clientX}px`;
          ghost.style.top = `${e.clientY}px`;
        }
      });
      on(btn, "pointerup", (ev: Event) => {
        const e = ev as PointerEvent;
        if (ghost) {
          ghost.remove();
          ghost = null;
        }
        if (!moved) {
          tryAddStamp(st.id, btn);
        } else {
          const r = envelopeWrap.getBoundingClientRect();
          if (
            e.clientX >= r.left - 20 &&
            e.clientX <= r.right + 20 &&
            e.clientY >= r.top - 20 &&
            e.clientY <= r.bottom + 20
          ) {
            tryAddStamp(st.id, btn);
          }
        }
        moved = false;
      });
      on(btn, "pointercancel", () => {
        if (ghost) {
          ghost.remove();
          ghost = null;
        }
        moved = false;
      });

      stampTrayEl.appendChild(btn);
    });

    renderEnvelope();

    on(sealBtn, "click", () => {
      if (chosenStamps.length < 3) return;
      sealBtn.disabled = true;
      envelopeWrap.classList.add("sealed");
      safeTimeout(() => envWaxSeal.classList.add("pressed"), 420);
      safeTimeout(() => envelopeWrap.classList.add("fly-away"), 1020);
      safeTimeout(() => {
        document
          .getElementById("beat-letter")
          ?.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth" });
        safeTimeout(() => {
          envelopeWrap.classList.remove("fly-away", "sealed");
          envWaxSeal.classList.remove("pressed");
          sealBtn.disabled = chosenStamps.length < 3;
        }, 900);
      }, 1520);
    });
  }

  // ========= BEAT 5: LETTER (TEXT NODES ONLY, NEVER innerHTML) =========
  const letterFrom = document.getElementById("letter-from");
  const letterTo = document.getElementById("letter-to");
  const letterBodyEl = document.getElementById("letter-body");
  const letterWaxSeal = document.getElementById("letter-wax-seal");

  if (letterFrom) letterFrom.textContent = `من: ${payload.fromName || "محمد"}`;
  if (letterTo) {
    letterTo.textContent = payload.toName ? `إلى: ${payload.toName}` : "إلى: [ الاسم ]";
  }

  const wordSpans: HTMLSpanElement[] = [];
  if (letterBodyEl) {
    letterBodyEl.textContent = "";
    payload.letterParagraphs.forEach((para) => {
      const p = document.createElement("p");
      const words = para.split(" ");
      words.forEach((word, wi) => {
        const sp = document.createElement("span");
        sp.className = `letter-word${reducedMotion ? " in" : ""}`;
        sp.textContent = word;
        p.appendChild(sp);
        if (wi < words.length - 1) p.appendChild(document.createTextNode(" "));
        wordSpans.push(sp);
      });
      letterBodyEl.appendChild(p);
    });
  }

  let letterPlayed = false;
  const playLetter = () => {
    if (letterPlayed || !letterWaxSeal) return;
    letterPlayed = true;
    if (reducedMotion) {
      letterWaxSeal.classList.add("pressed");
      return;
    }
    wordSpans.forEach((sp, i) => {
      safeTimeout(() => sp.classList.add("in"), i * 60);
    });
    const sealDelay = Math.min(2600, wordSpans.length * 60 + 220);
    safeTimeout(() => letterWaxSeal.classList.add("pressed"), sealDelay);
  };

  // ========= BEAT 6: MEMORIES + SCRATCH POLAROID B =========
  const datesListEl = document.getElementById("dates-list");
  if (datesListEl) {
    datesListEl.textContent = "";
    payload.dates.forEach((d, idx) => {
      const card = document.createElement("div");
      card.className = "date-card reveal";
      card.style.setProperty("--i", String(idx + 1));

      const cap = document.createElement("div");
      cap.className = "snowcap";
      cap.setAttribute("aria-hidden", "true");
      for (let k = 0; k < 7; k++) cap.appendChild(document.createElement("span"));

      const title = document.createElement("h3");
      title.className = "date-card-title";
      title.textContent = d.title;

      const dateEl = document.createElement("p");
      dateEl.className = "date-card-date";
      dateEl.textContent = d.date;

      const dot = document.createElement("div");
      dot.className = "date-wax-dot";
      dot.setAttribute("aria-hidden", "true");
      dot.textContent = "♥";

      card.append(cap, title, dateEl, dot);
      datesListEl.appendChild(card);
    });
  }

  const scratchCanvas = document.getElementById("scratch-canvas") as HTMLCanvasElement | null;
  const scratchBtn = document.getElementById("scratch-reveal-btn");
  if (scratchCanvas && scratchBtn) {
    const scCtx = scratchCanvas.getContext("2d");
    let scratchDone = Store.get("scratched", false);

    const finishScratch = () => {
      scratchDone = true;
      Store.set("scratched", true);
      scratchCanvas.classList.add("cleared");
      scratchBtn.classList.add("hidden");
    };

    const initScratchLayer = () => {
      if (!scCtx) return;
      if (scratchDone) {
        scratchCanvas.classList.add("cleared");
        scratchBtn.classList.add("hidden");
        return;
      }
      const rect = scratchCanvas.getBoundingClientRect();
      const w = Math.max(200, Math.round(rect.width || 244));
      const h = Math.max(250, Math.round(rect.height || 305));
      scratchCanvas.width = w;
      scratchCanvas.height = h;

      scCtx.globalCompositeOperation = "source-over";
      scCtx.clearRect(0, 0, w, h);
      scCtx.save();
      scCtx.beginPath();
      scCtx.moveTo(0, 0);
      scCtx.lineTo(w, 0);
      scCtx.lineTo(w, h - 10);
      for (let x = w; x >= 0; x -= 18) {
        scCtx.lineTo(x, h - 6 - ((x * 7) % 9));
      }
      scCtx.closePath();
      const grad = scCtx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, "#C9C4BC");
      grad.addColorStop(0.55, "#A9A29A");
      grad.addColorStop(1, "#8E877E");
      scCtx.fillStyle = grad;
      scCtx.fill();

      scCtx.fillStyle = "rgba(255,255,255,0.12)";
      for (let i = 0; i < 160; i++) {
        scCtx.fillRect((i * 53) % w, (i * 97) % h, 2, 2);
      }
      scCtx.fillStyle = "#EFE3C6";
      scCtx.font = "18px 'Great Vibes', 'Playfair Display', cursive";
      scCtx.textAlign = "center";
      scCtx.textBaseline = "middle";
      scCtx.fillText("scratch me", w / 2, h / 2);
      scCtx.restore();

      scCtx.globalCompositeOperation = "destination-out";
      scCtx.beginPath();
      scCtx.arc(22, 22, 26, 0, Math.PI * 2);
      scCtx.fill();
    };

    let isScratching = false;
    let strokeCount = 0;

    const checkRatio = () => {
      if (!scCtx) return;
      try {
        const pixels = scCtx.getImageData(
          0,
          0,
          scratchCanvas.width,
          scratchCanvas.height
        ).data;
        let cleared = 0;
        let total = 0;
        for (let i = 3; i < pixels.length; i += 4 * 16) {
          total++;
          if (pixels[i] < 128) cleared++;
        }
        if (total > 0 && cleared / total >= 0.55) finishScratch();
      } catch {
        if (strokeCount > 45) finishScratch();
      }
    };

    const scratchAt = (clientX: number, clientY: number) => {
      if (scratchDone || !scCtx) return;
      const rect = scratchCanvas.getBoundingClientRect();
      const x = ((clientX - rect.left) / rect.width) * scratchCanvas.width;
      const y = ((clientY - rect.top) / rect.height) * scratchCanvas.height;
      scCtx.globalCompositeOperation = "destination-out";
      scCtx.beginPath();
      scCtx.arc(x, y, 22, 0, Math.PI * 2);
      scCtx.fill();
      strokeCount++;
      if (strokeCount % 8 === 0) checkRatio();
    };

    on(scratchCanvas, "pointerdown", (ev: Event) => {
      const e = ev as PointerEvent;
      isScratching = true;
      scratchCanvas.setPointerCapture(e.pointerId);
      scratchAt(e.clientX, e.clientY);
    });
    on(scratchCanvas, "pointermove", (ev: Event) => {
      const e = ev as PointerEvent;
      if (isScratching) scratchAt(e.clientX, e.clientY);
    });
    on(scratchCanvas, "pointerup", () => {
      isScratching = false;
    });
    on(scratchCanvas, "pointercancel", () => {
      isScratching = false;
    });
    on(scratchBtn, "click", finishScratch);

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (!disposed) initScratchLayer();
      });
    } else {
      initScratchLayer();
    }
  }

  // ========= BEAT 7: TAGS + COUNTER + STORY =========
  const kraftRow = document.getElementById("kraft-row");
  if (kraftRow) {
    kraftRow.textContent = "";
    payload.tags.slice(0, 3).forEach((t, i) => {
      const el = document.createElement("div");
      el.className = "kraft-tag";
      el.style.setProperty("--dur", `${4.4 + i * 0.55}s`);
      el.style.setProperty("--delay", `${-i * 0.7}s`);
      el.textContent = t;
      kraftRow.appendChild(el);
    });
  }

  const tagsStripPanel = document.getElementById("tags-strip-panel");
  if (tagsStripPanel) {
    tagsStripPanel.textContent = "";
    payload.tags.slice(3, 5).forEach((t) => {
      const strip = document.createElement("div");
      strip.className = "tag-strip";
      const sp = document.createElement("span");
      sp.className = "ltr";
      sp.textContent = t;
      strip.appendChild(sp);
      tagsStripPanel.appendChild(strip);
    });
  }

  const cDays = document.getElementById("c-days");
  const cHours = document.getElementById("c-hours");
  const cMins = document.getElementById("c-mins");
  const cSecs = document.getElementById("c-secs");
  const startMs = new Date(payload.togetherSince).getTime();

  const updateCounter = () => {
    if (!cDays || !cHours || !cMins || !cSecs || Number.isNaN(startMs)) return;
    const diffSec = Math.floor(Math.abs(Date.now() - startMs) / 1000);
    cDays.textContent = toArabic(Math.floor(diffSec / 86400), 2);
    cHours.textContent = toArabic(Math.floor((diffSec % 86400) / 3600), 2);
    cMins.textContent = toArabic(Math.floor((diffSec % 3600) / 60), 2);
    cSecs.textContent = toArabic(diffSec % 60, 2);
  };
  updateCounter();
  safeInterval(updateCounter, 1000);

  const storyBtn = document.getElementById("story-btn");
  on(storyBtn, "click", () => {
    window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" });
  });

  // ========= INTERSECTION OBSERVERS =========
  const sectionPlayed = new Set<string>();
  const beatObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const sec = entry.target as HTMLElement;
        if (sec.id === "beat-envelope" && snowCanvas) {
          snowCanvas.classList.toggle("dimmed", entry.isIntersecting);
        }
        if (sec.id === "beat-bouquet") {
          if (entry.isIntersecting && !bouquetDone) {
            runBouquetBuild();
          } else if (!entry.isIntersecting && bouquetRaf && !bouquetDone) {
            cancelAnimationFrame(bouquetRaf);
            bouquetRaf = null;
            bouquetPlayed = false;
          }
        }
        if (entry.isIntersecting && !sectionPlayed.has(sec.id)) {
          sectionPlayed.add(sec.id);
          sec.querySelectorAll(".reveal").forEach((el) => el.classList.add("in-view"));
          if (sec.id === "beat-letter") playLetter();
        }
      }
    },
    { threshold: 0.35 }
  );
  observers.push(beatObserver);
  root.querySelectorAll("section.beat").forEach((sec) => beatObserver.observe(sec));

  const cardObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add("in-view");
          cardObserver.unobserve(entry.target);
        }
      }
    },
    { threshold: 0.25 }
  );
  observers.push(cardObserver);
  root.querySelectorAll(".date-card.reveal").forEach((el) => cardObserver.observe(el));

  return () => {
    disposed = true;
    timers.forEach((id) => window.clearTimeout(id));
    intervals.forEach((id) => window.clearInterval(id));
    rafIds.forEach((id) => cancelAnimationFrame(id));
    observers.forEach((o) => o.disconnect());
    appendedNodes.forEach((node) => node.remove());
    cleanups.forEach((fn) => fn());
    musicEl?.pause();
    voiceEl?.pause();
  };
}
