"use client";

import React, { useMemo, useState } from "react";
import {
  Plus,
  Search,
  Copy,
  LogOut,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  X,
} from "lucide-react";
import type { TenantSummary } from "@/lib/types";

interface ClientsTableProps {
  initialTenants: TenantSummary[];
  initialCounts: { total: number; live: number; paused: number };
  baseUrl: string;
}

interface OneTimeCreds {
  title: string;
  publicUrl: string;
  adminUrl: string;
  username: string;
  password: string;
}

function suggestSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 36);
}

function formatCairo(iso: string): string {
  try {
    return new Intl.DateTimeFormat("ar-EG", {
      timeZone: "Africa/Cairo",
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

export function ClientsTable({
  initialTenants,
  initialCounts,
  baseUrl,
}: ClientsTableProps) {
  const [tenants, setTenants] = useState<TenantSummary[]>(initialTenants);
  const [counts, setCounts] = useState(initialCounts);
  const [query, setQuery] = useState("");
  const [toast, setToast] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  // Create modal
  const [showCreate, setShowCreate] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [username, setUsername] = useState("");
  const [usernameEdited, setUsernameEdited] = useState(false);
  const [customPassword, setCustomPassword] = useState("");
  const [gatePassword, setGatePassword] = useState("2027");
  const [withReadyContent, setWithReadyContent] = useState(true);

  // One-time credential card
  const [credsCard, setCredsCard] = useState<OneTimeCreds | null>(null);

  // Edit modal
  const [editing, setEditing] = useState<TenantSummary | null>(null);
  const [editName, setEditName] = useState("");
  const [editSlug, setEditSlug] = useState("");

  // Delete confirm modal
  const [deleting, setDeleting] = useState<TenantSummary | null>(null);
  const [confirmSlug, setConfirmSlug] = useState("");

  const notify = (kind: "ok" | "err", text: string) => {
    setToast({ kind, text });
    window.setTimeout(() => setToast((cur) => (cur?.text === text ? null : cur)), 3200);
  };

  const refresh = async () => {
    const res = await fetch("/api/owner/tenants", { cache: "no-store" });
    if (res.status === 401) {
      window.location.href = "/owner/login";
      return;
    }
    const json = await res.json();
    if (res.ok) {
      setTenants(json.tenants);
      setCounts(json.counts);
    }
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return tenants;
    return tenants.filter(
      (t) => t.displayName.toLowerCase().includes(q) || t.slug.toLowerCase().includes(q)
    );
  }, [tenants, query]);

  const origin = baseUrl.replace(/\/$/, "");

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/owner/tenants", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName,
          slug,
          username,
          ...(customPassword.trim() ? { password: customPassword.trim() } : {}),
          gatePassword,
          withReadyContent,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify("err", json.error || "مش قادر أحفظ، جرّب تاني");
        return;
      }
      setShowCreate(false);
      setDisplayName("");
      setSlug("");
      setSlugEdited(false);
      setUsername("");
      setUsernameEdited(false);
      setCustomPassword("");
      setGatePassword("2027");
      setCredsCard({
        title: "شجرتنا بتاعتك جاهزة",
        publicUrl: json.publicUrl,
        adminUrl: json.adminUrl,
        username: json.username,
        password: json.password,
      });
      await refresh();
    } catch {
      notify("err", "مش قادر أحفظ، جرّب تاني");
    } finally {
      setBusy(false);
    }
  };

  const handleEditSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/owner/tenants/${editing.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ displayName: editName, slug: editSlug }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify("err", json.error || "مش قادر أحفظ، جرّب تاني");
        return;
      }
      setEditing(null);
      notify("ok", "تم الحفظ");
      await refresh();
    } finally {
      setBusy(false);
    }
  };

  const handleToggleStatus = async (t: TenantSummary) => {
    const nextStatus = t.status === "paused" ? "live" : "paused";
    const res = await fetch(`/api/owner/tenants/${t.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      notify("ok", nextStatus === "live" ? "الصفحة شغالة" : "تم إيقاف الصفحة");
      await refresh();
    } else {
      notify("err", "مش قادر أحفظ، جرّب تاني");
    }
  };

  const handleResetPassword = async (t: TenantSummary) => {
    const res = await fetch(`/api/owner/tenants/${t.id}/password`, { method: "POST" });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      notify("err", json.error || "مش قادر أحفظ، جرّب تاني");
      return;
    }
    setCredsCard({
      title: `كلمة سر جديدة لـ ${t.displayName}`,
      publicUrl: `${origin}/t/${t.slug}`,
      adminUrl: `${origin}/t/${t.slug}/admin`,
      username: json.username,
      password: json.password,
    });
  };

  const handleDelete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deleting || confirmSlug.trim() !== deleting.slug) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/owner/tenants/${deleting.id}`, { method: "DELETE" });
      if (res.ok) {
        setDeleting(null);
        setConfirmSlug("");
        notify("ok", "تم حذف العميل");
        await refresh();
      } else {
        notify("err", "مش قادر أحذف، جرّب تاني");
      }
    } finally {
      setBusy(false);
    }
  };

  const copyAllMessage = async (c: OneTimeCreds) => {
    const msg = `شجرتنا بتاعتك جاهزة\nاللينك: ${c.publicUrl}\nلوحة التحكم: ${c.adminUrl}\nاسم الدخول: ${c.username}\nكلمة السر: ${c.password}\nغيّر كلمة السر أول ما تدخل.`;
    try {
      await navigator.clipboard.writeText(msg);
      notify("ok", "اتنسخت الرسالة كاملة");
    } catch {
      notify("err", "مش قادر أنسخ");
    }
  };

  return (
    <div dir="rtl" className="sg-velvet-bg min-h-screen text-[#F6EBD7] pb-16">
      <header className="border-b border-[#D8B26A]/25 bg-[#2B070C]/90">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-4">
          <h1 className="text-[20px] font-extrabold text-[#F6EBD7]">العملاء</h1>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowCreate(true)}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-gradient-to-l from-[#F1DCA6] to-[#D8B26A] px-4 text-[13px] font-extrabold text-[#2B070C]"
            >
              <Plus className="h-4 w-4" />
              <span>عميل جديد</span>
            </button>
            <button
              type="button"
              onClick={async () => {
                await fetch("/api/owner/logout", { method: "POST" });
                window.location.href = "/owner/login";
              }}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[#D8B26A]/35 px-3.5 text-[12.5px] font-bold"
            >
              <LogOut className="h-4 w-4" />
              <span>خروج</span>
            </button>
          </div>
        </div>
      </header>

      {toast && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50">
          <div className={`flex items-center gap-2 rounded-full px-4 py-2.5 text-[13px] font-bold shadow-xl ${toast.kind === "ok" ? "bg-[#8C9E7E] text-[#170E10]" : "bg-[#C9425F] text-white"}`}>
            {toast.kind === "ok" ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
            <span>{toast.text}</span>
          </div>
        </div>
      )}

      <main className="mx-auto max-w-5xl px-4 pt-6 space-y-5">
        {/* KPI cards */}
        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-2xl bg-[#F6EBD7] p-4 text-center text-[#4A0F16] shadow-lg">
            <p className="text-[11.5px] font-bold text-[#8A6A50]">إجمالي العملاء</p>
            <p className="mt-1 text-[26px] font-extrabold">{counts.total}</p>
          </div>
          <div className="rounded-2xl bg-[#F6EBD7] p-4 text-center text-[#4A0F16] shadow-lg">
            <p className="text-[11.5px] font-bold text-[#8A6A50]">شغالين</p>
            <p className="mt-1 text-[26px] font-extrabold text-[#587C50]">{counts.live}</p>
          </div>
          <div className="rounded-2xl bg-[#F6EBD7] p-4 text-center text-[#4A0F16] shadow-lg">
            <p className="text-[11.5px] font-bold text-[#8A6A50]">موقوفين</p>
            <p className="mt-1 text-[26px] font-extrabold text-[#C9425F]">{counts.paused}</p>
          </div>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute right-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8A6A50]" />
          <input
            className="w-full min-h-[44px] rounded-full border border-[#D8B26A]/40 bg-[#F6EBD7] pr-10 pl-4 text-[14px] text-[#170E10]"
            placeholder="ابحث بالاسم أو اللينك..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        {/* Desktop Table (>= 700px) */}
        <div className="hidden min-[700px]:block overflow-x-auto rounded-2xl bg-[#F6EBD7] text-[#170E10] shadow-xl">
          <table className="w-full text-right text-[13px]">
            <thead className="border-b border-[#DECBA9] bg-[#EFE0C4] text-[#4A0F16]">
              <tr>
                <th className="p-3.5 font-extrabold">الاسم</th>
                <th className="p-3.5 font-extrabold">اللينك</th>
                <th className="p-3.5 font-extrabold">اتعمل</th>
                <th className="p-3.5 font-extrabold">آخر تعديل</th>
                <th className="p-3.5 font-extrabold">الحالة</th>
                <th className="p-3.5 font-extrabold">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8D8BC]">
              {filtered.map((t) => (
                <tr key={t.id}>
                  <td className="p-3.5 font-bold text-[#4A0F16]">{t.displayName}</td>
                  <td className="p-3.5" dir="ltr">
                    <a
                      href={`/t/${t.slug}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-mono text-[#6E1A24] hover:underline"
                    >
                      <span>{t.slug}</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </td>
                  <td className="p-3.5 text-[#705543]">{formatCairo(t.createdAt)}</td>
                  <td className="p-3.5 text-[#705543]">{formatCairo(t.lastEditAt)}</td>
                  <td className="p-3.5">
                    <span className={`inline-block rounded-full px-2.5 py-0.5 text-[11.5px] font-bold ${t.status === "live" ? "bg-[#8C9E7E]/25 text-[#3F5E38]" : "bg-[#C9425F]/20 text-[#8E1C36]"}`}>
                      {t.status === "live" ? "شغالة" : "موقوفة"}
                    </span>
                  </td>
                  <td className="p-3.5">
                    <div className="flex flex-wrap gap-1.5">
                      <button type="button" onClick={() => { setEditing(t); setEditName(t.displayName); setEditSlug(t.slug); }} className={actBtn}>تعديل</button>
                      <button type="button" onClick={() => void handleResetPassword(t)} className={actBtn}>إعادة كلمة السر</button>
                      <button type="button" onClick={() => void handleToggleStatus(t)} className={actBtn}>
                        {t.status === "paused" ? "تشغيل" : "إيقاف"}
                      </button>
                      <button type="button" onClick={() => { setDeleting(t); setConfirmSlug(""); }} className="rounded-lg bg-[#C9425F]/15 px-2.5 py-1.5 text-[11.5px] font-bold text-[#8E1C36]">حذف</button>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-[#8A6A50]">
                    مفيش عملاء لسه
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile Stacked Cards (< 700px) */}
        <div className="grid gap-3 min-[700px]:hidden">
          {filtered.map((t) => (
            <div key={t.id} className="rounded-2xl bg-[#F6EBD7] p-4 text-[#170E10] shadow-lg space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[15px] font-extrabold text-[#4A0F16]">{t.displayName}</p>
                  <a href={`/t/${t.slug}`} target="_blank" rel="noreferrer" dir="ltr" className="font-mono text-[12px] text-[#6E1A24] underline">
                    /t/{t.slug}
                  </a>
                </div>
                <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${t.status === "live" ? "bg-[#8C9E7E]/25 text-[#3F5E38]" : "bg-[#C9425F]/20 text-[#8E1C36]"}`}>
                  {t.status === "live" ? "شغالة" : "موقوفة"}
                </span>
              </div>
              <div className="text-[11px] text-[#705543]">
                <p>اتعمل: {formatCairo(t.createdAt)}</p>
                <p>آخر تعديل: {formatCairo(t.lastEditAt)}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => { setEditing(t); setEditName(t.displayName); setEditSlug(t.slug); }} className={actBtn}>تعديل</button>
                <button type="button" onClick={() => void handleResetPassword(t)} className={actBtn}>إعادة كلمة السر</button>
                <button type="button" onClick={() => void handleToggleStatus(t)} className={actBtn}>
                  {t.status === "paused" ? "تشغيل" : "إيقاف"}
                </button>
                <button type="button" onClick={() => { setDeleting(t); setConfirmSlug(""); }} className="rounded-lg bg-[#C9425F]/15 px-2.5 py-1.5 text-[11.5px] font-bold text-[#8E1C36]">حذف</button>
              </div>
            </div>
          ))}
        </div>
      </main>

      {/* Create Client Modal */}
      {showCreate && (
        <Modal title="عميل جديد" onClose={() => setShowCreate(false)}>
          <form onSubmit={handleCreate} className="space-y-3.5">
            <div>
              <label className="block text-[12px] font-bold text-[#4A0F16] mb-1">اسم العميل</label>
              <input
                required
                minLength={2}
                maxLength={60}
                className={inputCls}
                value={displayName}
                onChange={(e) => {
                  const val = e.target.value;
                  setDisplayName(val);
                  if (!slugEdited) {
                    const s = suggestSlug(val);
                    setSlug(s);
                    if (!usernameEdited) setUsername(s);
                  }
                }}
              />
            </div>
            <div>
              <label className="block text-[12px] font-bold text-[#4A0F16] mb-1">اللينك</label>
              <input
                required
                dir="ltr"
                className={`${inputCls} font-mono`}
                value={slug}
                onChange={(e) => {
                  setSlugEdited(true);
                  const s = e.target.value.toLowerCase();
                  setSlug(s);
                  if (!usernameEdited) setUsername(s);
                }}
              />
              <p dir="ltr" className="mt-1 text-[11px] font-mono text-[#705543]">
                {origin || "example.com"}/t/{slug || "sara"}
              </p>
            </div>
            <div>
              <label className="block text-[12px] font-bold text-[#4A0F16] mb-1">اسم الدخول</label>
              <input
                required
                dir="ltr"
                className={`${inputCls} font-mono`}
                value={username}
                onChange={(e) => {
                  setUsernameEdited(true);
                  setUsername(e.target.value.toLowerCase());
                }}
              />
            </div>
            <div>
              <label className="block text-[12px] font-bold text-[#4A0F16] mb-1">
                كلمة سر العميل (سيبها فاضية للتوليد التلقائي)
              </label>
              <input
                dir="ltr"
                minLength={10}
                placeholder="تلقائي (٢٠ حرف)"
                className={`${inputCls} font-mono`}
                value={customPassword}
                onChange={(e) => setCustomPassword(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-[12px] font-bold text-[#4A0F16] mb-1">كلمة سر الزوار</label>
              <input
                required
                dir="ltr"
                minLength={4}
                maxLength={64}
                className={`${inputCls} font-mono`}
                value={gatePassword}
                onChange={(e) => setGatePassword(e.target.value)}
              />
            </div>
            <label className="flex items-center gap-2 text-[13px] font-bold text-[#4A0F16]">
              <input
                type="checkbox"
                checked={withReadyContent}
                onChange={(e) => setWithReadyContent(e.target.checked)}
                className="h-4 w-4 accent-[#4A0F16]"
              />
              <span>ابدأ بمحتوى جاهز</span>
            </label>
            <button type="submit" disabled={busy} className="w-full min-h-[44px] rounded-3xl bg-[#4A0F16] text-[#F6EBD7] font-bold">
              {busy ? "جاري الإنشاء..." : "إنشاء"}
            </button>
          </form>
        </Modal>
      )}

      {/* One-Time Credentials Card */}
      {credsCard && (
        <Modal title={credsCard.title} onClose={() => setCredsCard(null)}>
          <div className="space-y-3 text-[13px]">
            <p className="rounded-xl bg-[#D8B26A]/20 px-3 py-2 font-bold text-[#4A0F16]">
              هتظهر مرة واحدة بس. انسخها وابعتها للعميل.
            </p>
            <div className="rounded-xl bg-white p-3.5 font-mono text-[12px] text-[#170E10] space-y-1.5 border border-[#DECBA9]" dir="ltr">
              <p>URL: {credsCard.publicUrl}</p>
              <p>Admin: {credsCard.adminUrl}</p>
              <p>Username: {credsCard.username}</p>
              <p className="font-bold text-[#4A0F16]">Password: {credsCard.password}</p>
            </div>
            <button
              type="button"
              onClick={() => void copyAllMessage(credsCard)}
              className="w-full inline-flex min-h-[44px] items-center justify-center gap-2 rounded-3xl bg-gradient-to-l from-[#F1DCA6] to-[#D8B26A] font-extrabold text-[#2B070C]"
            >
              <Copy className="h-4 w-4" />
              <span>انسخ الكل</span>
            </button>
          </div>
        </Modal>
      )}

      {/* Edit Modal */}
      {editing && (
        <Modal title={`تعديل ${editing.displayName}`} onClose={() => setEditing(null)}>
          <form onSubmit={handleEditSave} className="space-y-3.5">
            <div>
              <label className="block text-[12px] font-bold text-[#4A0F16] mb-1">الاسم</label>
              <input className={inputCls} value={editName} onChange={(e) => setEditName(e.target.value)} />
            </div>
            <div>
              <label className="block text-[12px] font-bold text-[#4A0F16] mb-1">اللينك</label>
              <input dir="ltr" className={`${inputCls} font-mono`} value={editSlug} onChange={(e) => setEditSlug(e.target.value.toLowerCase())} />
              {editSlug !== editing.slug && (
                <p className="mt-1.5 rounded-lg bg-[#C9425F]/15 px-3 py-1.5 text-[11.5px] font-bold text-[#8E1C36]">
                  اللينك القديم هيقف، والعميل هيعمل دخول تاني.
                </p>
              )}
            </div>
            <button type="submit" disabled={busy} className="w-full min-h-[44px] rounded-3xl bg-[#4A0F16] text-[#F6EBD7] font-bold">
              حفظ
            </button>
          </form>
        </Modal>
      )}

      {/* Delete Confirm Modal */}
      {deleting && (
        <Modal title={`حذف ${deleting.displayName}`} onClose={() => setDeleting(null)}>
          <form onSubmit={handleDelete} className="space-y-3.5">
            <p className="text-[13px] font-bold text-[#8E1C36]">
              ده مش بيترجع. اكتب اللينك (<span dir="ltr" className="font-mono">{deleting.slug}</span>) للتأكيد.
            </p>
            <input
              dir="ltr"
              className={`${inputCls} font-mono`}
              value={confirmSlug}
              onChange={(e) => setConfirmSlug(e.target.value)}
            />
            <button
              type="submit"
              disabled={busy || confirmSlug.trim() !== deleting.slug}
              className="w-full min-h-[44px] rounded-3xl bg-[#C9425F] text-white font-bold disabled:opacity-40"
            >
              تأكيد الحذف النهائي
            </button>
          </form>
        </Modal>
      )}
    </div>
  );
}

const inputCls =
  "w-full min-h-[42px] rounded-xl border border-[#DECBA9] bg-white px-3.5 py-2 text-[14px] text-[#170E10]";
const actBtn =
  "rounded-lg border border-[#B9903F]/45 bg-white px-2.5 py-1.5 text-[11.5px] font-bold text-[#4A0F16] hover:bg-[#EFE0C4]";

function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="w-full max-w-[420px] rounded-2xl border border-[#D8B26A]/50 bg-[#F6EBD7] p-5 text-[#170E10] shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-[17px] font-extrabold text-[#4A0F16]">{title}</h2>
          <button type="button" onClick={onClose} aria-label="إغلاق" className="rounded-full p-1 text-[#4A0F16] hover:bg-black/10">
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
