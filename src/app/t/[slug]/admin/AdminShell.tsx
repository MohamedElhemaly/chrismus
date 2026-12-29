"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  AlertCircle,
  Copy,
  Crop,
  ExternalLink,
  LogOut,
  Upload,
  Trash2,
} from "lucide-react";
import { ADMIN_COPY } from "@/lib/copy";
import { uploadTenantMedia } from "@/lib/client-upload";
import { formatReplyTime, toArabicIndic, toLocalDatetimeInputValue } from "@/lib/format";
import { ImageEditorModal, type AspectPreset } from "./ImageEditorModal";
import {
  PHOTO_SLOTS,
  STORY_BG_COLORS,
  type AdminPayload,
  type DateCard,
  type PhotoSlot,
  type ReplyItem,
  type StoryBgColor,
} from "@/lib/types";

type TabId =
  | "gate"
  | "texts"
  | "photos"
  | "tree"
  | "story"
  | "replies"
  | "scenes"
  | "dates"
  | "tags"
  | "audio"
  | "preview"
  | "security";

const TAB_ORDER: TabId[] = [
  "gate",
  "texts",
  "photos",
  "tree",
  "story",
  "replies",
  "scenes",
  "dates",
  "tags",
  "audio",
  "preview",
  "security",
];

const PHOTO_LABELS: Record<PhotoSlot, string> = {
  gate: "صورة القلب",
  polaroid_a: "بولارويد ١",
  polaroid_b: "بولارويد ٢ (تحت الخدش)",
  tree_1: "صورة الشجرة ١",
  tree_2: "صورة الشجرة ٢",
};

const PHOTO_DEFAULT_ASPECT: Record<PhotoSlot, AspectPreset> = {
  gate: "4:5",
  polaroid_a: "4:5",
  polaroid_b: "4:5",
  tree_1: "1:1",
  tree_2: "1:1",
};

interface EditorState {
  file: File;
  title: string;
  defaultAspect: AspectPreset;
  onSave: (edited: File) => Promise<void>;
}

interface AdminShellProps {
  slug: string;
  initialData: AdminPayload;
  publicBaseUrl: string;
}

