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

export type StorySlideKind = "photo" | "text";
export const STORY_BG_COLORS = ["wine", "cream", "sage", "gold"] as const;
export type StoryBgColor = (typeof STORY_BG_COLORS)[number];

export const MAX_STORY_SLIDES = 12;
export const MAX_STORY_CAPTION = 140;
export const MAX_REPLY_CHARS = 500;

export const TREE_ORNAMENT_COUNT = 7;
export const MAX_ORNAMENT_CAPTION = 40;
export const MAX_ORNAMENT_DATE = 24;

export interface TreeOrnament {
  position: number;
  imageUrl: string | null; // null → the placeholder frame
  caption: string;
  dateLabel: string;
}

/** What the public page receives. A slide that cannot render is dropped before it gets here. */
export interface StorySlide {
  id: string;
  kind: StorySlideKind;
  imageUrl: string | null;
  caption: string;
  bgColor: StoryBgColor;
}

/** What the tenant admin receives. */
export interface AdminStorySlide extends StorySlide {
  mediaId: string | null;
  position: number;
}

export interface ReplyItem {
  id: string;
  kind: "text" | "voice";
  body: string;
  audioUrl: string | null;
  createdAt: string;
  readAt: string | null;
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
  storySlides: StorySlide[];
  treeOrnaments: TreeOrnament[];
  closing: { title: string; body: string };
  counter: { targetAt: string | null; label: string };
  messages: string[];
  reasons: string[];
  lyrics: string[];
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
    counterTargetAt: string;
    counterTargetLabel: string;
    closingTitle: string;
    closingBody: string;
    messages: string[];
    reasons: string[];
    lyrics: string[];
    updatedAt: string;
  };
  photos: Record<PhotoSlot, AdminPhotoInfo>;
  storySlides: AdminStorySlide[];
  treeOrnaments: Array<TreeOrnament & { mediaId: string | null }>;
  replyUnreadCount: number;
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
