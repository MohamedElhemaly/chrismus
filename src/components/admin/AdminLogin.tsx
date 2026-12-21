"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Lock, ArrowLeft, Sparkles } from "lucide-react";

interface AdminLoginProps {
  onSuccess: () => void;
}

export function AdminLogin({ onSuccess }: AdminLoginProps) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Invalid credentials");
        setLoading(false);
        return;
      }
      onSuccess();
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div className="festive-bg min-h-screen w-full flex flex-col items-center justify-center p-5">
      <div className="w-full max-w-[400px] rounded-3xl border border-[#e8d5b8] bg-[#fdf6e9] p-7 text-[#3d1414] cream-card-shadow">
        <div className="flex flex-col items-center text-center mb-6">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#8c1519] to-[#4e0708] text-[#f5d59c] shadow-lg">
            <Lock className="h-5 w-5" />
          </div>
          <h1
            className="text-[26px] font-bold text-[#610e10]"
            style={{ fontFamily: "var(--font-serif)" }}
          >
            Admin Dashboard
          </h1>
          <p className="mt-1 text-[13px] text-[#7a4b40]">
            Manage photos, love letter, music, dates & tags
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[12px] font-semibold text-[#5c2a24] mb-1.5">
              Username
            </label>
            <input
              type="text"
              required
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="admin"
              className="w-full rounded-xl border border-[#dec8a9] bg-white px-4 py-2.5 text-[14px] text-[#3a1616] focus:border-[#8c1519] focus:outline-none focus:ring-2 focus:ring-[#8c1519]/20"
            />
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-[#5c2a24] mb-1.5">
              Admin Password
            </label>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-[#dec8a9] bg-white px-4 py-2.5 text-[14px] text-[#3a1616] focus:border-[#8c1519] focus:outline-none focus:ring-2 focus:ring-[#8c1519]/20"
            />
          </div>

          {error && (
            <p className="rounded-xl bg-[#b91c22]/10 px-3 py-2 text-[12.5px] font-medium text-[#9e161b]">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#871216] to-[#560709] py-2.5 text-[14.5px] font-bold text-[#fff6ea] shadow-md transition hover:brightness-110 active:scale-[0.99] disabled:opacity-60"
          >
            <Sparkles className="h-4 w-4 text-[#f4cf84]" />
            <span>{loading ? "Signing in..." : "Sign In"}</span>
          </button>
        </form>

        <div className="mt-6 pt-4 border-t border-[#e8d5b8] flex items-center justify-between text-[12px] text-[#7c5548]">
          <Link href="/" className="inline-flex items-center gap-1 hover:text-[#5c1113] font-medium">
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to gift</span>
          </Link>
          <span>See `.env.example` for defaults</span>
        </div>
      </div>
    </div>
  );
}
