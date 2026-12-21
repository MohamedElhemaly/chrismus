export type TagBadge = "star" | "holly" | "none";

export interface PublicSettings {
  yearText: string;
  heroTitle: string;
  heroSubtitle: string;
  heroPhotoUrl: string;
  audioUrl: string;
  audioTitle: string;
  letterTitle: string;
  letterBody: string;
  treeTitle: string;
  treeSubtitle: string;
  counterTitle: string;
  counterStartDate: string;
  counterSubtitle: string;
  datesTitle: string;
  storyButtonLabel: string;
  footerHandle: string;
  storyUseGallery: boolean;
  updatedAt: string;
}

export interface OrnamentItem {
  id: string;
  imageUrl: string;
  caption: string;
  dateLabel: string;
  slotIndex: number;
  sortOrder: number;
  createdAt: string;
}

export interface PolaroidItem {
  id: string;
  imageUrl: string;
  caption: string;
  dateLabel: string;
  tilt: number;
  sortOrder: number;
  createdAt: string;
}

export interface MilestoneItem {
  id: string;
  title: string;
  dateText: string;
  sortOrder: number;
  createdAt: string;
}

export interface GiftTagItem {
  id: string;
  note: string;
  badge: TagBadge;
  sortOrder: number;
  createdAt: string;
}

export interface StorySlideItem {
  id: string;
  imageUrl: string;
  caption: string;
  dateLabel: string;
  sortOrder: number;
  createdAt: string;
}

export interface PublicGiftPayload {
  unlocked: boolean;
  gate: {
    yearText: string;
    heroTitle: string;
    heroSubtitle: string;
    heroPhotoUrl: string;
    audioUrl: string;
    audioTitle: string;
  };
  content: {
    settings: PublicSettings;
    ornaments: OrnamentItem[];
    polaroids: PolaroidItem[];
    milestones: MilestoneItem[];
    giftTags: GiftTagItem[];
    storySlides: StorySlideItem[];
  } | null;
}

export interface AdminDashboardData {
  settings: PublicSettings;
  ornaments: OrnamentItem[];
  polaroids: PolaroidItem[];
  milestones: MilestoneItem[];
  giftTags: GiftTagItem[];
  storySlides: StorySlideItem[];
  storageProvider: "vercel-blob" | "cloudinary" | "database";
}
