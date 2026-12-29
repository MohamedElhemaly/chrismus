"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  FlipHorizontal2,
  RotateCcw,
  RotateCw,
  Undo2,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";

export type AspectPreset =
  | "free"
  | "original"
  | "4:5"
  | "1:1"
  | "3:4"
  | "9:16"
  | "16:9";

const ASPECT_OPTIONS: { id: AspectPreset; label: string; ratio: number | null }[] = [
  { id: "free", label: "حر", ratio: null },
  { id: "original", label: "الأصلي", ratio: null },
  { id: "4:5", label: "4:5", ratio: 4 / 5 },
  { id: "1:1", label: "1:1", ratio: 1 },
  { id: "3:4", label: "3:4", ratio: 3 / 4 },
  { id: "9:16", label: "9:16", ratio: 9 / 16 },
  { id: "16:9", label: "16:9", ratio: 16 / 9 },
];

const MAX_SOURCE_DIM = 2048;
const MAX_OUTPUT_DIM = 1400;
const MAX_EXPORT_BYTES = 1.9 * 1024 * 1024;
const MIN_FREE_CROP_PX = 48;

interface CropRect {
  /** Normalized 0..1 relative to transformed source canvas */
  x: number;
  y: number;
  w: number;
  h: number;
}

interface ImageEditorModalProps {
  file: File;
  title?: string;
  defaultAspect?: AspectPreset;
  onCancel: () => void;
  onSave: (editedFile: File) => void | Promise<void>;
}

type HandleKind = "move" | "nw" | "ne" | "sw" | "se" | "n" | "s" | "e" | "w";

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function buildTransformedCanvas(
  img: HTMLImageElement,
  rotation: number,
  flipH: boolean
): HTMLCanvasElement {
  const rad = ((rotation % 360) + 360) % 360;
  const swap = rad === 90 || rad === 270;
  const rawW = swap ? img.naturalHeight : img.naturalWidth;
  const rawH = swap ? img.naturalWidth : img.naturalHeight;
  const scale = Math.min(1, MAX_SOURCE_DIM / Math.max(rawW, rawH, 1));
  const outW = Math.max(1, Math.round(rawW * scale));
  const outH = Math.max(1, Math.round(rawH * scale));

  const canvas = document.createElement("canvas");
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.translate(outW / 2, outH / 2);
  ctx.rotate((rad * Math.PI) / 180);
  if (flipH) ctx.scale(-1, 1);

  const drawW = img.naturalWidth * scale;
  const drawH = img.naturalHeight * scale;
  ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
  return canvas;
}

