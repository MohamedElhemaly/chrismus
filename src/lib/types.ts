export type TenantStatus = "draft" | "live" | "paused";

export type PhotoSlot = "gate" | "polaroid_a" | "polaroid_b" | "tree_1" | "tree_2";
export type AudioSlot = "voice" | "music";
export type MediaSlot = PhotoSlot | AudioSlot;

export const PHOTO_SLOTS: readonly PhotoSlot[] = [
  "gate",
  "polaroid_a",
  "polaroid_b",
  "tree_1",
  "tree_2",
] as const;

export const AUDIO_SLOTS: readonly AudioSlot[] = ["voice", "music"] as const;

export const DEMO_PHOTO_URLS: Record<PhotoSlot, string> = {
  gate: "/demo/p1.jpg",
  polaroid_a: "/demo/p2.jpg",
  polaroid_b: "/demo/p3.jpg",
  tree_1: "/demo/p4.jpg",
  tree_2: "/demo/p5.jpg",
};

export const DEFAULT_PHOTO_CAPTIONS: Record<PhotoSlot, string> = {
  gate: "",
  polaroid_a: "أول شجرة ليّنا",
  polaroid_b: "كل سنة وأنت هنا",
  tree_1: "",
  tree_2: "",
};

export const SLUG_REGEX = /^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/;
export const RESERVED_SLUGS = new Set([
  "admin",
  "api",
  "t",
  "owner",
  "_next",
  "favicon.ico",
  "robots.txt",
  "sitemap.xml",
  "login",
  "new",
]);

export interface DateCard {
  title: string;
  date: string;
}

export interface GateInfo {
  yearText: string;
  heroTitle: string;
  heroSubtitle: string;
  gateHint: string;
  gatePhotoUrl: string;
}

export interface PublicPhoto {
  url: string;
  caption: string;
  isPlaceholder: boolean;
}

export interface PublicPayload {
  gate: GateInfo;
  fromName: string;
  toName: string;
  togetherSince: string;
  letterTitle: string;
  letterParagraphs: string[];
  treeTitle: string;
  treeSubtitle: string;
  counterTitle: string;
  counterSubtitle: string;
  datesTitle: string;
  dates: DateCard[];
  tags: string[];
  photos: Record<PhotoSlot, PublicPhoto>;
  voiceUrl: string | null;
  musicUrl: string | null;
}

export interface AdminPhotoInfo {
  slot: PhotoSlot;
  mediaId: string | null;
  url: string;
  caption: string;
  isPlaceholder: boolean;
}

export interface AdminPayload {
  tenant: {
    slug: string;
    displayName: string;
    status: TenantStatus;
  };
  page: {
    gateHint: string;
    yearText: string;
    heroTitle: string;
    heroSubtitle: string;
    fromName: string;
    toName: string;
    togetherSince: string;
    letterTitle: string;
    letterBody: string;
    treeTitle: string;
    treeSubtitle: string;
    counterTitle: string;
    counterSubtitle: string;
    datesTitle: string;
    dates: DateCard[];
    tags: string[];
    voiceUrl: string | null;
    musicUrl: string | null;
    updatedAt: string;
  };
  photos: Record<PhotoSlot, AdminPhotoInfo>;
  mediaBytes: number;
  mediaQuotaBytes: number;
  storageProvider: "vercel-blob" | "database";
}

export interface TenantSummary {
  id: string;
  slug: string;
  displayName: string;
  status: TenantStatus;
  createdAt: string;
  lastEditAt: string;
}
