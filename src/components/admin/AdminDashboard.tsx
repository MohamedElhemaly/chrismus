"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Settings,
  Heart,
  Trees,
  Image as ImageIcon,
  CalendarHeart,
  Tag,
  Film,
  Upload,
  Trash2,
  ArrowUp,
  ArrowDown,
  Save,
  Plus,
  LogOut,
  ExternalLink,
  Music,
  CheckCircle2,
  AlertCircle,
  Lock,
} from "lucide-react";
import { AdminLogin } from "./AdminLogin";
import { uploadMediaFile } from "@/lib/client-upload";
import { toLocalDatetimeInputValue } from "@/lib/format";
import type {
  AdminDashboardData,
  GiftTagItem,
  MilestoneItem,
  OrnamentItem,
  PolaroidItem,
  StorySlideItem,
  TagBadge,
} from "@/lib/types";

type TabId =
  | "general"
  | "letter"
  | "ornaments"
  | "polaroids"
  | "dates"
  | "tags"
  | "story";

const TABS: { id: TabId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "general", label: "General & Security", icon: Settings },
  { id: "letter", label: "Love Letter", icon: Heart },
  { id: "ornaments", label: "Tree Ornaments", icon: Trees },
  { id: "polaroids", label: "Polaroid Gallery", icon: ImageIcon },
  { id: "dates", label: "Counter & Dates", icon: CalendarHeart },
  { id: "tags", label: "Gift Tags", icon: Tag },
  { id: "story", label: "Story Recap", icon: Film },
];

interface AdminDashboardProps {
  initialAuthed: boolean;
  initialData: AdminDashboardData | null;
}

