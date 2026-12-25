"use client";

import React, { useState } from "react";
import { Lock } from "lucide-react";
import { ADMIN_COPY } from "@/lib/copy";

interface AdminLoginProps {
  slug: string;
}

export function AdminLogin({ slug }: AdminLoginProps) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch(`/api/t/${encodeURIComponent(slug)}/admin/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(typeof json.error === "string" ? json.error : ADMIN_COPY.messages.invalidCredentials);
        setLoading(false);
        return;
      }
      window.location.reload();
    } catch {
      setError(ADMIN_COPY.messages.saveFailed);
      setLoading(false);
    }
  };

  return (
    <div dir="rtl" className="sg-velvet-bg min-h-screen w-full flex items-center justify-center p-5">
      <div className="w-full max-w-[380px] rounded-2xl border border-[#D8B26A]/45 bg-[#F6EBD7] p-7 text-[#170E10] shadow-[0_18px_34px_rgba(0,0,0,0.45)]">
        <div className="flex flex-col items-center text-center mb-6">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#4A0F16] text-[#F1DCA6]">
            <Lock className="h-5 w-5" />
          </div>
          <h1 className="text-[22px] font-extrabold text-[#4A0F16]">
            {ADMIN_COPY.dashboardTitle}
          </h1>
          <p className="mt-1 text-[13px] text-[#705543]">
            {ADMIN_COPY.actions.login}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[12.5px] font-bold text-[#4A0F16] mb-1.5">
              {ADMIN_COPY.labels.username}
            </label>
            <input
              type="text"
              required
              autoComplete="username"
              dir="ltr"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[#DECBA9] bg-white px-4 py-2 text-[14px] text-[#170E10] focus:border-[#4A0F16] focus:outline-none focus:ring-2 focus:ring-[#D8B26A]/50"
            />
          </div>

          <div>
            <label className="block text-[12.5px] font-bold text-[#4A0F16] mb-1.5">
              {ADMIN_COPY.labels.password}
            </label>
            <input
              type="password"
              required
              autoComplete="current-password"
              dir="ltr"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[#DECBA9] bg-white px-4 py-2 text-[14px] text-[#170E10] focus:border-[#4A0F16] focus:outline-none focus:ring-2 focus:ring-[#D8B26A]/50"
            />
          </div>

          {error && (
            <p role="alert" className="rounded-xl bg-[#C9425F]/15 px-3 py-2 text-[13px] font-bold text-[#8E1C36]">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full min-h-[46px] rounded-3xl bg-gradient-to-l from-[#F1DCA6] via-[#D8B26A] to-[#B9903F] text-[14.5px] font-extrabold text-[#2B070C] shadow-md transition active:scale-[0.98] disabled:opacity-60"
          >
            {loading ? ADMIN_COPY.actions.loggingIn : ADMIN_COPY.actions.login}
          </button>
        </form>
      </div>
    </div>
  );
}
