const ARABIC_DIGITS = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];

export function toArabicIndic(value: number | string, padLength = 0): string {
  const str = String(value).padStart(padLength, "0");
  return str.replace(/\d/g, (d) => ARABIC_DIGITS[Number(d)] ?? d);
}

export interface ElapsedBreakdown {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isFuture: boolean;
}

export function getElapsedBreakdown(startIso: string, nowMs: number): ElapsedBreakdown {
  const startMs = new Date(startIso).getTime();
  if (Number.isNaN(startMs)) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isFuture: false };
  }
  const diff = nowMs - startMs;
  const isFuture = diff < 0;
  const absSec = Math.floor(Math.abs(diff) / 1000);
  const days = Math.floor(absSec / 86400);
  const hours = Math.floor((absSec % 86400) / 3600);
  const minutes = Math.floor((absSec % 3600) / 60);
  const seconds = absSec % 60;
  return { days, hours, minutes, seconds, isFuture };
}

export function isValidAssetUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("/")) return true;
  if (trimmed.startsWith("data:image/") || trimmed.startsWith("data:audio/")) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function toLocalDatetimeInputValue(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "2025-05-29T18:00";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

const REPLY_TIME = new Intl.DateTimeFormat("ar-EG", {
  dateStyle: "medium",
  timeStyle: "short",
});

export function formatReplyTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return REPLY_TIME.format(date);
}