export function ImageEditorModal({
  file,
  title = "تعديل الصورة",
  defaultAspect = "4:5",
  onCancel,
  onSave,
}: ImageEditorModalProps) {
  const [imgEl, setImgEl] = useState<HTMLImageElement | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [saving, setSaving] = useState(false);

  const [rotation, setRotation] = useState(0); // 0, 90, 180, 270
  const [flipH, setFlipH] = useState(false);
  const [aspect, setAspect] = useState<AspectPreset>(defaultAspect);

  // Preset/locked-ratio pan & zoom state
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });

  // Free-crop normalized rect (0..1 on transformed source canvas)
  const [freeRect, setFreeRect] = useState<CropRect>({ x: 0, y: 0, w: 1, h: 1 });
  const [isDragging, setIsDragging] = useState(false);

  // Measured stage size
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [stageSize, setStageSize] = useState({ w: 320, h: 360 });
  const sourceCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Active pointers for drag & pinch-to-zoom
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchStartRef = useRef<{ dist: number; zoom: number } | null>(null);
  const dragStartRef = useRef<{
    kind: HandleKind;
    x: number;
    y: number;
    panX: number;
    panY: number;
    rect: CropRect;
  } | null>(null);

  // Load image from File
  useEffect(() => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      setImgEl(img);
      setLoadError(false);
    };
    img.onerror = () => {
      setLoadError(true);
    };
    img.src = url;
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [file]);

  // Escape key closes modal
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !saving) onCancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel, saving]);

  // Lock page scroll while editor is open
  useEffect(() => {
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = prev;
    };
  }, []);

  // Measure stage dimensions
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        setStageSize({ w: r.width, h: r.height });
      }
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Transformed upright source canvas dimensions
  const srcDims = useMemo(() => {
    if (!imgEl) return { w: 1, h: 1 };
    const rad = ((rotation % 360) + 360) % 360;
    const swap = rad === 90 || rad === 270;
    const rawW = swap ? imgEl.naturalHeight : imgEl.naturalWidth;
    const rawH = swap ? imgEl.naturalWidth : imgEl.naturalHeight;
    const scale = Math.min(1, MAX_SOURCE_DIM / Math.max(rawW, rawH, 1));
    return {
      w: Math.max(1, Math.round(rawW * scale)),
      h: Math.max(1, Math.round(rawH * scale)),
    };
  }, [imgEl, rotation]);

  // Rebuild upright source canvas when image / rotation / flip changes
  useEffect(() => {
    if (!imgEl) {
      sourceCanvasRef.current = null;
      return;
    }
    sourceCanvasRef.current = buildTransformedCanvas(imgEl, rotation, flipH);
  }, [imgEl, rotation, flipH]);

  // Draw the transformed source canvas into the live preview canvas whenever it changes or mode switches
  useEffect(() => {
    if (!imgEl) return;
    const preview = previewCanvasRef.current;
    const src = sourceCanvasRef.current;
    if (!preview || !src) return;
    if (preview.width !== src.width || preview.height !== src.height) {
      preview.width = src.width;
      preview.height = src.height;
    }
    const ctx = preview.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, preview.width, preview.height);
    ctx.drawImage(src, 0, 0);
  }, [imgEl, rotation, flipH, aspect]);

  const activeRatio = useMemo(() => {
    if (aspect === "free") return null;
    if (aspect === "original") return srcDims.w / srcDims.h;
    return ASPECT_OPTIONS.find((a) => a.id === aspect)?.ratio ?? 1;
  }, [aspect, srcDims.w, srcDims.h]);

  // Stage geometry with safe padding
  const innerW = Math.max(120, stageSize.w - 32);
  const innerH = Math.max(120, stageSize.h - 32);

  // Crop box dimensions in stage pixels (for preset / locked mode)
  const lockedBox = useMemo(() => {
    const ratio = activeRatio ?? srcDims.w / srcDims.h;
    let w = innerW;
    let h = w / ratio;
    if (h > innerH) {
      h = innerH;
      w = h * ratio;
    }
    return {
      w: Math.round(w),
      h: Math.round(h),
      x: Math.round((stageSize.w - w) / 2),
      y: Math.round((stageSize.h - h) / 2),
    };
  }, [activeRatio, innerW, innerH, stageSize.w, stageSize.h, srcDims.w, srcDims.h]);

  // Display scale of the full image fitted inside the stage (for free mode)
  const freeFit = useMemo(() => {
    const scale = Math.min(innerW / srcDims.w, innerH / srcDims.h);
    const w = srcDims.w * scale;
    const h = srcDims.h * scale;
    return {
      scale,
      w,
      h,
      x: (stageSize.w - w) / 2,
      y: (stageSize.h - h) / 2,
    };
  }, [innerW, innerH, srcDims.w, srcDims.h, stageSize.w, stageSize.h]);

  // Cover scale for locked mode so image always covers the crop box
  const lockedCover = useMemo(() => {
    const baseScale = Math.max(lockedBox.w / srcDims.w, lockedBox.h / srcDims.h);
    const effScale = baseScale * zoom;
    const drawW = srcDims.w * effScale;
    const drawH = srcDims.h * effScale;
    const maxPanX = Math.max(0, (drawW - lockedBox.w) / 2);
    const maxPanY = Math.max(0, (drawH - lockedBox.h) / 2);
    return { baseScale, effScale, drawW, drawH, maxPanX, maxPanY };
  }, [lockedBox.w, lockedBox.h, srcDims.w, srcDims.h, zoom]);

  const clampedPan = useMemo(
    () => ({
      x: clamp(pan.x, -lockedCover.maxPanX, lockedCover.maxPanX),
      y: clamp(pan.y, -lockedCover.maxPanY, lockedCover.maxPanY),
    }),
    [pan.x, pan.y, lockedCover.maxPanX, lockedCover.maxPanY]
  );

  // Reset pan & zoom on ratio or transform change
  const resetCropState = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setFreeRect({ x: 0, y: 0, w: 1, h: 1 });
  }, []);

  const handleAspectChange = (next: AspectPreset) => {
    if (next === "free" && aspect !== "free") {
      // Seed free rect from the currently visible locked crop region so the user's framing carries over!
      const imgLeft = lockedBox.x + lockedBox.w / 2 - lockedCover.drawW / 2 + clampedPan.x;
      const imgTop = lockedBox.y + lockedBox.h / 2 - lockedCover.drawH / 2 + clampedPan.y;
      const x = clamp((lockedBox.x - imgLeft) / lockedCover.drawW, 0, 0.9);
      const y = clamp((lockedBox.y - imgTop) / lockedCover.drawH, 0, 0.9);
      const w = clamp(lockedBox.w / lockedCover.drawW, 0.1, 1 - x);
      const h = clamp(lockedBox.h / lockedCover.drawH, 0.1, 1 - y);
      setFreeRect({ x, y, w, h });
    } else if (next !== "free") {
      setZoom(1);
      setPan({ x: 0, y: 0 });
    }
    setAspect(next);
  };

  const handleRotate = (delta: number) => {
    setRotation((r) => (r + delta + 360) % 360);
    resetCropState();
  };

  const handleFlip = () => {
    setFlipH((f) => !f);
  };

  const handleFullReset = () => {
    setRotation(0);
    setFlipH(false);
    setAspect(defaultAspect);
    resetCropState();
  };

  // Compute final normalized crop rect on source canvas
  const finalCrop = useMemo<CropRect>(() => {
    if (aspect === "free") return freeRect;
    const imgLeft = lockedBox.x + lockedBox.w / 2 - lockedCover.drawW / 2 + clampedPan.x;
    const imgTop = lockedBox.y + lockedBox.h / 2 - lockedCover.drawH / 2 + clampedPan.y;
    const x = clamp((lockedBox.x - imgLeft) / lockedCover.drawW, 0, 1);
    const y = clamp((lockedBox.y - imgTop) / lockedCover.drawH, 0, 1);
    const w = clamp(lockedBox.w / lockedCover.drawW, 0.01, 1 - x);
    const h = clamp(lockedBox.h / lockedCover.drawH, 0.01, 1 - y);
    return { x, y, w, h };
  }, [aspect, freeRect, lockedBox, lockedCover, clampedPan]);

  // Output pixel dimensions
  const outputDims = useMemo(() => {
    const rawW = Math.max(1, Math.round(finalCrop.w * srcDims.w));
    const rawH = Math.max(1, Math.round(finalCrop.h * srcDims.h));
    const scale = Math.min(1, MAX_OUTPUT_DIM / Math.max(rawW, rawH, 1));
    return {
      srcX: Math.round(finalCrop.x * srcDims.w),
      srcY: Math.round(finalCrop.y * srcDims.h),
      srcW: rawW,
      srcH: rawH,
      outW: Math.max(1, Math.round(rawW * scale)),
      outH: Math.max(1, Math.round(rawH * scale)),
    };
  }, [finalCrop, srcDims.w, srcDims.h]);

  // Pointer handlers for locked-ratio pan & pinch-to-zoom
  const onLockedPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    setIsDragging(true);

    if (pointersRef.current.size === 2) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      pinchStartRef.current = { dist: Math.max(1, dist), zoom };
      dragStartRef.current = null;
    } else if (pointersRef.current.size === 1) {
      dragStartRef.current = {
        kind: "move",
        x: e.clientX,
        y: e.clientY,
        panX: clampedPan.x,
        panY: clampedPan.y,
        rect: freeRect,
      };
    }
  };

  const onLockedPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pointersRef.current.has(e.pointerId)) return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointersRef.current.size === 2 && pinchStartRef.current) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const nextZoom = clamp(
        pinchStartRef.current.zoom * (dist / pinchStartRef.current.dist),
        1,
        4
      );
      setZoom(nextZoom);
      return;
    }

    const start = dragStartRef.current;
    if (start && pointersRef.current.size === 1) {
      const dx = e.clientX - start.x;
      const dy = e.clientY - start.y;
      setPan({
        x: clamp(start.panX + dx, -lockedCover.maxPanX, lockedCover.maxPanX),
        y: clamp(start.panY + dy, -lockedCover.maxPanY, lockedCover.maxPanY),
      });
    }
  };

  const onLockedPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size < 2) pinchStartRef.current = null;
    if (pointersRef.current.size === 0) {
      dragStartRef.current = null;
      setIsDragging(false);
    }
  };

  const onLockedWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (aspect === "free") return;
    const factor = e.deltaY < 0 ? 1.08 : 0.92;
    setZoom((z) => clamp(Number((z * factor).toFixed(3)), 1, 4));
  };

  // Pointer handlers for free crop handles
  const startFreeDrag = (kind: HandleKind, e: React.PointerEvent) => {
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setIsDragging(true);
    dragStartRef.current = {
      kind,
      x: e.clientX,
      y: e.clientY,
      panX: 0,
      panY: 0,
      rect: { ...freeRect },
    };
  };

  const onFreeMove = (e: React.PointerEvent) => {
    const start = dragStartRef.current;
    if (!start) return;
    const dx = (e.clientX - start.x) / Math.max(1, freeFit.w);
    const dy = (e.clientY - start.y) / Math.max(1, freeFit.h);
    const minW = Math.min(1, MIN_FREE_CROP_PX / Math.max(1, freeFit.w));
    const minH = Math.min(1, MIN_FREE_CROP_PX / Math.max(1, freeFit.h));

    let { x, y, w, h } = start.rect;
    const k = start.kind;

    if (k === "move") {
      x = clamp(start.rect.x + dx, 0, 1 - start.rect.w);
      y = clamp(start.rect.y + dy, 0, 1 - start.rect.h);
    } else {
      if (k.includes("w")) {
        const right = start.rect.x + start.rect.w;
        x = clamp(start.rect.x + dx, 0, right - minW);
        w = right - x;
      }
      if (k.includes("e")) {
        w = clamp(start.rect.w + dx, minW, 1 - start.rect.x);
      }
      if (k.includes("n")) {
        const bottom = start.rect.y + start.rect.h;
        y = clamp(start.rect.y + dy, 0, bottom - minH);
        h = bottom - y;
      }
      if (k.includes("s")) {
        h = clamp(start.rect.h + dy, minH, 1 - start.rect.y);
      }
    }

    setFreeRect({ x, y, w, h });
  };

  const endFreeDrag = () => {
    dragStartRef.current = null;
    setIsDragging(false);
  };

  // Export final cropped JPEG File
  const handleSave = async () => {
    const src = sourceCanvasRef.current;
    if (!src || saving) return;
    setSaving(true);
    try {
      const out = document.createElement("canvas");
      out.width = outputDims.outW;
      out.height = outputDims.outH;
      const ctx = out.getContext("2d");
      if (!ctx) throw new Error("NO_CTX");
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(
        src,
        outputDims.srcX,
        outputDims.srcY,
        outputDims.srcW,
        outputDims.srcH,
        0,
        0,
        outputDims.outW,
        outputDims.outH
      );

      let blob: Blob | null = null;
      for (const quality of [0.88, 0.78, 0.68, 0.56]) {
        blob = await new Promise<Blob | null>((resolve) =>
          out.toBlob((b) => resolve(b), "image/jpeg", quality)
        );
        if (blob && blob.size <= MAX_EXPORT_BYTES) break;
      }
      if (!blob) throw new Error("EXPORT_FAILED");

      const baseName = file.name.replace(/\.[^.]+$/, "") || "photo";
      const editedFile = new File([blob], `${baseName}.jpg`, {
        type: "image/jpeg",
      });
      await onSave(editedFile);
    } finally {
      setSaving(false);
    }
  };

  // Computed free-crop box in stage px
  const freeBoxPx = {
    left: freeFit.x + freeRect.x * freeFit.w,
    top: freeFit.y + freeRect.y * freeFit.h,
    width: freeRect.w * freeFit.w,
    height: freeRect.h * freeFit.h,
  };

  return (
    <div
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-[120] flex flex-col bg-[#140508] text-[#F6EBD7] select-none"
    >
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-3 border-b border-[#D8B26A]/25 bg-[#2B070C]/95 px-4 py-3 shrink-0">
        <button
          type="button"
          onClick={onCancel}
          disabled={saving}
          className="inline-flex min-h-[40px] items-center gap-1 rounded-full border border-[#D8B26A]/35 px-3.5 text-[13px] font-bold text-[#F6EBD7] disabled:opacity-50"
        >
          <X className="h-4 w-4" />
          <span>إلغاء</span>
        </button>

        <div className="text-center leading-tight">
          <p className="text-[14px] font-extrabold text-[#F1DCA6]">{title}</p>
          <p dir="ltr" className="text-[11px] font-mono text-[#D8B26A]/85">
            {outputDims.outW} × {outputDims.outH} px
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handleSave()}
          disabled={saving || !imgEl || loadError}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-gradient-to-l from-[#F1DCA6] to-[#D8B26A] px-4 text-[13px] font-extrabold text-[#2B070C] shadow-md disabled:opacity-50"
        >
          <Check className="h-4 w-4" />
          <span>{saving ? "بيحفظ..." : "حفظ"}</span>
        </button>
      </div>

      {/* Stage */}
      <div
        ref={stageRef}
        className="relative flex-1 overflow-hidden bg-[#0E0406]"
        onWheel={onLockedWheel}
      >
        {loadError && (
          <div className="grid h-full place-items-center p-6 text-center text-[14px] text-[#F1DCA6]">
            مش قادر أفتح الصورة دي، جرّب صورة تانية.
          </div>
        )}

        {!imgEl && !loadError && (
          <div className="grid h-full place-items-center text-[13px] text-[#D8B26A]">
            جاري تجهيز الصورة...
          </div>
        )}

        {imgEl && aspect !== "free" && (
          <div
            className="absolute inset-0 touch-none cursor-grab active:cursor-grabbing"
            onPointerDown={onLockedPointerDown}
            onPointerMove={onLockedPointerMove}
            onPointerUp={onLockedPointerUp}
            onPointerCancel={onLockedPointerUp}
          >
            {/* Moving image preview */}
            <canvas
              ref={previewCanvasRef}
              className="pointer-events-none absolute max-w-none"
              style={{
                width: lockedCover.drawW,
                height: lockedCover.drawH,
                left: lockedBox.x + lockedBox.w / 2 - lockedCover.drawW / 2 + clampedPan.x,
                top: lockedBox.y + lockedBox.h / 2 - lockedCover.drawH / 2 + clampedPan.y,
              }}
            />

            {/* Dim overlay around crop frame using box-shadow */}
            <div
              className="pointer-events-none absolute border-2 border-[#F1DCA6] rounded-[4px]"
              style={{
                left: lockedBox.x,
                top: lockedBox.y,
                width: lockedBox.w,
                height: lockedBox.h,
                boxShadow: "0 0 0 9999px rgba(10, 2, 4, 0.72)",
              }}
            >
              {/* Rule of thirds grid */}
              <div
                className={`absolute inset-0 transition-opacity duration-150 ${
                  isDragging ? "opacity-90" : "opacity-35"
                }`}
              >
                <div className="absolute inset-y-0 left-1/3 w-px bg-white/60" />
                <div className="absolute inset-y-0 left-2/3 w-px bg-white/60" />
                <div className="absolute inset-x-0 top-1/3 h-px bg-white/60" />
                <div className="absolute inset-x-0 top-2/3 h-px bg-white/60" />
              </div>
              {/* Corner accents */}
              <span className="absolute -top-0.5 -left-0.5 h-5 w-5 border-t-[3px] border-l-[3px] border-[#F1DCA6]" />
              <span className="absolute -top-0.5 -right-0.5 h-5 w-5 border-t-[3px] border-r-[3px] border-[#F1DCA6]" />
              <span className="absolute -bottom-0.5 -left-0.5 h-5 w-5 border-b-[3px] border-l-[3px] border-[#F1DCA6]" />
              <span className="absolute -bottom-0.5 -right-0.5 h-5 w-5 border-b-[3px] border-r-[3px] border-[#F1DCA6]" />
            </div>

            <p className="pointer-events-none absolute bottom-3 inset-x-0 text-center text-[11.5px] font-bold text-[#F6EBD7]/80 drop-shadow">
              اسحب الصورة عشان تختار الحتة اللي هتظهر · قرّب بصوابعك أو السلايدر
            </p>
          </div>
        )}

        {imgEl && aspect === "free" && (
          <div className="absolute inset-0 touch-none">
            <canvas
              ref={previewCanvasRef}
              className="pointer-events-none absolute max-w-none"
              style={{
                left: freeFit.x,
                top: freeFit.y,
                width: freeFit.w,
                height: freeFit.h,
              }}
            />

            {/* Draggable/resizable free crop box */}
            <div
              className="absolute border-2 border-[#F1DCA6] cursor-move"
              style={{
                left: freeBoxPx.left,
                top: freeBoxPx.top,
                width: freeBoxPx.width,
                height: freeBoxPx.height,
                boxShadow: "0 0 0 9999px rgba(10, 2, 4, 0.72)",
              }}
              onPointerDown={(e) => startFreeDrag("move", e)}
              onPointerMove={onFreeMove}
              onPointerUp={endFreeDrag}
              onPointerCancel={endFreeDrag}
            >
              {/* Rule of thirds grid */}
              <div
                className={`pointer-events-none absolute inset-0 transition-opacity duration-150 ${
                  isDragging ? "opacity-90" : "opacity-40"
                }`}
              >
                <div className="absolute inset-y-0 left-1/3 w-px bg-white/60" />
                <div className="absolute inset-y-0 left-2/3 w-px bg-white/60" />
                <div className="absolute inset-x-0 top-1/3 h-px bg-white/60" />
                <div className="absolute inset-x-0 top-2/3 h-px bg-white/60" />
              </div>

              {/* 4 Corner handles (large touch targets) */}
              {(
                [
                  { kind: "nw", pos: "-top-4 -left-4 cursor-nwse-resize", bar: "top-3.5 left-3.5 border-t-[4px] border-l-[4px]" },
                  { kind: "ne", pos: "-top-4 -right-4 cursor-nesw-resize", bar: "top-3.5 right-3.5 border-t-[4px] border-r-[4px]" },
                  { kind: "sw", pos: "-bottom-4 -left-4 cursor-nesw-resize", bar: "bottom-3.5 left-3.5 border-b-[4px] border-l-[4px]" },
                  { kind: "se", pos: "-bottom-4 -right-4 cursor-nwse-resize", bar: "bottom-3.5 right-3.5 border-b-[4px] border-r-[4px]" },
                ] as const
              ).map((h) => (
                <div
                  key={h.kind}
                  className={`absolute h-9 w-9 ${h.pos}`}
                  onPointerDown={(e) => startFreeDrag(h.kind, e)}
                  onPointerMove={onFreeMove}
                  onPointerUp={endFreeDrag}
                  onPointerCancel={endFreeDrag}
                >
                  <span className={`absolute h-5 w-5 border-[#F1DCA6] ${h.bar}`} />
                </div>
              ))}

              {/* 4 Edge handles */}
              <div
                className="absolute -top-3 left-6 right-6 h-6 cursor-ns-resize flex items-center justify-center"
                onPointerDown={(e) => startFreeDrag("n", e)}
                onPointerMove={onFreeMove}
                onPointerUp={endFreeDrag}
                onPointerCancel={endFreeDrag}
              >
                <span className="h-1 w-8 rounded-full bg-[#F1DCA6]" />
              </div>
              <div
                className="absolute -bottom-3 left-6 right-6 h-6 cursor-ns-resize flex items-center justify-center"
                onPointerDown={(e) => startFreeDrag("s", e)}
                onPointerMove={onFreeMove}
                onPointerUp={endFreeDrag}
                onPointerCancel={endFreeDrag}
              >
                <span className="h-1 w-8 rounded-full bg-[#F1DCA6]" />
              </div>
              <div
                className="absolute -left-3 top-6 bottom-6 w-6 cursor-ew-resize flex items-center justify-center"
                onPointerDown={(e) => startFreeDrag("w", e)}
                onPointerMove={onFreeMove}
                onPointerUp={endFreeDrag}
                onPointerCancel={endFreeDrag}
              >
                <span className="w-1 h-8 rounded-full bg-[#F1DCA6]" />
              </div>
              <div
                className="absolute -right-3 top-6 bottom-6 w-6 cursor-ew-resize flex items-center justify-center"
                onPointerDown={(e) => startFreeDrag("e", e)}
                onPointerMove={onFreeMove}
                onPointerUp={endFreeDrag}
                onPointerCancel={endFreeDrag}
              >
                <span className="w-1 h-8 rounded-full bg-[#F1DCA6]" />
              </div>
            </div>

            <p className="pointer-events-none absolute bottom-3 inset-x-0 text-center text-[11.5px] font-bold text-[#F6EBD7]/80 drop-shadow">
              اسحب الحواف أو الزوايا لقص الصورة بالأبعاد اللي تحبها
            </p>
          </div>
        )}
      </div>

      {/* Bottom Controls */}
      <div className="shrink-0 space-y-3 border-t border-[#D8B26A]/25 bg-[#2B070C]/98 px-4 pt-3 pb-[calc(14px+env(safe-area-inset-bottom))]">
        {/* Aspect Ratio Chips */}
        <div className="flex items-center justify-start sm:justify-center gap-1.5 overflow-x-auto pb-0.5">
          {ASPECT_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => handleAspectChange(opt.id)}
              aria-pressed={aspect === opt.id}
              dir={opt.id.includes(":") ? "ltr" : "rtl"}
              className={`shrink-0 min-h-[36px] rounded-full px-3.5 text-[12px] font-bold border transition ${
                aspect === opt.id
                  ? "border-[#F1DCA6] bg-[#F1DCA6] text-[#2B070C]"
                  : "border-[#D8B26A]/35 bg-white/5 text-[#F6EBD7]"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {/* Zoom Slider (preset modes) */}
        {aspect !== "free" && (
          <div className="mx-auto flex max-w-sm items-center gap-3">
            <button
              type="button"
              aria-label="تصغير"
              onClick={() => setZoom((z) => clamp(Number((z - 0.15).toFixed(2)), 1, 4))}
              className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-[#D8B26A]/35 text-[#F1DCA6]"
            >
              <ZoomOut className="h-4 w-4" />
            </button>
            <input
              type="range"
              min={1}
              max={4}
              step={0.01}
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
              aria-label="التكبير"
              className="flex-1 accent-[#D8B26A]"
            />
            <button
              type="button"
              aria-label="تكبير"
              onClick={() => setZoom((z) => clamp(Number((z + 0.15).toFixed(2)), 1, 4))}
              className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-[#D8B26A]/35 text-[#F1DCA6]"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
            <span dir="ltr" className="w-10 text-center font-mono text-[11.5px] text-[#D8B26A]">
              {zoom.toFixed(1)}×
            </span>
          </div>
        )}

        {/* Transform Buttons */}
        <div className="flex items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => handleRotate(-90)}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#D8B26A]/30 bg-white/5 px-3 text-[12px] font-bold text-[#F6EBD7]"
          >
            <RotateCcw className="h-4 w-4 text-[#D8B26A]" />
            <span>لف يسار</span>
          </button>
          <button
            type="button"
            onClick={() => handleRotate(90)}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#D8B26A]/30 bg-white/5 px-3 text-[12px] font-bold text-[#F6EBD7]"
          >
            <RotateCw className="h-4 w-4 text-[#D8B26A]" />
            <span>لف يمين</span>
          </button>
          <button
            type="button"
            onClick={handleFlip}
            aria-pressed={flipH}
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 text-[12px] font-bold ${
              flipH
                ? "border-[#F1DCA6] bg-[#F1DCA6]/20 text-[#F1DCA6]"
                : "border-[#D8B26A]/30 bg-white/5 text-[#F6EBD7]"
            }`}
          >
            <FlipHorizontal2 className="h-4 w-4 text-[#D8B26A]" />
            <span>اقلب</span>
          </button>
          <button
            type="button"
            onClick={handleFullReset}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#D8B26A]/30 bg-white/5 px-3 text-[12px] font-bold text-[#F6EBD7]"
          >
            <Undo2 className="h-4 w-4 text-[#D8B26A]" />
            <span>إعادة</span>
          </button>
        </div>
      </div>
    </div>
  );
}