export function AdminShell({ slug, initialData, publicBaseUrl }: AdminShellProps) {
  const [data, setData] = useState<AdminPayload>(initialData);
  const [tab, setTab] = useState<TabId>("gate");
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [uploadingSlot, setUploadingSlot] = useState<string | null>(null);
  const [toast, setToast] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  // Editable drafts
  const [gateHint, setGateHint] = useState(initialData.page.gateHint);
  const [newGatePassword, setNewGatePassword] = useState("");
  const [confirmGatePassword, setConfirmGatePassword] = useState("");

  const [yearText, setYearText] = useState(initialData.page.yearText);
  const [heroTitle, setHeroTitle] = useState(initialData.page.heroTitle);
  const [heroSubtitle, setHeroSubtitle] = useState(initialData.page.heroSubtitle);
  const [fromName, setFromName] = useState(initialData.page.fromName);
  const [toName, setToName] = useState(initialData.page.toName);
  const [letterTitle, setLetterTitle] = useState(initialData.page.letterTitle);
  const [letterBody, setLetterBody] = useState(initialData.page.letterBody);
  const [treeTitle, setTreeTitle] = useState(initialData.page.treeTitle);
  const [treeSubtitle, setTreeSubtitle] = useState(initialData.page.treeSubtitle);
  const [counterTitle, setCounterTitle] = useState(initialData.page.counterTitle);
  const [counterSubtitle, setCounterSubtitle] = useState(initialData.page.counterSubtitle);
  const [datesTitle, setDatesTitle] = useState(initialData.page.datesTitle);
  const [togetherSinceInput, setTogetherSinceInput] = useState(
    toLocalDatetimeInputValue(initialData.page.togetherSince)
  );
  const [counterTargetInput, setCounterTargetInput] = useState(
    initialData.page.counterTargetAt
      ? toLocalDatetimeInputValue(initialData.page.counterTargetAt)
      : ""
  );
  const [counterTargetLabel, setCounterTargetLabel] = useState(
    initialData.page.counterTargetLabel
  );
  const [closingTitle, setClosingTitle] = useState(initialData.page.closingTitle);
  const [closingBody, setClosingBody] = useState(initialData.page.closingBody);

  const [messages, setMessages] = useState<string[]>(() => {
    const base = [...initialData.page.messages];
    while (base.length < 3) base.push("");
    return base.slice(0, 3);
  });
  const [reasons, setReasons] = useState<string[]>(() => {
    const base = [...initialData.page.reasons];
    while (base.length < 7) base.push("");
    return base.slice(0, 7);
  });
  const [lyrics, setLyrics] = useState<string[]>(() => {
    const base = [...initialData.page.lyrics];
    while (base.length < 4) base.push("");
    return base.slice(0, 4);
  });

  // Tree ornaments tab
  const [ornamentBusy, setOrnamentBusy] = useState<number | null>(null);
  const [ornamentDraft, setOrnamentDraft] = useState<
    Record<number, { caption: string; dateLabel: string }>
  >(() =>
    Object.fromEntries(
      initialData.treeOrnaments.map((o) => [
        o.position,
        { caption: o.caption, dateLabel: o.dateLabel },
      ])
    )
  );

  // Story tab
  const [storyBusy, setStoryBusy] = useState(false);
  const [storyCaption, setStoryCaption] = useState("");
  const [storyText, setStoryText] = useState("");
  const [storyBg, setStoryBg] = useState<StoryBgColor>("wine");
  const [slideDraft, setSlideDraft] = useState<Record<string, string>>({});

  // Replies tab
  const [replies, setReplies] = useState<ReplyItem[] | null>(null);
  const [repliesBusy, setRepliesBusy] = useState(false);

  const [captions, setCaptions] = useState<Record<PhotoSlot, string>>({
    gate: initialData.photos.gate.caption,
    polaroid_a: initialData.photos.polaroid_a.caption,
    polaroid_b: initialData.photos.polaroid_b.caption,
    tree_1: initialData.photos.tree_1.caption,
    tree_2: initialData.photos.tree_2.caption,
  });

  const [dates, setDates] = useState<DateCard[]>(() => {
    const base = [...initialData.page.dates];
    while (base.length < 3) base.push({ title: "", date: "" });
    return base.slice(0, 3);
  });

  const [tags, setTags] = useState<string[]>(() => {
    const base = [...initialData.page.tags];
    while (base.length < 5) base.push("");
    return base.slice(0, 5);
  });

  // Security tab
  const [currentPassword, setCurrentPassword] = useState("");
  const [nextPassword, setNextPassword] = useState("");
  const [confirmNextPassword, setConfirmNextPassword] = useState("");

  // Image editor modal
  const [editor, setEditor] = useState<EditorState | null>(null);
  const [loadingEditor, setLoadingEditor] = useState(false);

  const openEditorForFile = (
    file: File,
    title: string,
    defaultAspect: AspectPreset,
    onSave: (edited: File) => Promise<void>
  ) => {
    if (!file.type.startsWith("image/")) {
      notify("err", ADMIN_COPY.messages.notAnImage);
      return;
    }
    setEditor({ file, title, defaultAspect, onSave });
  };

  const openEditorForUrl = async (
    url: string,
    filename: string,
    title: string,
    defaultAspect: AspectPreset,
    onSave: (edited: File) => Promise<void>
  ) => {
    setLoadingEditor(true);
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error("FETCH_FAILED");
      const blob = await res.blob();
      const type = blob.type || "image/jpeg";
      const file = new File([blob], filename, { type });
      setEditor({ file, title, defaultAspect, onSave });
    } catch {
      notify("err", "مش قادر أفتح الصورة للتعديل، ارفعها من جديد");
    } finally {
      setLoadingEditor(false);
    }
  };

  const notify = (kind: "ok" | "err", text: string) => {
    setToast({ kind, text });
    window.setTimeout(() => setToast((cur) => (cur?.text === text ? null : cur)), 3200);
  };

  const loadReplies = async () => {
    setRepliesBusy(true);
    try {
      const res = await fetch(`/api/t/${encodeURIComponent(slug)}/admin/replies`);
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify("err", typeof json.error === "string" ? json.error : ADMIN_COPY.messages.saveFailed);
        return;
      }
      setReplies(json.replies as ReplyItem[]);
    } catch {
      notify("err", ADMIN_COPY.messages.saveFailed);
    } finally {
      setRepliesBusy(false);
    }
  };

  const markAllRead = async () => {
    setRepliesBusy(true);
    try {
      const res = await fetch(`/api/t/${encodeURIComponent(slug)}/admin/replies`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify("err", typeof json.error === "string" ? json.error : ADMIN_COPY.messages.saveFailed);
        return;
      }
      if (json.data) setData(json.data as AdminPayload);
      setReplies((prev) =>
        prev
          ? prev.map((r) => ({ ...r, readAt: r.readAt ?? new Date().toISOString() }))
          : prev
      );
      notify("ok", ADMIN_COPY.messages.saved);
    } catch {
      notify("err", ADMIN_COPY.messages.saveFailed);
    } finally {
      setRepliesBusy(false);
    }
  };

  const removeReply = async (id: string) => {
    try {
      const res = await fetch(
        `/api/t/${encodeURIComponent(slug)}/admin/replies?id=${encodeURIComponent(id)}`,
        { method: "DELETE" }
      );
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify("err", typeof json.error === "string" ? json.error : ADMIN_COPY.messages.saveFailed);
        return;
      }
      if (json.data) setData(json.data as AdminPayload);
      setReplies((prev) => (prev ? prev.filter((r) => r.id !== id) : prev));
      notify("ok", ADMIN_COPY.messages.saved);
    } catch {
      notify("err", ADMIN_COPY.messages.saveFailed);
    }
  };

  const uploadOrnament = async (position: number, file: File) => {
    setOrnamentBusy(position);
    try {
      const draft = ornamentDraft[position] ?? { caption: "", dateLabel: "" };
      const form = new FormData();
      form.append("position", String(position));
      form.append("caption", draft.caption);
      form.append("dateLabel", draft.dateLabel);
      form.append("file", file);
      const res = await fetch(`/api/t/${encodeURIComponent(slug)}/admin/ornaments`, {
        method: "POST",
        body: form,
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify("err", typeof json.error === "string" ? json.error : ADMIN_COPY.messages.saveFailed);
        return;
      }
      if (json.data) setData(json.data as AdminPayload);
      notify("ok", ADMIN_COPY.messages.saved);
    } catch {
      notify("err", ADMIN_COPY.messages.saveFailed);
    } finally {
      setOrnamentBusy(null);
    }
  };

  const saveOrnamentText = async (position: number) => {
    const draft = ornamentDraft[position] ?? { caption: "", dateLabel: "" };
    setOrnamentBusy(position);
    try {
      const res = await fetch(`/api/t/${encodeURIComponent(slug)}/admin/ornaments`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ position, ...draft }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify("err", typeof json.error === "string" ? json.error : ADMIN_COPY.messages.saveFailed);
        return;
      }
      if (json.data) setData(json.data as AdminPayload);
      notify("ok", ADMIN_COPY.messages.saved);
    } catch {
      notify("err", ADMIN_COPY.messages.saveFailed);
    } finally {
      setOrnamentBusy(null);
    }
  };

  const removeOrnament = async (position: number) => {
    setOrnamentBusy(position);
    try {
      const res = await fetch(
        `/api/t/${encodeURIComponent(slug)}/admin/ornaments?position=${position}`,
        { method: "DELETE" }
      );
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify("err", typeof json.error === "string" ? json.error : ADMIN_COPY.messages.saveFailed);
        return;
      }
      if (json.data) setData(json.data as AdminPayload);
      notify("ok", ADMIN_COPY.messages.saved);
    } catch {
      notify("err", ADMIN_COPY.messages.saveFailed);
    } finally {
      setOrnamentBusy(null);
    }
  };

  const addStorySlide = async (kind: "photo" | "text", file?: File) => {
    setStoryBusy(true);
    try {
      const form = new FormData();
      form.append("kind", kind);
      if (kind === "photo" && file) {
        form.append("caption", storyCaption);
        form.append("file", file);
      } else {
        form.append("caption", storyText);
        form.append("bgColor", storyBg);
      }
      const res = await fetch(`/api/t/${encodeURIComponent(slug)}/admin/story`, {
        method: "POST",
        body: form,
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify("err", typeof json.error === "string" ? json.error : ADMIN_COPY.messages.saveFailed);
        return;
      }
      if (json.data) setData(json.data as AdminPayload);
      if (kind === "photo") setStoryCaption("");
      else setStoryText("");
      notify("ok", ADMIN_COPY.messages.saved);
    } catch {
      notify("err", ADMIN_COPY.messages.saveFailed);
    } finally {
      setStoryBusy(false);
    }
  };

  const replaceStorySlidePhoto = async (slideId: string, file: File) => {
    setStoryBusy(true);
    try {
      const form = new FormData();
      form.append("kind", "photo");
      form.append("replaceId", slideId);
      form.append("file", file);
      const res = await fetch(`/api/t/${encodeURIComponent(slug)}/admin/story`, {
        method: "POST",
        body: form,
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify("err", typeof json.error === "string" ? json.error : ADMIN_COPY.messages.saveFailed);
        return;
      }
      if (json.data) setData(json.data as AdminPayload);
      notify("ok", ADMIN_COPY.messages.saved);
    } catch {
      notify("err", ADMIN_COPY.messages.saveFailed);
    } finally {
      setStoryBusy(false);
    }
  };

  const patchStory = async (payload: Record<string, unknown>) => {
    setStoryBusy(true);
    try {
      const res = await fetch(`/api/t/${encodeURIComponent(slug)}/admin/story`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify("err", typeof json.error === "string" ? json.error : ADMIN_COPY.messages.saveFailed);
        return;
      }
      if (json.data) setData(json.data as AdminPayload);
      notify("ok", ADMIN_COPY.messages.saved);
    } catch {
      notify("err", ADMIN_COPY.messages.saveFailed);
    } finally {
      setStoryBusy(false);
    }
  };

  const saveSlideCaption = async (id: string) => {
    const slide = data.storySlides.find((s) => s.id === id);
    const caption = slideDraft[id] ?? slide?.caption ?? "";
    await patchStory({ slides: [{ id, caption }] });
  };

  const moveSlide = async (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= data.storySlides.length) return;
    const order = data.storySlides.map((s) => s.id);
    const [moved] = order.splice(index, 1);
    order.splice(target, 0, moved);
    await patchStory({ order });
  };

  const removeSlide = async (id: string) => {
    setStoryBusy(true);
    try {
      const res = await fetch(
        `/api/t/${encodeURIComponent(slug)}/admin/story?id=${encodeURIComponent(id)}`,
        { method: "DELETE" }
      );
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify("err", typeof json.error === "string" ? json.error : ADMIN_COPY.messages.saveFailed);
        return;
      }
      if (json.data) setData(json.data as AdminPayload);
      notify("ok", ADMIN_COPY.messages.saved);
    } catch {
      notify("err", ADMIN_COPY.messages.saveFailed);
    } finally {
      setStoryBusy(false);
    }
  };

  const switchTab = (next: TabId) => {
    if (dirty && next !== tab) {
      notify("err", ADMIN_COPY.messages.unsavedWarn);
      setDirty(false);
    }
    setFieldErrors({});
    setTab(next);
    if (next === "replies") void loadReplies();
  };

  const publicUrl = `${publicBaseUrl.replace(/\/$/, "")}/t/${slug}`;

  const patchPage = async (payload: Record<string, unknown>) => {
    setBusy(true);
    setFieldErrors({});
    try {
      const res = await fetch(`/api/t/${encodeURIComponent(slug)}/admin/page`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (json.fieldErrors) setFieldErrors(json.fieldErrors);
        notify("err", typeof json.error === "string" ? json.error : ADMIN_COPY.messages.saveFailed);
        return false;
      }
      if (json.data) setData(json.data as AdminPayload);
      setDirty(false);
      notify("ok", ADMIN_COPY.messages.saved);
      return true;
    } catch {
      notify("err", ADMIN_COPY.messages.saveFailed);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const handleUpload = async (
    slot: PhotoSlot | "voice" | "music",
    file: File,
    skipCompress = false
  ) => {
    setUploadingSlot(slot);
    try {
      const caption = slot === "polaroid_a" || slot === "polaroid_b" ? captions[slot] : "";
      const { data: nextData } = await uploadTenantMedia(
        slug,
        slot,
        file,
        caption,
        skipCompress
      );
      setData(nextData);
      notify("ok", ADMIN_COPY.messages.saved);
    } catch (err) {
      const status = (err as { status?: number }).status;
      if (status === 413) notify("err", ADMIN_COPY.messages.imageTooLarge);
      else notify("err", err instanceof Error ? err.message : ADMIN_COPY.messages.saveFailed);
    } finally {
      setUploadingSlot(null);
    }
  };

  const handleRemoveSlot = async (slot: PhotoSlot | "voice" | "music") => {
    setUploadingSlot(slot);
    try {
      const res = await fetch(
        `/api/t/${encodeURIComponent(slug)}/admin/photos?slot=${encodeURIComponent(slot)}`,
        { method: "DELETE" }
      );
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify("err", typeof json.error === "string" ? json.error : ADMIN_COPY.messages.saveFailed);
        return;
      }
      setData(json.data as AdminPayload);
      notify("ok", ADMIN_COPY.messages.saved);
    } catch {
      notify("err", ADMIN_COPY.messages.saveFailed);
    } finally {
      setUploadingSlot(null);
    }
  };

  const handleLogout = async () => {
    await fetch(`/api/t/${encodeURIComponent(slug)}/admin/logout`, { method: "POST" });
    window.location.reload();
  };

  const handleSaveGate = async (e: React.FormEvent) => {
    e.preventDefault();
    const patch: Record<string, unknown> = { gateHint };
    if (newGatePassword) {
      if (newGatePassword.length < 4 || newGatePassword.length > 64) {
        setFieldErrors({ gatePassword: ADMIN_COPY.messages.gatePasswordRange });
        return;
      }
      if (newGatePassword !== confirmGatePassword) {
        setFieldErrors({ gatePassword: ADMIN_COPY.messages.passwordMismatch });
        return;
      }
      patch.gatePassword = newGatePassword;
    }
    const ok = await patchPage(patch);
    if (ok) {
      setNewGatePassword("");
      setConfirmGatePassword("");
    }
  };

  const handleSaveSecurity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (nextPassword.length < 10) {
      setFieldErrors({ nextPassword: ADMIN_COPY.messages.passwordShort });
      notify("err", ADMIN_COPY.messages.passwordShort);
      return;
    }
    if (nextPassword !== confirmNextPassword) {
      setFieldErrors({ confirmNextPassword: ADMIN_COPY.messages.passwordMismatch });
      notify("err", ADMIN_COPY.messages.passwordMismatch);
      return;
    }
    setBusy(true);
    setFieldErrors({});
    try {
      const res = await fetch(`/api/t/${encodeURIComponent(slug)}/admin/password`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ current: currentPassword, next: nextPassword }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify("err", typeof json.error === "string" ? json.error : ADMIN_COPY.messages.saveFailed);
        return;
      }
      setCurrentPassword("");
      setNextPassword("");
      setConfirmNextPassword("");
      notify("ok", ADMIN_COPY.messages.saved);
    } catch {
      notify("err", ADMIN_COPY.messages.saveFailed);
    } finally {
      setBusy(false);
    }
  };

  const usedMb = (data.mediaBytes / (1024 * 1024)).toFixed(1);
  const quotaMb = Math.round(data.mediaQuotaBytes / (1024 * 1024));

  return (
    <div dir="rtl" className="sg-velvet-bg min-h-screen text-[#F6EBD7] pb-16">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-[#D8B26A]/25 bg-[#2B070C]/92 backdrop-blur-md">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3 px-4 py-3.5">
          <div>
            <h1 className="text-[18px] font-extrabold text-[#F6EBD7] leading-tight">
              {data.tenant.displayName}
            </h1>
            <p dir="ltr" className="text-[12px] text-[#D8B26A] font-mono">
              /t/{slug}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <a
              href={`/t/${slug}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-gradient-to-l from-[#F1DCA6] to-[#D8B26A] px-4 text-[12.5px] font-extrabold text-[#2B070C]"
            >
              <span>{ADMIN_COPY.actions.openPage}</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#D8B26A]/35 px-3.5 text-[12.5px] font-bold text-[#F6EBD7] hover:bg-white/10"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>{ADMIN_COPY.actions.logout}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50">
          <div
            className={`flex items-center gap-2 rounded-full px-4 py-2.5 text-[13px] font-bold shadow-xl ${
              toast.kind === "ok" ? "bg-[#8C9E7E] text-[#170E10]" : "bg-[#C9425F] text-white"
            }`}
          >
            {toast.kind === "ok" ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
            <span>{toast.text}</span>
          </div>
        </div>
      )}

      <div className="mx-auto max-w-4xl px-4 pt-5">
        {/* Tabs */}
        <nav className="flex gap-2 overflow-x-auto pb-3" aria-label={ADMIN_COPY.dashboardTitle}>
          {TAB_ORDER.map((id) => {
            const label =
              id === "replies" && data.replyUnreadCount > 0
                ? `${ADMIN_COPY.tabs.replies} · ${toArabicIndic(data.replyUnreadCount)}`
                : ADMIN_COPY.tabs[id];
            return (
              <button
                key={id}
                type="button"
                onClick={() => switchTab(id)}
                className={`shrink-0 min-h-[42px] rounded-full px-4 text-[13px] font-bold transition ${
                  tab === id
                    ? "bg-[#F6EBD7] text-[#4A0F16] shadow-md"
                    : "border border-[#D8B26A]/30 bg-[#4A0F16]/60 text-[#F1DCA6]"
                }`}
              >
                {label}
              </button>
            );
          })}
        </nav>

        {/* Tab 1: الباب */}
        {tab === "gate" && (
          <form onSubmit={handleSaveGate} className={cardCls}>
            <h2 className={h2Cls}>{ADMIN_COPY.tabs.gate}</h2>
            <p className="text-[12px] text-[#705543] mb-4">
              {ADMIN_COPY.labels.softGateNotice}
            </p>
            <div className="grid gap-4 min-[900px]:grid-cols-2">
              <Field label={ADMIN_COPY.labels.gateHint} error={fieldErrors.gateHint}>
                <input
                  className={inputCls}
                  maxLength={80}
                  value={gateHint}
                  onChange={(e) => { setGateHint(e.target.value); setDirty(true); }}
                />
              </Field>
              <div />
              <Field label={ADMIN_COPY.labels.gatePassword} error={fieldErrors.gatePassword}>
                <input
                  type="password"
                  dir="ltr"
                  placeholder="••••••••"
                  className={inputCls}
                  value={newGatePassword}
                  onChange={(e) => { setNewGatePassword(e.target.value); setDirty(true); }}
                />
              </Field>
              <Field label={ADMIN_COPY.labels.confirmPassword}>
                <input
                  type="password"
                  dir="ltr"
                  placeholder="••••••••"
                  className={inputCls}
                  value={confirmGatePassword}
                  onChange={(e) => { setConfirmGatePassword(e.target.value); setDirty(true); }}
                />
              </Field>
            </div>

            <div className="mt-5 pt-4 border-t border-[#E6D5BA] flex flex-col sm:flex-row items-center gap-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={data.photos.gate.url}
                alt={PHOTO_LABELS.gate}
                className="h-28 w-24 rounded-xl object-cover border border-[#DECBA9]"
              />
              <div className="space-y-2 text-center sm:text-right">
                <p className="text-[13px] font-bold text-[#4A0F16]">{PHOTO_LABELS.gate}</p>
                {data.photos.gate.isPlaceholder && (
                  <p className="text-[11.5px] text-[#8A6A50]">{ADMIN_COPY.labels.placeholderNote}</p>
                )}
                <div className="flex flex-wrap justify-center sm:justify-start gap-2">
                  <label className={secondaryBtnCls}>
                    <Upload className="h-4 w-4" />
                    <span>{uploadingSlot === "gate" ? ADMIN_COPY.actions.saving : ADMIN_COPY.actions.changePhoto}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) {
                          openEditorForFile(f, PHOTO_LABELS.gate, "4:5", async (edited) => {
                            await handleUpload("gate", edited, true);
                          });
                        }
                        e.target.value = "";
                      }}
                    />
                  </label>
                  <button
                    type="button"
                    disabled={loadingEditor || uploadingSlot === "gate"}
                    onClick={() =>
                      void openEditorForUrl(
                        data.photos.gate.url,
                        "gate.jpg",
                        PHOTO_LABELS.gate,
                        "4:5",
                        async (edited) => {
                          await handleUpload("gate", edited, true);
                        }
                      )
                    }
                    className={secondaryBtnCls}
                  >
                    <Crop className="h-4 w-4" />
                    <span>تعديل / قص</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="mt-6">
              <button type="submit" disabled={busy} className={primaryBtnCls}>
                {busy ? ADMIN_COPY.actions.saving : ADMIN_COPY.actions.save}
              </button>
            </div>
          </form>
        )}

        {/* Tab 2: النصوص */}
        {tab === "texts" && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void patchPage({
                yearText,
                heroTitle,
                heroSubtitle,
                fromName,
                toName,
                letterTitle,
                letterBody,
                treeTitle,
                treeSubtitle,
                counterTitle,
                counterSubtitle,
                datesTitle,
                togetherSince: new Date(togetherSinceInput).toISOString(),
                counterTargetAt: counterTargetInput
                  ? new Date(counterTargetInput).toISOString()
                  : null,
                counterTargetLabel,
                closingTitle,
                closingBody,
              });
            }}
            className={cardCls}
          >
            <h2 className={h2Cls}>{ADMIN_COPY.tabs.texts}</h2>
            <div className="grid gap-4 min-[900px]:grid-cols-2">
              <Field label={ADMIN_COPY.labels.year} error={fieldErrors.yearText}>
                <input dir="ltr" maxLength={8} className={inputCls} value={yearText} onChange={(e) => { setYearText(e.target.value); setDirty(true); }} />
              </Field>
              <Field label={ADMIN_COPY.labels.heroTitle} error={fieldErrors.heroTitle}>
                <input dir="ltr" maxLength={40} className={inputCls} value={heroTitle} onChange={(e) => { setHeroTitle(e.target.value); setDirty(true); }} />
              </Field>
              <Field label={ADMIN_COPY.labels.heroSubtitle} error={fieldErrors.heroSubtitle}>
                <input maxLength={60} className={inputCls} value={heroSubtitle} onChange={(e) => { setHeroSubtitle(e.target.value); setDirty(true); }} />
              </Field>
              <Field label={ADMIN_COPY.labels.letterTitle} error={fieldErrors.letterTitle}>
                <input dir="ltr" maxLength={60} className={inputCls} value={letterTitle} onChange={(e) => { setLetterTitle(e.target.value); setDirty(true); }} />
              </Field>
              <Field label={ADMIN_COPY.labels.fromName} error={fieldErrors.fromName}>
                <input maxLength={40} className={inputCls} value={fromName} onChange={(e) => { setFromName(e.target.value); setDirty(true); }} />
              </Field>
              <Field label={ADMIN_COPY.labels.toName} error={fieldErrors.toName}>
                <input maxLength={40} className={inputCls} value={toName} onChange={(e) => { setToName(e.target.value); setDirty(true); }} />
              </Field>
              <Field label={ADMIN_COPY.labels.treeTitle} error={fieldErrors.treeTitle}>
                <input maxLength={40} className={inputCls} value={treeTitle} onChange={(e) => { setTreeTitle(e.target.value); setDirty(true); }} />
              </Field>
              <Field label={ADMIN_COPY.labels.treeSubtitle} error={fieldErrors.treeSubtitle}>
                <input maxLength={90} className={inputCls} value={treeSubtitle} onChange={(e) => { setTreeSubtitle(e.target.value); setDirty(true); }} />
              </Field>
              <Field label={ADMIN_COPY.labels.counterTitle} error={fieldErrors.counterTitle}>
                <input maxLength={30} className={inputCls} value={counterTitle} onChange={(e) => { setCounterTitle(e.target.value); setDirty(true); }} />
              </Field>
              <Field label={ADMIN_COPY.labels.counterSubtitle} error={fieldErrors.counterSubtitle}>
                <input maxLength={90} className={inputCls} value={counterSubtitle} onChange={(e) => { setCounterSubtitle(e.target.value); setDirty(true); }} />
              </Field>
              <Field label={ADMIN_COPY.labels.togetherSince} error={fieldErrors.togetherSince}>
                <input type="datetime-local" dir="ltr" className={inputCls} value={togetherSinceInput} onChange={(e) => { setTogetherSinceInput(e.target.value); setDirty(true); }} />
              </Field>
              <Field label={ADMIN_COPY.labels.datesTitle} error={fieldErrors.datesTitle}>
                <input maxLength={40} className={inputCls} value={datesTitle} onChange={(e) => { setDatesTitle(e.target.value); setDirty(true); }} />
              </Field>
              <Field label={ADMIN_COPY.labels.counterTarget} error={fieldErrors.counterTargetAt}>
                <div className="flex items-center gap-2">
                  <input
                    type="datetime-local"
                    dir="ltr"
                    className={inputCls}
                    value={counterTargetInput}
                    onChange={(e) => { setCounterTargetInput(e.target.value); setDirty(true); }}
                  />
                  {counterTargetInput && (
                    <button
                      type="button"
                      onClick={() => { setCounterTargetInput(""); setDirty(true); }}
                      className="min-h-[44px] shrink-0 rounded-xl border border-[#C9425F]/35 bg-white px-3 text-[12px] font-bold text-[#8E1C36]"
                    >
                      امسح التاريخ
                    </button>
                  )}
                </div>
              </Field>
              <Field label={ADMIN_COPY.labels.counterTargetLabel} error={fieldErrors.counterTargetLabel}>
                <input
                  maxLength={30}
                  className={inputCls}
                  value={counterTargetLabel}
                  onChange={(e) => { setCounterTargetLabel(e.target.value); setDirty(true); }}
                />
              </Field>
              <Field label={ADMIN_COPY.labels.closingTitle} error={fieldErrors.closingTitle}>
                <input
                  maxLength={60}
                  className={inputCls}
                  value={closingTitle}
                  onChange={(e) => { setClosingTitle(e.target.value); setDirty(true); }}
                />
              </Field>
              <Field label={ADMIN_COPY.labels.closingBody} error={fieldErrors.closingBody}>
                <textarea
                  rows={3}
                  maxLength={400}
                  className={`${inputCls} leading-relaxed`}
                  value={closingBody}
                  onChange={(e) => { setClosingBody(e.target.value); setDirty(true); }}
                />
              </Field>
            </div>
            <div className="mt-4">
              <Field label={ADMIN_COPY.labels.letterBody} error={fieldErrors.letterBody}>
                <textarea
                  rows={8}
                  maxLength={1200}
                  className={`${inputCls} leading-relaxed`}
                  value={letterBody}
                  onChange={(e) => { setLetterBody(e.target.value); setDirty(true); }}
                />
              </Field>
              <p className="mt-1 text-[11px] text-[#8A6A50]">{letterBody.length} / 1200</p>
            </div>
            <div className="mt-6">
              <button type="submit" disabled={busy} className={primaryBtnCls}>
                {busy ? ADMIN_COPY.actions.saving : ADMIN_COPY.actions.save}
              </button>
            </div>
          </form>
        )}

        {/* Tab 3: الصور */}
        {tab === "photos" && (
          <div className={cardCls}>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <h2 className={h2Cls}>{ADMIN_COPY.tabs.photos}</h2>
              <span className="text-[12px] font-bold text-[#8A6A50]">
                {usedMb} / {quotaMb} MB
              </span>
            </div>
            <p className="text-[12px] text-[#705543] mb-4">{ADMIN_COPY.labels.photoHint}</p>

            <div className="grid gap-4 min-[900px]:grid-cols-2">
              {PHOTO_SLOTS.map((slot) => {
                const info = data.photos[slot];
                const isPolaroid = slot === "polaroid_a" || slot === "polaroid_b";
                const isTreePhoto = slot === "tree_1" || slot === "tree_2";
                const hideDemo = isTreePhoto && info.isPlaceholder;
                const defaultAspect = PHOTO_DEFAULT_ASPECT[slot];
                return (
                  <div key={slot} className="rounded-xl border border-[#DECBA9] bg-[#FBF2E0] p-3.5 space-y-3">
                    <div className="flex items-start gap-3">
                      {hideDemo ? (
                        <div className="h-24 w-20 rounded-lg border-2 border-dashed border-[#D8B26A] bg-[#EFE0C4] shrink-0 grid place-items-center text-center px-1">
                          <span className="text-[11px] font-bold text-[#8A6A50]">
                            {ADMIN_COPY.labels.ornamentEmpty}
                          </span>
                        </div>
                      ) : (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={info.url}
                          alt={PHOTO_LABELS[slot]}
                          className="h-24 w-20 rounded-lg object-cover border border-[#DECBA9] shrink-0"
                        />
                      )}
                      <div className="flex-1 space-y-2">
                        <p className="text-[13.5px] font-extrabold text-[#4A0F16]">
                          {PHOTO_LABELS[slot]}
                        </p>
                        {info.isPlaceholder && (
                          <p className="text-[11px] text-[#8A6A50]">
                            {isTreePhoto
                              ? "اختياري — لو مفيش صورة مش هتظهر على الشجرة."
                              : ADMIN_COPY.labels.placeholderNote}
                          </p>
                        )}
                        <div className="flex flex-wrap gap-2">
                          <label className={secondaryBtnCls}>
                            <Upload className="h-3.5 w-3.5" />
                            <span>
                              {uploadingSlot === slot ? ADMIN_COPY.actions.saving : ADMIN_COPY.actions.changePhoto}
                            </span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                if (f) {
                                  openEditorForFile(
                                    f,
                                    PHOTO_LABELS[slot],
                                    defaultAspect,
                                    async (edited) => {
                                      await handleUpload(slot, edited, true);
                                    }
                                  );
                                }
                                e.target.value = "";
                              }}
                            />
                          </label>
                          {!hideDemo && (
                            <button
                              type="button"
                              disabled={loadingEditor || uploadingSlot === slot}
                              onClick={() =>
                                void openEditorForUrl(
                                  info.url,
                                  `${slot}.jpg`,
                                  PHOTO_LABELS[slot],
                                  defaultAspect,
                                  async (edited) => {
                                    await handleUpload(slot, edited, true);
                                  }
                                )
                              }
                              className={secondaryBtnCls}
                            >
                              <Crop className="h-3.5 w-3.5" />
                              <span>تعديل / قص</span>
                            </button>
                          )}
                          {!info.isPlaceholder && (
                            <button
                              type="button"
                              onClick={() => void handleRemoveSlot(slot)}
                              className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-[#C9425F]/35 px-3 text-[12px] font-bold text-[#8E1C36]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span>{ADMIN_COPY.actions.removePhoto}</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    {isPolaroid && (
                      <div className="flex items-center gap-2">
                        <input
                          className={inputCls}
                          maxLength={60}
                          placeholder="تعليق الصورة"
                          value={captions[slot]}
                          onChange={(e) => {
                            setCaptions((prev) => ({ ...prev, [slot]: e.target.value }));
                            setDirty(true);
                          }}
                        />
                        <button
                          type="button"
                          disabled={busy || info.isPlaceholder}
                          onClick={() => void patchPage({ photoCaptions: { [slot]: captions[slot] } })}
                          className="min-h-[42px] shrink-0 rounded-xl bg-[#4A0F16] px-3 text-[12px] font-bold text-[#F6EBD7] disabled:opacity-40"
                        >
                          {ADMIN_COPY.actions.save}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Tab 4: الشجرة */}
        {tab === "tree" && (
          <div className={cardCls}>
            <h2 className={h2Cls}>{ADMIN_COPY.tabs.tree}</h2>
            <p className="text-[12px] text-[#705543] mb-4">{ADMIN_COPY.labels.treeHint}</p>
            <div className="grid gap-4 min-[900px]:grid-cols-2">
              {data.treeOrnaments.map((ornament) => {
                const draft = ornamentDraft[ornament.position] ?? { caption: "", dateLabel: "" };
                return (
                  <div
                    key={ornament.position}
                    className="rounded-xl border border-[#DECBA9] bg-[#FBF2E0] p-3.5 space-y-3"
                  >
                    <div className="flex items-start gap-3">
                      <div className="h-20 w-20 shrink-0 overflow-hidden rounded-full border-2 border-[#D8B26A] bg-[#EFE0C4] grid place-items-center">
                        {ornament.imageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={ornament.imageUrl} alt="" className="h-full w-full object-cover" />
                        ) : (
                          <span className="text-[11px] text-[#8A6A50]">
                            {ADMIN_COPY.labels.ornamentEmpty}
                          </span>
                        )}
                      </div>
                      <div className="flex-1 space-y-2">
                        <p className="text-[13.5px] font-extrabold text-[#4A0F16]">
                          {ADMIN_COPY.labels.ornamentSlot} {toArabicIndic(ornament.position + 1)}
                        </p>
                        <div className="flex flex-wrap gap-2">
                          <label className={secondaryBtnCls}>
                            <Upload className="h-3.5 w-3.5" />
                            <span>
                              {ornamentBusy === ornament.position
                                ? ADMIN_COPY.actions.saving
                                : ADMIN_COPY.actions.changePhoto}
                            </span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  openEditorForFile(
                                    file,
                                    `${ADMIN_COPY.labels.ornamentSlot} ${toArabicIndic(ornament.position + 1)}`,
                                    "1:1",
                                    async (edited) => {
                                      await uploadOrnament(ornament.position, edited);
                                    }
                                  );
                                }
                                e.target.value = "";
                              }}
                            />
                          </label>
                          {ornament.imageUrl && (
                            <>
                              <button
                                type="button"
                                disabled={loadingEditor || ornamentBusy === ornament.position}
                                onClick={() =>
                                  void openEditorForUrl(
                                    ornament.imageUrl!,
                                    `ornament-${ornament.position + 1}.jpg`,
                                    `${ADMIN_COPY.labels.ornamentSlot} ${toArabicIndic(ornament.position + 1)}`,
                                    "1:1",
                                    async (edited) => {
                                      await uploadOrnament(ornament.position, edited);
                                    }
                                  )
                                }
                                className={secondaryBtnCls}
                              >
                                <Crop className="h-3.5 w-3.5" />
                                <span>تعديل / قص</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => void removeOrnament(ornament.position)}
                                className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-[#C9425F]/35 px-3 text-[12px] font-bold text-[#8E1C36]"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                <span>{ADMIN_COPY.actions.removePhoto}</span>
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                    <input
                      className={inputCls}
                      maxLength={40}
                      placeholder={ADMIN_COPY.labels.ornamentCaption}
                      value={draft.caption}
                      onChange={(e) =>
                        setOrnamentDraft((prev) => ({
                          ...prev,
                          [ornament.position]: { ...draft, caption: e.target.value },
                        }))
                      }
                    />
                    <div className="flex gap-2">
                      <input
                        className={inputCls}
                        maxLength={24}
                        placeholder={ADMIN_COPY.labels.ornamentDate}
                        value={draft.dateLabel}
                        onChange={(e) =>
                          setOrnamentDraft((prev) => ({
                            ...prev,
                            [ornament.position]: { ...draft, dateLabel: e.target.value },
                          }))
                        }
                      />
                      <button
                        type="button"
                        onClick={() => void saveOrnamentText(ornament.position)}
                        disabled={ornamentBusy === ornament.position}
                        className="min-h-[42px] shrink-0 rounded-xl bg-[#4A0F16] px-3 text-[12px] font-bold text-[#F6EBD7] disabled:opacity-40"
                      >
                        {ADMIN_COPY.actions.save}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Tab 5: الاستوري */}
        {tab === "story" && (
          <div className={cardCls}>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <h2 className={h2Cls}>{ADMIN_COPY.tabs.story}</h2>
              <span className="text-[12px] font-bold text-[#8A6A50]">
                {toArabicIndic(data.storySlides.length)} / {toArabicIndic(12)}
              </span>
            </div>
            <p className="text-[12px] text-[#705543] mb-4">{ADMIN_COPY.labels.storyHint}</p>

            {/* add a photo slide */}
            <div className="rounded-xl border border-[#DECBA9] bg-[#FBF2E0] p-3.5 space-y-3 mb-4">
              <p className="text-[13px] font-extrabold text-[#4A0F16]">
                {ADMIN_COPY.labels.storyAddPhoto}
              </p>
              <input
                className={inputCls}
                maxLength={140}
                placeholder={ADMIN_COPY.labels.storyCaption}
                value={storyCaption}
                onChange={(e) => setStoryCaption(e.target.value)}
              />
              <label className={secondaryBtnCls}>
                <Upload className="h-3.5 w-3.5" />
                <span>{storyBusy ? ADMIN_COPY.actions.saving : ADMIN_COPY.actions.changePhoto}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      openEditorForFile(
                        file,
                        ADMIN_COPY.labels.storyAddPhoto,
                        "9:16",
                        async (edited) => {
                          await addStorySlide("photo", edited);
                        }
                      );
                    }
                    e.target.value = "";
                  }}
                />
              </label>
            </div>

            {/* add a text slide */}
            <div className="rounded-xl border border-[#DECBA9] bg-[#FBF2E0] p-3.5 space-y-3 mb-4">
              <p className="text-[13px] font-extrabold text-[#4A0F16]">
                {ADMIN_COPY.labels.storyAddText}
              </p>
              <textarea
                className={inputCls}
                rows={3}
                maxLength={140}
                value={storyText}
                onChange={(e) => setStoryText(e.target.value)}
              />
              <div className="flex flex-wrap gap-2">
                {STORY_BG_COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setStoryBg(color)}
                    aria-pressed={storyBg === color}
                    className={`min-h-[36px] rounded-full px-3 text-[12px] font-bold border ${
                      storyBg === color
                        ? "border-[#4A0F16] bg-[#4A0F16] text-[#F6EBD7]"
                        : "border-[#DECBA9] bg-white text-[#4A0F16]"
                    }`}
                  >
                    {ADMIN_COPY.labels.storyColors[color]}
                  </button>
                ))}
              </div>
              <button
                type="button"
                disabled={storyBusy || !storyText.trim()}
                onClick={() => void addStorySlide("text")}
                className={primaryBtnCls}
              >
                {ADMIN_COPY.actions.add}
              </button>
            </div>

            {/* the slides, in order */}
            {data.storySlides.length === 0 ? (
              <p className="text-[13px] text-[#705543]">{ADMIN_COPY.labels.storyEmpty}</p>
            ) : (
              <div className="space-y-3">
                {data.storySlides.map((slide, index) => (
                  <div
                    key={slide.id}
                    className="flex items-start gap-3 rounded-xl border border-[#DECBA9] bg-[#FBF2E0] p-3"
                  >
                    <span className="mt-1 w-6 shrink-0 text-center text-[12px] font-bold text-[#8A6A50]">
                      {toArabicIndic(index + 1)}
                    </span>
                    <div className="h-16 w-14 shrink-0 overflow-hidden rounded-lg border border-[#DECBA9] bg-[#EFE0C4] grid place-items-center">
                      {slide.kind === "photo" && slide.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={slide.imageUrl} alt="" className="h-full w-full object-cover" />
                      ) : (
                        <span className="text-[10px] text-[#8A6A50]">
                          {ADMIN_COPY.labels.storyTextChip}
                        </span>
                      )}
                    </div>
                    <div className="flex-1 space-y-2">
                      <input
                        className={inputCls}
                        maxLength={140}
                        value={slideDraft[slide.id] ?? slide.caption}
                        onChange={(e) =>
                          setSlideDraft((prev) => ({ ...prev, [slide.id]: e.target.value }))
                        }
                      />
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={storyBusy}
                          onClick={() => void saveSlideCaption(slide.id)}
                          className={secondaryBtnCls}
                        >
                          {ADMIN_COPY.actions.save}
                        </button>
                        {slide.kind === "photo" && slide.imageUrl && (
                          <button
                            type="button"
                            disabled={loadingEditor || storyBusy}
                            onClick={() =>
                              void openEditorForUrl(
                                slide.imageUrl!,
                                `story-${index + 1}.jpg`,
                                `سلايد ${toArabicIndic(index + 1)}`,
                                "9:16",
                                async (edited) => {
                                  await replaceStorySlidePhoto(slide.id, edited);
                                }
                              )
                            }
                            className={secondaryBtnCls}
                          >
                            <Crop className="h-3.5 w-3.5" />
                            <span>تعديل / قص</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => void moveSlide(index, -1)}
                          disabled={storyBusy || index === 0}
                          className={secondaryBtnCls}
                          aria-label={ADMIN_COPY.actions.moveUp}
                        >
                          ↑
                        </button>
                        <button
                          type="button"
                          onClick={() => void moveSlide(index, 1)}
                          disabled={storyBusy || index === data.storySlides.length - 1}
                          className={secondaryBtnCls}
                          aria-label={ADMIN_COPY.actions.moveDown}
                        >
                          ↓
                        </button>
                        <button
                          type="button"
                          disabled={storyBusy}
                          onClick={() => void removeSlide(slide.id)}
                          className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-[#C9425F]/35 px-3 text-[12px] font-bold text-[#8E1C36]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>{ADMIN_COPY.actions.remove}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab 6: الردود */}
        {tab === "replies" && (
          <div className={cardCls}>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h2 className={h2Cls}>{ADMIN_COPY.tabs.replies}</h2>
              {data.replyUnreadCount > 0 && (
                <button
                  type="button"
                  disabled={repliesBusy}
                  onClick={() => void markAllRead()}
                  className={secondaryBtnCls}
                >
                  {ADMIN_COPY.labels.repliesMarkAll}
                </button>
              )}
            </div>
            <p className="text-[12px] text-[#705543] mb-4">{ADMIN_COPY.labels.repliesHint}</p>

            {repliesBusy && replies === null ? (
              <p className="text-[13px] text-[#8A6A50]">…</p>
            ) : !replies || replies.length === 0 ? (
              <p className="text-[13px] text-[#705543]">{ADMIN_COPY.labels.repliesEmpty}</p>
            ) : (
              <div className="space-y-3">
                {replies.map((reply) => {
                  const isUnread = !reply.readAt;
                  return (
                    <div
                      key={reply.id}
                      className={`rounded-xl border bg-[#FBF2E0] p-4 space-y-2 ${
                        isUnread ? "border-[#C9425F]" : "border-[#DECBA9]"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          {isUnread && (
                            <span className="rounded-full bg-[#C9425F] px-2 py-0.5 text-[10.5px] font-extrabold text-white">
                              جديد
                            </span>
                          )}
                          <span className="text-[11.5px] text-[#8A6A50]">
                            {formatReplyTime(reply.createdAt)}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => void removeReply(reply.id)}
                          className="inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-[#C9425F]/35 px-2.5 text-[11.5px] font-bold text-[#8E1C36]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>{ADMIN_COPY.actions.remove}</span>
                        </button>
                      </div>
                      {reply.body && (
                        <p className="text-[14px] leading-relaxed text-[#170E10] whitespace-pre-wrap">
                          {reply.body}
                        </p>
                      )}
                      {reply.kind === "voice" && reply.audioUrl && (
                        <audio controls src={reply.audioUrl} className="w-full h-10" />
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Tab 7: المشاهد */}
        {tab === "scenes" && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void patchPage({ messages, reasons, lyrics });
            }}
            className={cardCls}
          >
            <h2 className={h2Cls}>{ADMIN_COPY.tabs.scenes}</h2>
            <p className="text-[12px] text-[#705543] mb-4">{ADMIN_COPY.labels.scenesHint}</p>
            <ListEditor
              title={ADMIN_COPY.labels.sceneMessages}
              hint={ADMIN_COPY.labels.sceneMessagesHint}
              values={messages}
              max={3}
              maxLength={140}
              placeholder="…"
              onChange={(next) => {
                setMessages(next);
                setDirty(true);
              }}
            />
            <ListEditor
              title={ADMIN_COPY.labels.sceneReasons}
              hint={ADMIN_COPY.labels.sceneReasonsHint}
              values={reasons}
              max={7}
              maxLength={90}
              placeholder="…"
              onChange={(next) => {
                setReasons(next);
                setDirty(true);
              }}
            />
            <ListEditor
              title={ADMIN_COPY.labels.sceneLyrics}
              hint={ADMIN_COPY.labels.sceneLyricsHint}
              values={lyrics}
              max={4}
              maxLength={90}
              placeholder="…"
              onChange={(next) => {
                setLyrics(next);
                setDirty(true);
              }}
            />
            <button type="submit" disabled={busy} className={primaryBtnCls}>
              {busy ? ADMIN_COPY.actions.saving : ADMIN_COPY.actions.save}
            </button>
          </form>
        )}

        {/* Tab 8: التواريخ */}
        {tab === "dates" && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void patchPage({ dates });
            }}
            className={cardCls}
          >
            <h2 className={h2Cls}>{ADMIN_COPY.tabs.dates}</h2>
            <div className="space-y-3">
              {dates.map((item, idx) => (
                <div key={idx} className="grid gap-3 min-[900px]:grid-cols-2 rounded-xl border border-[#DECBA9] bg-[#FBF2E0] p-3">
                  <Field label={`عنوان ${idx + 1}`}>
                    <input
                      maxLength={60}
                      className={inputCls}
                      value={item.title}
                      onChange={(e) => {
                        const copy = [...dates];
                        copy[idx] = { ...copy[idx], title: e.target.value };
                        setDates(copy);
                        setDirty(true);
                      }}
                    />
                  </Field>
                  <Field label={`تاريخ ${idx + 1}`}>
                    <input
                      maxLength={30}
                      className={inputCls}
                      value={item.date}
                      onChange={(e) => {
                        const copy = [...dates];
                        copy[idx] = { ...copy[idx], date: e.target.value };
                        setDates(copy);
                        setDirty(true);
                      }}
                    />
                  </Field>
                </div>
              ))}
            </div>
            <div className="mt-6">
              <button type="submit" disabled={busy} className={primaryBtnCls}>
                {busy ? ADMIN_COPY.actions.saving : ADMIN_COPY.actions.save}
              </button>
            </div>
          </form>
        )}

        {/* Tab 5: التاجات */}
        {tab === "tags" && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void patchPage({ tags });
            }}
            className={cardCls}
          >
            <h2 className={h2Cls}>{ADMIN_COPY.tabs.tags}</h2>
            <div className="space-y-3">
              {tags.map((tag, idx) => (
                <Field key={idx} label={`تاج ${idx + 1}`}>
                  <input
                    maxLength={40}
                    dir="auto"
                    className={inputCls}
                    value={tag}
                    onChange={(e) => {
                      const copy = [...tags];
                      copy[idx] = e.target.value;
                      setTags(copy);
                      setDirty(true);
                    }}
                  />
                </Field>
              ))}
            </div>
            <div className="mt-6">
              <button type="submit" disabled={busy} className={primaryBtnCls}>
                {busy ? ADMIN_COPY.actions.saving : ADMIN_COPY.actions.save}
              </button>
            </div>
          </form>
        )}

        {/* Tab 6: الصوت */}
        {tab === "audio" && (
          <div className={cardCls}>
            <h2 className={h2Cls}>{ADMIN_COPY.tabs.audio}</h2>
            <div className="grid gap-4 min-[900px]:grid-cols-2">
              {(["voice", "music"] as const).map((slot) => {
                const url = slot === "voice" ? data.page.voiceUrl : data.page.musicUrl;
                const label = slot === "voice" ? ADMIN_COPY.labels.voiceNote : ADMIN_COPY.labels.music;
                return (
                  <div key={slot} className="rounded-xl border border-[#DECBA9] bg-[#FBF2E0] p-4 space-y-3">
                    <h3 className="text-[14px] font-extrabold text-[#4A0F16]">{label}</h3>
                    {url ? (
                      <audio controls src={url} className="w-full h-10" />
                    ) : (
                      <p className="text-[12px] text-[#8A6A50]">مفيش ملف مرفوع لسه</p>
                    )}
                    <div className="flex flex-wrap gap-2">
                      <label className={secondaryBtnCls}>
                        <Upload className="h-3.5 w-3.5" />
                        <span>{uploadingSlot === slot ? ADMIN_COPY.actions.saving : "ارفع ملف"}</span>
                        <input
                          type="file"
                          accept="audio/*"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) void handleUpload(slot, f);
                            e.target.value = "";
                          }}
                        />
                      </label>
                      {url && (
                        <button
                          type="button"
                          onClick={() => void handleRemoveSlot(slot)}
                          className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-[#C9425F]/35 px-3 text-[12px] font-bold text-[#8E1C36]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>{ADMIN_COPY.actions.remove}</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Tab 7: المعاينة */}
        {tab === "preview" && (
          <div className={cardCls}>
            <h2 className={h2Cls}>{ADMIN_COPY.tabs.preview}</h2>
            <p className="text-[13px] font-bold text-[#4A0F16] mb-3">
              الحالة:{" "}
              <span className={data.tenant.status === "live" ? "text-[#587C50]" : "text-[#C9425F]"}>
                {data.tenant.status === "live"
                  ? ADMIN_COPY.labels.statusLive
                  : data.tenant.status === "paused"
                    ? ADMIN_COPY.labels.statusPaused
                    : ADMIN_COPY.labels.statusDraft}
              </span>
            </p>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                readOnly
                dir="ltr"
                value={publicUrl}
                className={`${inputCls} font-mono text-[13px]`}
              />
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(publicUrl);
                    notify("ok", ADMIN_COPY.messages.copied);
                  } catch {
                    notify("err", ADMIN_COPY.messages.saveFailed);
                  }
                }}
                className={primaryBtnCls}
              >
                <Copy className="h-4 w-4" />
                <span>{ADMIN_COPY.actions.copyLink}</span>
              </button>
            </div>
          </div>
        )}

        {/* Tab 8: الأمان */}
        {tab === "security" && (
          <form onSubmit={handleSaveSecurity} className={cardCls}>
            <h2 className={h2Cls}>{ADMIN_COPY.tabs.security}</h2>
            <p className="rounded-xl bg-[#D8B26A]/20 border border-[#D8B26A]/45 px-3.5 py-2.5 text-[12.5px] font-medium text-[#4A0F16] mb-5">
              {ADMIN_COPY.labels.softGateNotice}
            </p>
            <div className="grid gap-4 max-w-md">
              <Field label={ADMIN_COPY.labels.currentPassword}>
                <input
                  type="password"
                  required
                  autoComplete="current-password"
                  dir="ltr"
                  className={inputCls}
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                />
              </Field>
              <Field label={ADMIN_COPY.labels.newPassword} error={fieldErrors.nextPassword}>
                <input
                  type="password"
                  required
                  autoComplete="new-password"
                  dir="ltr"
                  className={inputCls}
                  value={nextPassword}
                  onChange={(e) => setNextPassword(e.target.value)}
                />
                <p className="mt-1 text-[11px] text-[#8A6A50]">على الأقل ١٠ حروف أو أرقام</p>
              </Field>
              <Field label={ADMIN_COPY.labels.confirmPassword} error={fieldErrors.confirmNextPassword}>
                <input
                  type="password"
                  required
                  autoComplete="new-password"
                  dir="ltr"
                  className={inputCls}
                  value={confirmNextPassword}
                  onChange={(e) => setConfirmNextPassword(e.target.value)}
                />
              </Field>
            </div>
            <div className="mt-6">
              <button type="submit" disabled={busy} className={primaryBtnCls}>
                {busy ? ADMIN_COPY.actions.saving : ADMIN_COPY.actions.change}
              </button>
            </div>
          </form>
        )}
      </div>

      {editor && (
        <ImageEditorModal
          file={editor.file}
          title={editor.title}
          defaultAspect={editor.defaultAspect}
          onCancel={() => setEditor(null)}
          onSave={async (editedFile) => {
            const saveFn = editor.onSave;
            setEditor(null);
            await saveFn(editedFile);
          }}
        />
      )}
    </div>
  );
}

const cardCls =
  "rounded-2xl border border-[#D8B26A]/45 bg-[#F6EBD7] p-5 sm:p-6 text-[#170E10] shadow-[0_18px_34px_rgba(0,0,0,0.45)]";
const h2Cls = "text-[18px] font-extrabold text-[#4A0F16] mb-3";
const inputCls =
  "w-full min-h-[44px] rounded-xl border border-[#DECBA9] bg-white px-3.5 py-2 text-[14px] text-[#170E10] focus:border-[#4A0F16] focus:outline-none focus:ring-2 focus:ring-[#D8B26A]/45";
const primaryBtnCls =
  "inline-flex min-h-[44px] items-center justify-center gap-2 rounded-3xl bg-gradient-to-l from-[#F1DCA6] via-[#D8B26A] to-[#B9903F] px-6 text-[13.5px] font-extrabold text-[#2B070C] shadow-md transition active:scale-[0.98] disabled:opacity-50";
const secondaryBtnCls =
  "inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#B9903F]/50 bg-white px-3.5 text-[12px] font-bold text-[#4A0F16] hover:bg-[#EFE0C4] transition";

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="block text-[12.5px] font-bold text-[#4A0F16] mb-1.5">{label}</label>
      {children}
      {error && <p className="mt-1 text-[11.5px] font-bold text-[#C9425F]">{error}</p>}
    </div>
  );
}

function ListEditor({
  title,
  hint,
  values,
  max,
  maxLength,
  placeholder,
  onChange,
}: {
  title: string;
  hint: string;
  values: string[];
  max: number;
  maxLength: number;
  placeholder: string;
  onChange: (next: string[]) => void;
}) {
  const rows = [...values];
  while (rows.length < max) rows.push("");
  return (
    <div className="rounded-xl border border-[#DECBA9] bg-[#FBF2E0] p-3.5 space-y-2 mb-4">
      <p className="text-[13px] font-extrabold text-[#4A0F16]">{title}</p>
      <p className="text-[11.5px] text-[#8A6A50]">{hint}</p>
      {rows.slice(0, max).map((value, index) => (
        <input
          key={index}
          className={inputCls}
          maxLength={maxLength}
          placeholder={placeholder}
          value={value}
          onChange={(e) => {
            const next = [...rows];
            next[index] = e.target.value;
            onChange(next.filter((row, i) => i <= index || row.trim() !== ""));
          }}
        />
      ))}
    </div>
  );
}
