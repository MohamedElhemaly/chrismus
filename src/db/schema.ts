import { sqliteTable, text, integer, real } from "drizzle-orm/sqlite-core";

export const siteSettings = sqliteTable("site_settings", {
  id: integer("id").primaryKey(),
  publicPasswordHash: text("public_password_hash").notNull(),
  yearText: text("year_text").notNull().default("2027"),
  heroTitle: text("hero_title").notNull().default("happy new year"),
  heroSubtitle: text("hero_subtitle").notNull().default("كل الي بينا السنه دي هنا"),
  heroPhotoUrl: text("hero_photo_url").notNull().default("/demo/couple-hero.jpg"),
  audioUrl: text("audio_url").notNull().default("/demo/holiday-melody.wav"),
  audioTitle: text("audio_title").notNull().default("Holiday Music Box"),
  letterTitle: text("letter_title").notNull().default("my fav person"),
  letterBody: text("letter_body").notNull(),
  treeTitle: text("tree_title").notNull().default("زيني شجرتنا"),
  treeSubtitle: text("tree_subtitle").notNull().default("كل زينه فيهم جواها يوم بينا مش هنساه"),
  counterTitle: text("counter_title").notNull().default("بقالنا سوا"),
  counterStartDate: text("counter_start_date").notNull().default("2025-05-29T18:00:00.000Z"),
  counterSubtitle: text("counter_subtitle").notNull().default("وكل ثانية بتعدي بنرتبط اكتر اننا سوا"),
  datesTitle: text("dates_title").notNull().default("تواريخ مش هننساها"),
  storyButtonLabel: text("story_button_label").notNull().default("story"),
  footerHandle: text("footer_handle").notNull().default("@our.2027.story"),
  storyUseGallery: integer("story_use_gallery", { mode: "boolean" }).notNull().default(true),
  updatedAt: text("updated_at").notNull(),
});

export const ornaments = sqliteTable("ornaments", {
  id: text("id").primaryKey(),
  imageUrl: text("image_url").notNull(),
  caption: text("caption").notNull().default(""),
  dateLabel: text("date_label").notNull().default(""),
  slotIndex: integer("slot_index").notNull().default(0),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: text("created_at").notNull(),
});

export const polaroids = sqliteTable("polaroids", {
  id: text("id").primaryKey(),
  imageUrl: text("image_url").notNull(),
  caption: text("caption").notNull().default(""),
  dateLabel: text("date_label").notNull().default(""),
  tilt: real("tilt").notNull().default(0),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: text("created_at").notNull(),
});

export const milestones = sqliteTable("milestones", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  dateText: text("date_text").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: text("created_at").notNull(),
});

export const giftTags = sqliteTable("gift_tags", {
  id: text("id").primaryKey(),
  note: text("note").notNull(),
  badge: text("badge").notNull().default("star"), // 'star' | 'holly' | 'none'
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: text("created_at").notNull(),
});

export const storySlides = sqliteTable("story_slides", {
  id: text("id").primaryKey(),
  imageUrl: text("image_url").notNull(),
  caption: text("caption").notNull().default(""),
  dateLabel: text("date_label").notNull().default(""),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: text("created_at").notNull(),
});

export const mediaAssets = sqliteTable("media_assets", {
  id: text("id").primaryKey(),
  mimeType: text("mime_type").notNull(),
  filename: text("filename").notNull(),
  sizeBytes: integer("size_bytes").notNull(),
  dataBase64: text("data_base64").notNull(),
  createdAt: text("created_at").notNull(),
});
