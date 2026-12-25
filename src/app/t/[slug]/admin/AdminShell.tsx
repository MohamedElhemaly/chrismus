"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  AlertCircle,
  Copy,
  ExternalLink,
  LogOut,
  Upload,
  Trash2,
} from "lucide-react";
import { ADMIN_COPY } from "@/lib/copy";
import { uploadTenantMedia } from "@/lib/client-upload";
import { toLocalDatetimeInputValue } from "@/lib/format";
import {
  PHOTO_SLOTS,
  type AdminPayload,
  type DateCard,
  type PhotoSlot,
} from "@/lib/types";

type TabId =
  | "gate"
  | "texts"
  | "photos"
  | "dates"
  | "tags"
  | "audio"
  | "preview"
  | "security";

const TABS: { id: TabId; label: string }[] = [
  { id: "gate", label: ADMIN_COPY.tabs.gate },
  { id: "texts", label: ADMIN_COPY.tabs.texts },
  { id: "photos", label: ADMIN_COPY.tabs.photos },
  { id: "dates", label: ADMIN_COPY.tabs.dates },
  { id: "tags", label: ADMIN_COPY.tabs.tags },
  { id: "audio", label: ADMIN_COPY.tabs.audio },
  { id: "preview", label: ADMIN_COPY.tabs.preview },
  { id: "security", label: ADMIN_COPY.tabs.security },
];

const PHOTO_LABELS: Record<PhotoSlot, string> = {
  gate: "صورة القلب",
  polaroid_a: "بولارويد ١",
  polaroid_b: "بولارويد ٢ (تحت الخدش)",
  tree_1: "صورة الشجرة ١",
  tree_2: "صورة الشجرة ٢",
};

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

  const notify = (kind: "ok" | "err", text: string) => {
    setToast({ kind, text });
    window.setTimeout(() => setToast((cur) => (cur?.text === text ? null : cur)), 3200);
  };

  const switchTab = (next: TabId) => {
    if (dirty && next !== tab) {
      notify("err", ADMIN_COPY.messages.unsavedWarn);
      setDirty(false);
    }
    setFieldErrors({});
    setTab(next);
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

  const handleUpload = async (slot: PhotoSlot | "voice" | "music", file: File) => {
    setUploadingSlot(slot);
    try {
      const caption = slot === "polaroid_a" || slot === "polaroid_b" ? captions[slot] : "";
      const { data: nextData } = await uploadTenantMedia(slug, slot, file, caption);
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
      return;
    }
    if (nextPassword !== confirmNextPassword) {
      setFieldErrors({ confirmNextPassword: ADMIN_COPY.messages.passwordMismatch });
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
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => switchTab(t.id)}
              className={`shrink-0 min-h-[42px] rounded-full px-4 text-[13px] font-bold transition ${
                tab === t.id
                  ? "bg-[#F6EBD7] text-[#4A0F16] shadow-md"
                  : "border border-[#D8B26A]/30 bg-[#4A0F16]/60 text-[#F1DCA6]"
              }`}
            >
              {t.label}
            </button>
          ))}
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
                <label className={secondaryBtnCls}>
                  <Upload className="h-4 w-4" />
                  <span>{uploadingSlot === "gate" ? ADMIN_COPY.actions.saving : ADMIN_COPY.actions.changePhoto}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleUpload("gate", f);
                      e.target.value = "";
                    }}
                  />
                </label>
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
                return (
                  <div key={slot} className="rounded-xl border border-[#DECBA9] bg-[#FBF2E0] p-3.5 space-y-3">
                    <div className="flex items-start gap-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={info.url}
                        alt={PHOTO_LABELS[slot]}
                        className="h-24 w-20 rounded-lg object-cover border border-[#DECBA9] shrink-0"
                      />
                      <div className="flex-1 space-y-2">
                        <p className="text-[13.5px] font-extrabold text-[#4A0F16]">
                          {PHOTO_LABELS[slot]}
                        </p>
                        {info.isPlaceholder && (
                          <p className="text-[11px] text-[#8A6A50]">
                            {ADMIN_COPY.labels.placeholderNote}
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
                                if (f) void handleUpload(slot, f);
                                e.target.value = "";
                              }}
                            />
                          </label>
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

        {/* Tab 4: التواريخ */}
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
                  dir="ltr"
                  className={inputCls}
                  value={nextPassword}
                  onChange={(e) => setNextPassword(e.target.value)}
                />
              </Field>
              <Field label={ADMIN_COPY.labels.confirmPassword} error={fieldErrors.confirmNextPassword}>
                <input
                  type="password"
                  required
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