export function AdminDashboard({ initialAuthed, initialData }: AdminDashboardProps) {
  const [authed, setAuthed] = useState(initialAuthed);
  const [data, setData] = useState<AdminDashboardData | null>(initialData);
  const [activeTab, setActiveTab] = useState<TabId>("general");

  const [toast, setToast] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  // Settings form state
  const [settingsDraft, setSettingsDraft] = useState(initialData?.settings ?? null);
  const [newPublicPassword, setNewPublicPassword] = useState("");
  const [localDateInput, setLocalDateInput] = useState(
    initialData?.settings.counterStartDate
      ? toLocalDatetimeInputValue(initialData.settings.counterStartDate)
      : "2025-05-29T18:00"
  );

  // Quick-add states
  const [newOrnCaption, setNewOrnCaption] = useState("");
  const [newOrnDate, setNewOrnDate] = useState("");
  const [newMilestoneTitle, setNewMilestoneTitle] = useState("");
  const [newMilestoneDate, setNewMilestoneDate] = useState("");
  const [newTagNote, setNewTagNote] = useState("");
  const [newTagBadge, setNewTagBadge] = useState<TagBadge>("star");
  const [newStoryCaption, setNewStoryCaption] = useState("");
  const [newStoryDate, setNewStoryDate] = useState("");

  const notify = (kind: "ok" | "err", text: string) => {
    setToast({ kind, text });
    window.setTimeout(() => setToast((cur) => (cur?.text === text ? null : cur)), 3400);
  };

  const fetchAdminData = async () => {
    const res = await fetch("/api/admin/data", { cache: "no-store" });
    if (res.status === 401) {
      setAuthed(false);
      return;
    }
    if (!res.ok) {
      notify("err", "Failed to load data");
      return;
    }
    const json = (await res.json()) as AdminDashboardData;
    setData(json);
    setSettingsDraft(json.settings);
    setLocalDateInput(toLocalDatetimeInputValue(json.settings.counterStartDate));
    setAuthed(true);
  };

  if (!authed || !data || !settingsDraft) {
    return (
      <AdminLogin
        onSuccess={() => {
          void fetchAdminData();
        }}
      />
    );
  }

  const handleLogout = async () => {
    await fetch("/api/admin/logout", { method: "POST" });
    setAuthed(false);
    setData(null);
  };

  const handleLockPublicPreview = async () => {
    await fetch("/api/unlock", { method: "DELETE" });
    notify("ok", "Public gift gate re-locked for your browser preview");
  };

  const saveSettings = async (patch: Record<string, unknown>, successMsg = "Settings saved") => {
    setBusy(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const json = await res.json();
      if (!res.ok) {
        notify("err", json.error || "Could not save settings");
        return;
      }
      setSettingsDraft(json.settings);
      setData((prev) => (prev ? { ...prev, settings: json.settings } : prev));
      setNewPublicPassword("");
      notify("ok", successMsg);
    } catch {
      notify("err", "Network error while saving");
    } finally {
      setBusy(false);
    }
  };

  const handleHeroPhotoUpload = async (file: File) => {
    setBusy(true);
    try {
      const { url } = await uploadMediaFile(file);
      await saveSettings({ heroPhotoUrl: url }, "Heart ornament photo updated!");
    } catch (e) {
      notify("err", e instanceof Error ? e.message : "Upload failed");
      setBusy(false);
    }
  };

  const handleAudioUpload = async (file: File) => {
    setBusy(true);
    try {
      const { url } = await uploadMediaFile(file);
      const cleanTitle = file.name.replace(/\.[^.]+$/, "");
      await saveSettings({ audioUrl: url, audioTitle: cleanTitle }, "Background music uploaded!");
    } catch (e) {
      notify("err", e instanceof Error ? e.message : "Audio upload failed");
      setBusy(false);
    }
  };

  // Generic item helpers
  const createItem = async <T,>(
    collection: "ornaments" | "polaroids" | "milestones" | "giftTags" | "storySlides",
    payload: Record<string, unknown>,
    onDone?: (item: T) => void
  ) => {
    const res = await fetch(`/api/admin/items/${collection}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok) {
      throw new Error(json.error || "Create failed");
    }
    setData((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        [collection]: [...prev[collection], json.item],
      };
    });
    onDone?.(json.item as T);
  };

  const updateItem = async (
    collection: "ornaments" | "polaroids" | "milestones" | "giftTags" | "storySlides",
    id: string,
    patch: Record<string, unknown>
  ) => {
    const res = await fetch(`/api/admin/items/${collection}/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    const json = await res.json();
    if (!res.ok) {
      notify("err", json.error || "Update failed");
      return;
    }
    setData((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        [collection]: prev[collection].map((it) => (it.id === id ? json.item : it)),
      };
    });
    notify("ok", "Saved changes");
  };

  const deleteItem = async (
    collection: "ornaments" | "polaroids" | "milestones" | "giftTags" | "storySlides",
    id: string
  ) => {
    const res = await fetch(`/api/admin/items/${collection}/${id}`, { method: "DELETE" });
    if (!res.ok) {
      notify("err", "Delete failed");
      return;
    }
    setData((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        [collection]: prev[collection].filter((it) => it.id !== id),
      };
    });
    notify("ok", "Item deleted");
  };

  const moveItem = async (
    collection: "ornaments" | "polaroids" | "milestones" | "giftTags" | "storySlides",
    index: number,
    direction: -1 | 1
  ) => {
    const list = [...data[collection]];
    const target = index + direction;
    if (target < 0 || target >= list.length) return;
    const [moved] = list.splice(index, 1);
    list.splice(target, 0, moved);

    // Optimistic reorder
    setData((prev) => (prev ? { ...prev, [collection]: list } : prev));
    const res = await fetch(`/api/admin/items/${collection}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids: list.map((it) => it.id) }),
    });
    if (!res.ok) {
      notify("err", "Could not save order");
      await fetchAdminData();
    }
  };

  const handleAddOrnamentFiles = async (files: FileList | null) => {
    if (!files || !files.length) return;
    setBusy(true);
    try {
      for (const file of Array.from(files)) {
        const { url } = await uploadMediaFile(file);
        await createItem<OrnamentItem>("ornaments", {
          imageUrl: url,
          caption: newOrnCaption,
          dateLabel: newOrnDate,
        });
      }
      setNewOrnCaption("");
      setNewOrnDate("");
      notify("ok", `Added ${files.length} ornament${files.length > 1 ? "s" : ""}!`);
    } catch (e) {
      notify("err", e instanceof Error ? e.message : "Upload failed");
    } finally {
      setBusy(false);
    }
  };

  const handleAddPolaroidFiles = async (files: FileList | null) => {
    if (!files || !files.length) return;
    setBusy(true);
    try {
      for (const file of Array.from(files)) {
        const { url } = await uploadMediaFile(file);
        await createItem<PolaroidItem>("polaroids", {
          imageUrl: url,
          caption: "",
          dateLabel: "",
        });
      }
      notify("ok", `Uploaded ${files.length} Polaroid photo${files.length > 1 ? "s" : ""}!`);
    } catch (e) {
      notify("err", e instanceof Error ? e.message : "Upload failed");
    } finally {
      setBusy(false);
    }
  };

  const handleAddStoryFiles = async (files: FileList | null) => {
    if (!files || !files.length) return;
    setBusy(true);
    try {
      for (const file of Array.from(files)) {
        const { url } = await uploadMediaFile(file);
        await createItem<StorySlideItem>("storySlides", {
          imageUrl: url,
          caption: newStoryCaption,
          dateLabel: newStoryDate,
        });
      }
      setNewStoryCaption("");
      setNewStoryDate("");
      notify("ok", `Added ${files.length} story slide${files.length > 1 ? "s" : ""}!`);
    } catch (e) {
      notify("err", e instanceof Error ? e.message : "Upload failed");
    } finally {
      setBusy(false);
    }
  };

  const storageBadge =
    data.storageProvider === "vercel-blob"
      ? "Vercel Blob"
      : data.storageProvider === "cloudinary"
        ? "Cloudinary"
        : "DB Storage (/api/media)";

  return (
    <div className="min-h-screen bg-[#f6efe4] text-[#3a1616]">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-[#e4d2b7] bg-[#4a080a] text-[#fff6ea] shadow-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#f5d59c]/15 text-[#f5d59c]">
              <Heart className="h-5 w-5" />
            </div>
            <div>
              <h1
                className="text-[18px] font-bold leading-tight text-[#fff4e3]"
                style={{ fontFamily: "var(--font-serif)" }}
              >
                Gift Studio Admin
              </h1>
              <p className="text-[11px] text-[#f2d3b8]/80">
                Storage: <span className="font-semibold text-[#f5d59c]">{storageBadge}</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleLockPublicPreview}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[12px] font-medium text-[#fff6ea] hover:bg-white/20 transition"
              title="Re-lock the public password gate in this browser"
            >
              <Lock className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Test Lock Screen</span>
            </button>
            <Link
              href="/"
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#f5d59c] px-3.5 py-1.5 text-[12px] font-bold text-[#4a080a] hover:bg-[#fae2b4] transition"
            >
              <span>View Gift</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[12px] font-medium text-[#fff6ea] hover:bg-white/20 transition"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50">
          <div
            className={`flex items-center gap-2 rounded-full px-4 py-2.5 text-[13px] font-semibold shadow-xl ${
              toast.kind === "ok"
                ? "bg-[#195331] text-white"
                : "bg-[#9e161b] text-white"
            }`}
          >
            {toast.kind === "ok" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" />
            )}
            <span>{toast.text}</span>
          </div>
        </div>
      )}

      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        {/* Responsive Tab Navigation */}
        <nav className="mb-6 flex gap-2 overflow-x-auto pb-2 soft-scroll">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-[13px] font-semibold transition ${
                  active
                    ? "bg-[#6d0f13] text-[#fff6ea] shadow-md"
                    : "border border-[#dfd0b8] bg-white/80 text-[#5d2c28] hover:bg-white"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {/* TAB 1: GENERAL & SECURITY */}
        {activeTab === "general" && (
          <div className="grid gap-6 lg:grid-cols-2">
            <section className="rounded-2xl border border-[#e3d2b9] bg-white p-5 shadow-sm space-y-4">
              <h2 className="text-[17px] font-bold text-[#5e1012]">Hero & Site Text</h2>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Year">
                  <input
                    className={inputCls}
                    value={settingsDraft.yearText}
                    onChange={(e) => setSettingsDraft({ ...settingsDraft, yearText: e.target.value })}
                  />
                </Field>
                <Field label="Story Button Label">
                  <input
                    className={inputCls}
                    value={settingsDraft.storyButtonLabel}
                    onChange={(e) =>
                      setSettingsDraft({ ...settingsDraft, storyButtonLabel: e.target.value })
                    }
                  />
                </Field>
              </div>

              <Field label="Hero English Title">
                <input
                  className={inputCls}
                  value={settingsDraft.heroTitle}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, heroTitle: e.target.value })}
                />
              </Field>

              <Field label="Hero Arabic Subtitle">
                <input
                  dir="rtl"
                  className={inputCls}
                  value={settingsDraft.heroSubtitle}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, heroSubtitle: e.target.value })
                  }
                />
              </Field>

              <Field label="Footer Handle / Signature">
                <input
                  className={inputCls}
                  value={settingsDraft.footerHandle}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, footerHandle: e.target.value })
                  }
                />
              </Field>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Tree Heading (Arabic)">
                  <input
                    dir="rtl"
                    className={inputCls}
                    value={settingsDraft.treeTitle}
                    onChange={(e) => setSettingsDraft({ ...settingsDraft, treeTitle: e.target.value })}
                  />
                </Field>
                <Field label="Tree Subtitle (Arabic)">
                  <input
                    dir="rtl"
                    className={inputCls}
                    value={settingsDraft.treeSubtitle}
                    onChange={(e) =>
                      setSettingsDraft({ ...settingsDraft, treeSubtitle: e.target.value })
                    }
                  />
                </Field>
              </div>

              <div className="pt-2 border-t border-[#efe2cf]">
                <Field label="Change Public Gift Unlock Password (leave blank to keep current)">
                  <input
                    type="password"
                    className={inputCls}
                    placeholder="Enter new unlock password..."
                    value={newPublicPassword}
                    onChange={(e) => setNewPublicPassword(e.target.value)}
                  />
                </Field>
              </div>

              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  void saveSettings({
                    yearText: settingsDraft.yearText,
                    heroTitle: settingsDraft.heroTitle,
                    heroSubtitle: settingsDraft.heroSubtitle,
                    storyButtonLabel: settingsDraft.storyButtonLabel,
                    footerHandle: settingsDraft.footerHandle,
                    treeTitle: settingsDraft.treeTitle,
                    treeSubtitle: settingsDraft.treeSubtitle,
                    ...(newPublicPassword.trim()
                      ? { newPublicPassword: newPublicPassword.trim() }
                      : {}),
                  })
                }
                className={primaryBtnCls}
              >
                <Save className="h-4 w-4" />
                <span>Save General Settings</span>
              </button>
            </section>

            <div className="space-y-6">
              {/* Heart ornament photo */}
              <section className="rounded-2xl border border-[#e3d2b9] bg-white p-5 shadow-sm space-y-4">
                <h2 className="text-[17px] font-bold text-[#5e1012]">Heart Ornament Photo</h2>
                <div className="flex flex-col sm:flex-row items-center gap-4">
                  <img
                    src={settingsDraft.heroPhotoUrl}
                    alt="Main couple"
                    className="h-28 w-28 rounded-2xl object-cover object-top border border-[#e3d2b9] shadow-sm shrink-0"
                  />
                  <div className="flex-1 w-full space-y-2.5">
                    <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[#d4bca0] bg-[#fcf8f2] px-4 py-3 text-[13px] font-semibold text-[#68161a] hover:bg-[#f7efe3] transition">
                      <Upload className="h-4 w-4" />
                      <span>Upload New Couple Photo</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        disabled={busy}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) void handleHeroPhotoUpload(file);
                          e.target.value = "";
                        }}
                      />
                    </label>
                    <input
                      className={inputCls}
                      placeholder="Or paste image URL..."
                      value={settingsDraft.heroPhotoUrl}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, heroPhotoUrl: e.target.value })
                      }
                    />
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        void saveSettings({ heroPhotoUrl: settingsDraft.heroPhotoUrl }, "Photo URL saved")
                      }
                      className="text-[12px] font-semibold text-[#7a1618] hover:underline"
                    >
                      Save pasted URL
                    </button>
                  </div>
                </div>
              </section>

              {/* Background music */}
              <section className="rounded-2xl border border-[#e3d2b9] bg-white p-5 shadow-sm space-y-4">
                <div className="flex items-center gap-2">
                  <Music className="h-5 w-5 text-[#7a1618]" />
                  <h2 className="text-[17px] font-bold text-[#5e1012]">Background Music</h2>
                </div>

                {settingsDraft.audioUrl && (
                  <div className="rounded-xl bg-[#faf3e8] p-3 border border-[#e6d5be]">
                    <p className="text-[12px] font-semibold text-[#5c2a24] mb-2">
                      Preview: {settingsDraft.audioTitle || "Current track"}
                    </p>
                    <audio controls src={settingsDraft.audioUrl} className="w-full h-9" />
                  </div>
                )}

                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[#d4bca0] bg-[#fcf8f2] px-4 py-3 text-[13px] font-semibold text-[#68161a] hover:bg-[#f7efe3] transition">
                  <Upload className="h-4 w-4" />
                  <span>Upload Audio (MP3 / WAV / M4A, up to 4.2 MB)</span>
                  <input
                    type="file"
                    accept="audio/*"
                    className="hidden"
                    disabled={busy}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) void handleAudioUpload(file);
                      e.target.value = "";
                    }}
                  />
                </label>

                <Field label="Audio Title">
                  <input
                    className={inputCls}
                    value={settingsDraft.audioTitle}
                    onChange={(e) =>
                      setSettingsDraft({ ...settingsDraft, audioTitle: e.target.value })
                    }
                  />
                </Field>
                <Field label="Or Paste Direct MP3 URL">
                  <input
                    className={inputCls}
                    placeholder="https://example.com/song.mp3"
                    value={settingsDraft.audioUrl}
                    onChange={(e) => setSettingsDraft({ ...settingsDraft, audioUrl: e.target.value })}
                  />
                </Field>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    void saveSettings(
                      { audioUrl: settingsDraft.audioUrl, audioTitle: settingsDraft.audioTitle },
                      "Audio settings saved"
                    )
                  }
                  className={primaryBtnCls}
                >
                  <Save className="h-4 w-4" />
                  <span>Save Music Settings</span>
                </button>
              </section>
            </div>
          </div>
        )}

        {/* TAB 2: LOVE LETTER */}
        {activeTab === "letter" && (
          <section className="max-w-3xl rounded-2xl border border-[#e3d2b9] bg-white p-6 shadow-sm space-y-5">
            <h2 className="text-[19px] font-bold text-[#5e1012]">Love Letter Card</h2>
            <Field label="Card Serif Heading (English)">
              <input
                className={inputCls}
                value={settingsDraft.letterTitle}
                onChange={(e) =>
                  setSettingsDraft({ ...settingsDraft, letterTitle: e.target.value })
                }
              />
            </Field>
            <Field label="Arabic RTL Message">
              <textarea
                dir="rtl"
                rows={12}
                className={`${inputCls} leading-loose text-[15px]`}
                value={settingsDraft.letterBody}
                onChange={(e) =>
                  setSettingsDraft({ ...settingsDraft, letterBody: e.target.value })
                }
              />
              <p className="mt-1 text-right text-[11px] text-[#8a685c]">
                {settingsDraft.letterBody.length} characters
              </p>
            </Field>
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                void saveSettings(
                  {
                    letterTitle: settingsDraft.letterTitle,
                    letterBody: settingsDraft.letterBody,
                  },
                  "Love letter saved!"
                )
              }
              className={primaryBtnCls}
            >
              <Save className="h-4 w-4" />
              <span>Save Love Letter</span>
            </button>
          </section>
        )}

        {/* TAB 3: TREE ORNAMENTS */}
        {activeTab === "ornaments" && (
          <div className="space-y-6">
            <section className="rounded-2xl border border-[#e3d2b9] bg-white p-5 shadow-sm">
              <h2 className="text-[17px] font-bold text-[#5e1012] mb-3">Add Tree Ornament</h2>
              <div className="grid gap-3 sm:grid-cols-3 items-end">
                <Field label="Caption (optional)">
                  <input
                    dir="rtl"
                    className={inputCls}
                    placeholder="ذكرى اليوم ده..."
                    value={newOrnCaption}
                    onChange={(e) => setNewOrnCaption(e.target.value)}
                  />
                </Field>
                <Field label="Date label (optional)">
                  <input
                    dir="rtl"
                    className={inputCls}
                    placeholder="٢٥ ديسمبر ٢٠٢٥"
                    value={newOrnDate}
                    onChange={(e) => setNewOrnDate(e.target.value)}
                  />
                </Field>
                <label className="flex h-[42px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#6d0f13] px-4 text-[13px] font-bold text-white shadow hover:brightness-110 transition">
                  <Upload className="h-4 w-4" />
                  <span>{busy ? "Uploading..." : "Upload Photo(s)"}</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    disabled={busy}
                    className="hidden"
                    onChange={(e) => {
                      void handleAddOrnamentFiles(e.target.files);
                      e.target.value = "";
                    }}
                  />
                </label>
              </div>
            </section>

            <div className="space-y-3">
              {data.ornaments.map((item, idx) => (
                <OrnamentRow
                  key={item.id}
                  item={item}
                  index={idx}
                  total={data.ornaments.length}
                  onMove={(dir) => void moveItem("ornaments", idx, dir)}
                  onSave={(patch) => void updateItem("ornaments", item.id, patch)}
                  onDelete={() => void deleteItem("ornaments", item.id)}
                />
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: POLAROID GALLERY */}
        {activeTab === "polaroids" && (
          <div className="space-y-6">
            <section className="rounded-2xl border border-[#e3d2b9] bg-white p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-[17px] font-bold text-[#5e1012]">Polaroid Memories Gallery</h2>
                <p className="text-[13px] text-[#7a5448]">
                  Upload one or multiple photos at once; edit captions & order below.
                </p>
              </div>
              <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#6d0f13] px-5 py-2.5 text-[13.5px] font-bold text-white shadow hover:brightness-110 transition shrink-0">
                <Upload className="h-4 w-4" />
                <span>{busy ? "Uploading..." : "Multi-Upload Photos"}</span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  disabled={busy}
                  className="hidden"
                  onChange={(e) => {
                    void handleAddPolaroidFiles(e.target.files);
                    e.target.value = "";
                  }}
                />
              </label>
            </section>

            <div className="space-y-3">
              {data.polaroids.map((item, idx) => (
                <PolaroidRow
                  key={item.id}
                  item={item}
                  index={idx}
                  total={data.polaroids.length}
                  onMove={(dir) => void moveItem("polaroids", idx, dir)}
                  onSave={(patch) => void updateItem("polaroids", item.id, patch)}
                  onDelete={() => void deleteItem("polaroids", item.id)}
                />
              ))}
            </div>
          </div>
        )}

        {/* TAB 5: COUNTER & DATES */}
        {activeTab === "dates" && (
          <div className="space-y-6">
            <section className="rounded-2xl border border-[#e3d2b9] bg-white p-5 shadow-sm space-y-4">
              <h2 className="text-[17px] font-bold text-[#5e1012]">Live Relationship Counter</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Counter Heading (Arabic)">
                  <input
                    dir="rtl"
                    className={inputCls}
                    value={settingsDraft.counterTitle}
                    onChange={(e) =>
                      setSettingsDraft({ ...settingsDraft, counterTitle: e.target.value })
                    }
                  />
                </Field>
                <Field label="Relationship Start Date & Time">
                  <input
                    type="datetime-local"
                    className={inputCls}
                    value={localDateInput}
                    onChange={(e) => setLocalDateInput(e.target.value)}
                  />
                </Field>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Counter Subtitle (Arabic)">
                  <input
                    dir="rtl"
                    className={inputCls}
                    value={settingsDraft.counterSubtitle}
                    onChange={(e) =>
                      setSettingsDraft({ ...settingsDraft, counterSubtitle: e.target.value })
                    }
                  />
                </Field>
                <Field label="Dates Section Heading (Arabic)">
                  <input
                    dir="rtl"
                    className={inputCls}
                    value={settingsDraft.datesTitle}
                    onChange={(e) =>
                      setSettingsDraft({ ...settingsDraft, datesTitle: e.target.value })
                    }
                  />
                </Field>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  void saveSettings(
                    {
                      counterTitle: settingsDraft.counterTitle,
                      counterSubtitle: settingsDraft.counterSubtitle,
                      datesTitle: settingsDraft.datesTitle,
                      counterStartDate: new Date(localDateInput).toISOString(),
                    },
                    "Counter settings saved!"
                  )
                }
                className={primaryBtnCls}
              >
                <Save className="h-4 w-4" />
                <span>Save Counter & Heading</span>
              </button>
            </section>

            <section className="rounded-2xl border border-[#e3d2b9] bg-white p-5 shadow-sm space-y-4">
              <h2 className="text-[17px] font-bold text-[#5e1012]">Unforgettable Dates</h2>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!newMilestoneTitle.trim() || !newMilestoneDate.trim()) return;
                  try {
                    await createItem<MilestoneItem>("milestones", {
                      title: newMilestoneTitle,
                      dateText: newMilestoneDate,
                    });
                    setNewMilestoneTitle("");
                    setNewMilestoneDate("");
                    notify("ok", "Milestone added!");
                  } catch (err) {
                    notify("err", err instanceof Error ? err.message : "Failed");
                  }
                }}
                className="grid gap-3 sm:grid-cols-3 items-end"
              >
                <Field label="Milestone Title">
                  <input
                    dir="rtl"
                    className={inputCls}
                    placeholder="اول مرة شوفتك فيها"
                    value={newMilestoneTitle}
                    onChange={(e) => setNewMilestoneTitle(e.target.value)}
                  />
                </Field>
                <Field label="Date Display Text">
                  <input
                    dir="rtl"
                    className={inputCls}
                    placeholder="٢٩ مايو ٢٠٢٥"
                    value={newMilestoneDate}
                    onChange={(e) => setNewMilestoneDate(e.target.value)}
                  />
                </Field>
                <button type="submit" className={primaryBtnCls}>
                  <Plus className="h-4 w-4" />
                  <span>Add Date</span>
                </button>
              </form>

              <div className="space-y-3 pt-2">
                {data.milestones.map((ms, idx) => (
                  <MilestoneRow
                    key={ms.id}
                    item={ms}
                    index={idx}
                    total={data.milestones.length}
                    onMove={(dir) => void moveItem("milestones", idx, dir)}
                    onSave={(patch) => void updateItem("milestones", ms.id, patch)}
                    onDelete={() => void deleteItem("milestones", ms.id)}
                  />
                ))}
              </div>
            </section>
          </div>
        )}

        {/* TAB 6: GIFT TAGS */}
        {activeTab === "tags" && (
          <div className="space-y-6">
            <section className="rounded-2xl border border-[#e3d2b9] bg-white p-5 shadow-sm">
              <h2 className="text-[17px] font-bold text-[#5e1012] mb-3">Add Hanging Gift Tag</h2>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!newTagNote.trim()) return;
                  try {
                    await createItem<GiftTagItem>("giftTags", {
                      note: newTagNote,
                      badge: newTagBadge,
                    });
                    setNewTagNote("");
                    notify("ok", "Gift tag added!");
                  } catch (err) {
                    notify("err", err instanceof Error ? err.message : "Failed");
                  }
                }}
                className="grid gap-3 sm:grid-cols-4 items-end"
              >
                <div className="sm:col-span-2">
                  <Field label="Sweet Note (Arabic or English)">
                    <input
                      dir="auto"
                      className={inputCls}
                      placeholder="Write a short note..."
                      value={newTagNote}
                      onChange={(e) => setNewTagNote(e.target.value)}
                    />
                  </Field>
                </div>
                <Field label="Decorative Badge">
                  <select
                    className={inputCls}
                    value={newTagBadge}
                    onChange={(e) => setNewTagBadge(e.target.value as TagBadge)}
                  >
                    <option value="star">Gold Star</option>
                    <option value="holly">Holly Berries</option>
                    <option value="none">None</option>
                  </select>
                </Field>
                <button type="submit" className={primaryBtnCls}>
                  <Plus className="h-4 w-4" />
                  <span>Add Tag</span>
                </button>
              </form>
            </section>

            <div className="space-y-3">
              {data.giftTags.map((tag, idx) => (
                <GiftTagRow
                  key={tag.id}
                  item={tag}
                  index={idx}
                  total={data.giftTags.length}
                  onMove={(dir) => void moveItem("giftTags", idx, dir)}
                  onSave={(patch) => void updateItem("giftTags", tag.id, patch)}
                  onDelete={() => void deleteItem("giftTags", tag.id)}
                />
              ))}
            </div>
          </div>
        )}

        {/* TAB 7: STORY RECAP */}
        {activeTab === "story" && (
          <div className="space-y-6">
            <section className="rounded-2xl border border-[#e3d2b9] bg-white p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-[17px] font-bold text-[#5e1012]">Story Recap Source</h2>
                <p className="text-[13px] text-[#7a5448]">
                  Choose whether the `story` button automatically shows your Polaroid gallery or custom slides.
                </p>
              </div>
              <label className="inline-flex cursor-pointer items-center gap-3 rounded-full border border-[#dfd0b8] bg-[#fcf8f2] px-4 py-2 text-[13px] font-semibold text-[#4c1919]">
                <input
                  type="checkbox"
                  checked={settingsDraft.storyUseGallery}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setSettingsDraft({ ...settingsDraft, storyUseGallery: checked });
                    void saveSettings(
                      { storyUseGallery: checked },
                      checked ? "Story now pulls from Polaroid Gallery" : "Story now uses custom slides"
                    );
                  }}
                  className="h-4 w-4 accent-[#6d0f13]"
                />
                <span>Use Polaroid Gallery automatically</span>
              </label>
            </section>

            <section className="rounded-2xl border border-[#e3d2b9] bg-white p-5 shadow-sm space-y-4">
              <h3 className="text-[16px] font-bold text-[#5e1012]">Custom Story Slides</h3>
              <div className="grid gap-3 sm:grid-cols-3 items-end">
                <Field label="Caption (optional)">
                  <input
                    dir="rtl"
                    className={inputCls}
                    placeholder="كلام على الصورة..."
                    value={newStoryCaption}
                    onChange={(e) => setNewStoryCaption(e.target.value)}
                  />
                </Field>
                <Field label="Date label (optional)">
                  <input
                    dir="rtl"
                    className={inputCls}
                    placeholder="2027"
                    value={newStoryDate}
                    onChange={(e) => setNewStoryDate(e.target.value)}
                  />
                </Field>
                <label className="flex h-[42px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#6d0f13] px-4 text-[13px] font-bold text-white shadow hover:brightness-110 transition">
                  <Upload className="h-4 w-4" />
                  <span>{busy ? "Uploading..." : "Upload Slide(s)"}</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    disabled={busy}
                    className="hidden"
                    onChange={(e) => {
                      void handleAddStoryFiles(e.target.files);
                      e.target.value = "";
                    }}
                  />
                </label>
              </div>

              <div className="space-y-3 pt-2">
                {data.storySlides.map((slide, idx) => (
                  <StoryRow
                    key={slide.id}
                    item={slide}
                    index={idx}
                    total={data.storySlides.length}
                    onMove={(dir) => void moveItem("storySlides", idx, dir)}
                    onSave={(patch) => void updateItem("storySlides", slide.id, patch)}
                    onDelete={() => void deleteItem("storySlides", slide.id)}
                  />
                ))}
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}

const inputCls =
  "w-full rounded-xl border border-[#dfd0b8] bg-[#fffdf9] px-3.5 py-2 text-[13.5px] text-[#3a1616] focus:border-[#7a1618] focus:outline-none focus:ring-2 focus:ring-[#7a1618]/15";

const primaryBtnCls =
  "inline-flex h-[42px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#871216] to-[#560709] px-5 text-[13.5px] font-bold text-[#fff6ea] shadow-sm transition hover:brightness-110 active:scale-[0.98] disabled:opacity-60";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-[12px] font-semibold text-[#6b3930] mb-1.5">{label}</label>
      {children}
    </div>
  );
}

function RowActions({
  index,
  total,
  onMove,
  onSave,
  onDelete,
}: {
  index: number;
  total: number;
  onMove: (dir: -1 | 1) => void;
  onSave: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="flex items-center gap-1.5 shrink-0">
      <button
        type="button"
        disabled={index === 0}
        onClick={() => onMove(-1)}
        className="rounded-lg border border-[#dfd0b8] p-2 text-[#5e2a24] hover:bg-[#f7efe3] disabled:opacity-30"
        title="Move up"
      >
        <ArrowUp className="h-4 w-4" />
      </button>
      <button
        type="button"
        disabled={index === total - 1}
        onClick={() => onMove(1)}
        className="rounded-lg border border-[#dfd0b8] p-2 text-[#5e2a24] hover:bg-[#f7efe3] disabled:opacity-30"
        title="Move down"
      >
        <ArrowDown className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={onSave}
        className="inline-flex items-center gap-1 rounded-lg bg-[#6d0f13] px-3 py-2 text-[12px] font-semibold text-white hover:brightness-110"
      >
        <Save className="h-3.5 w-3.5" />
        <span>Save</span>
      </button>
      <button
        type="button"
        onClick={onDelete}
        className="rounded-lg border border-[#b91c22]/25 bg-[#b91c22]/10 p-2 text-[#9e161b] hover:bg-[#b91c22]/20"
        title="Delete"
      >
        <Trash2 className="h-4 w-4" />
      </button>
    </div>
  );
}

function OrnamentRow({
  item,
  index,
  total,
  onMove,
  onSave,
  onDelete,
}: {
  item: OrnamentItem;
  index: number;
  total: number;
  onMove: (dir: -1 | 1) => void;
  onSave: (patch: Partial<OrnamentItem>) => void;
  onDelete: () => void;
}) {
  const [caption, setCaption] = useState(item.caption);
  const [dateLabel, setDateLabel] = useState(item.dateLabel);
  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-3 rounded-2xl border border-[#e3d2b9] bg-white p-3.5 shadow-sm">
      <img
        src={item.imageUrl}
        alt={item.caption || "Ornament"}
        className="h-16 w-16 rounded-full object-cover object-top border-2 border-[#e3b96a] shrink-0"
      />
      <div className="grid flex-1 gap-2 sm:grid-cols-3">
        <input
          dir="rtl"
          className={`${inputCls} sm:col-span-2`}
          placeholder="Caption"
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
        />
        <input
          dir="rtl"
          className={inputCls}
          placeholder="Date label"
          value={dateLabel}
          onChange={(e) => setDateLabel(e.target.value)}
        />
      </div>
      <RowActions
        index={index}
        total={total}
        onMove={onMove}
        onSave={() => onSave({ caption, dateLabel })}
        onDelete={onDelete}
      />
    </div>
  );
}

function PolaroidRow({
  item,
  index,
  total,
  onMove,
  onSave,
  onDelete,
}: {
  item: PolaroidItem;
  index: number;
  total: number;
  onMove: (dir: -1 | 1) => void;
  onSave: (patch: Partial<PolaroidItem>) => void;
  onDelete: () => void;
}) {
  const [caption, setCaption] = useState(item.caption);
  const [dateLabel, setDateLabel] = useState(item.dateLabel);
  const [tilt, setTilt] = useState(item.tilt);
  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-3 rounded-2xl border border-[#e3d2b9] bg-white p-3.5 shadow-sm">
      <img
        src={item.imageUrl}
        alt={item.caption || "Polaroid"}
        className="h-20 w-20 rounded-xl object-cover object-top border border-[#e3d2b9] shrink-0"
      />
      <div className="grid flex-1 gap-2 sm:grid-cols-4">
        <input
          dir="rtl"
          className={`${inputCls} sm:col-span-2`}
          placeholder="Handwritten Arabic caption..."
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
        />
        <input
          dir="rtl"
          className={inputCls}
          placeholder="Date label"
          value={dateLabel}
          onChange={(e) => setDateLabel(e.target.value)}
        />
        <input
          type="number"
          step="0.5"
          min="-8"
          max="8"
          className={inputCls}
          title="Tilt angle (degrees)"
          value={tilt}
          onChange={(e) => setTilt(Number(e.target.value))}
        />
      </div>
      <RowActions
        index={index}
        total={total}
        onMove={onMove}
        onSave={() => onSave({ caption, dateLabel, tilt })}
        onDelete={onDelete}
      />
    </div>
  );
}

function MilestoneRow({
  item,
  index,
  total,
  onMove,
  onSave,
  onDelete,
}: {
  item: MilestoneItem;
  index: number;
  total: number;
  onMove: (dir: -1 | 1) => void;
  onSave: (patch: Partial<MilestoneItem>) => void;
  onDelete: () => void;
}) {
  const [title, setTitle] = useState(item.title);
  const [dateText, setDateText] = useState(item.dateText);
  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-3 rounded-xl border border-[#e3d2b9] bg-[#fcf9f4] p-3">
      <div className="grid flex-1 gap-2 sm:grid-cols-2">
        <input dir="rtl" className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} />
        <input dir="rtl" className={inputCls} value={dateText} onChange={(e) => setDateText(e.target.value)} />
      </div>
      <RowActions
        index={index}
        total={total}
        onMove={onMove}
        onSave={() => onSave({ title, dateText })}
        onDelete={onDelete}
      />
    </div>
  );
}

function GiftTagRow({
  item,
  index,
  total,
  onMove,
  onSave,
  onDelete,
}: {
  item: GiftTagItem;
  index: number;
  total: number;
  onMove: (dir: -1 | 1) => void;
  onSave: (patch: Partial<GiftTagItem>) => void;
  onDelete: () => void;
}) {
  const [note, setNote] = useState(item.note);
  const [badge, setBadge] = useState<TagBadge>(item.badge);
  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-3 rounded-2xl border border-[#e3d2b9] bg-white p-3.5 shadow-sm">
      <div className="grid flex-1 gap-2 sm:grid-cols-3">
        <input
          dir="auto"
          className={`${inputCls} sm:col-span-2`}
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
        <select
          className={inputCls}
          value={badge}
          onChange={(e) => setBadge(e.target.value as TagBadge)}
        >
          <option value="star">Gold Star</option>
          <option value="holly">Holly Berries</option>
          <option value="none">None</option>
        </select>
      </div>
      <RowActions
        index={index}
        total={total}
        onMove={onMove}
        onSave={() => onSave({ note, badge })}
        onDelete={onDelete}
      />
    </div>
  );
}

function StoryRow({
  item,
  index,
  total,
  onMove,
  onSave,
  onDelete,
}: {
  item: StorySlideItem;
  index: number;
  total: number;
  onMove: (dir: -1 | 1) => void;
  onSave: (patch: Partial<StorySlideItem>) => void;
  onDelete: () => void;
}) {
  const [caption, setCaption] = useState(item.caption);
  const [dateLabel, setDateLabel] = useState(item.dateLabel);
  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-3 rounded-xl border border-[#e3d2b9] bg-[#fcf9f4] p-3">
      <img
        src={item.imageUrl}
        alt={item.caption || "Slide"}
        className="h-16 w-12 rounded-lg object-cover border border-[#e3d2b9] shrink-0"
      />
      <div className="grid flex-1 gap-2 sm:grid-cols-3">
        <input
          dir="rtl"
          className={`${inputCls} sm:col-span-2`}
          placeholder="Caption"
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
        />
        <input
          dir="rtl"
          className={inputCls}
          placeholder="Date label"
          value={dateLabel}
          onChange={(e) => setDateLabel(e.target.value)}
        />
      </div>
      <RowActions
        index={index}
        total={total}
        onMove={onMove}
        onSave={() => onSave({ caption, dateLabel })}
        onDelete={onDelete}
      />
    </div>
  );
}
