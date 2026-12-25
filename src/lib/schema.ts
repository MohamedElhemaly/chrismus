import {
  sqliteTable,
  text,
  integer,
  primaryKey,
  uniqueIndex,
  index,
} from "drizzle-orm/sqlite-core";

export const tenants = sqliteTable("tenants", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  displayName: text("display_name").notNull(),
  status: text("status").notNull().default("draft"), // 'draft' | 'live' | 'paused'
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const tenantAdmins = sqliteTable(
  "tenant_admins",
  {
    id: text("id").primaryKey(),
    tenantId: text("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    username: text("username").notNull(),
    passwordHash: text("password_hash").notNull(),
    sessionEpoch: integer("session_epoch").notNull().default(0),
    failedCount: integer("failed_count").notNull().default(0),
    lockedUntil: text("locked_until"),
    lastLoginAt: text("last_login_at"),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [uniqueIndex("idx_admin_login").on(table.tenantId, table.username)]
);

export const tenantPages = sqliteTable("tenant_pages", {
  tenantId: text("tenant_id")
    .primaryKey()
    .references(() => tenants.id, { onDelete: "cascade" }),
  gatePasswordHash: text("gate_password_hash").notNull(),
  gateHint: text("gate_hint").notNull().default(""),
  yearText: text("year_text").notNull().default("2027"),
  heroTitle: text("hero_title").notNull().default("happy new year"),
  heroSubtitle: text("hero_subtitle").notNull().default(""),
  fromName: text("from_name").notNull().default(""),
  toName: text("to_name").notNull().default(""),
  togetherSince: text("together_since").notNull(),
  letterTitle: text("letter_title").notNull().default("A letter for you"),
  letterBody: text("letter_body").notNull().default(""),
  treeTitle: text("tree_title").notNull().default("زيّني شجرتنا"),
  treeSubtitle: text("tree_subtitle").notNull().default(""),
  counterTitle: text("counter_title").notNull().default("بقانا سوا"),
  counterSubtitle: text("counter_subtitle").notNull().default(""),
  datesTitle: text("dates_title").notNull().default("تواريخ مش هنساها"),
  datesJson: text("dates_json").notNull().default("[]"),
  tagsJson: text("tags_json").notNull().default("[]"),
  voiceUrl: text("voice_url"),
  musicUrl: text("music_url"),
  counterTargetAt: text("counter_target_at"),
  counterTargetLabel: text("counter_target_label").notNull().default(""),
  closingTitle: text("closing_title").notNull().default(""),
  closingBody: text("closing_body").notNull().default(""),
  messagesJson: text("messages_json").notNull().default("[]"),
  reasonsJson: text("reasons_json").notNull().default("[]"),
  lyricsJson: text("lyrics_json").notNull().default("[]"),
  updatedAt: text("updated_at").notNull(),
});

export const tenantPhotos = sqliteTable(
  "tenant_photos",
  {
    tenantId: text("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    slot: text("slot").notNull(), // 'gate' | 'polaroid_a' | 'polaroid_b' | 'tree_1' | 'tree_2'
    mediaId: text("media_id").notNull(),
    caption: text("caption").notNull().default(""),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [primaryKey({ columns: [table.tenantId, table.slot] })]
);

export const tenantStorySlides = sqliteTable(
  "tenant_story_slides",
  {
    id: text("id").primaryKey(),
    tenantId: text("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    position: integer("position").notNull().default(0),
    kind: text("kind").notNull().default("photo"),
    mediaId: text("media_id"),
    caption: text("caption").notNull().default(""),
    bgColor: text("bg_color").notNull().default("wine"),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [index("idx_story_tenant").on(table.tenantId, table.position)]
);

export const tenantReplies = sqliteTable(
  "tenant_replies",
  {
    id: text("id").primaryKey(),
    tenantId: text("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    kind: text("kind").notNull().default("text"),
    body: text("body").notNull().default(""),
    mediaId: text("media_id"),
    createdAt: text("created_at").notNull(),
    readAt: text("read_at"),
  },
  (table) => [index("idx_replies_tenant").on(table.tenantId, table.createdAt)]
);

export const tenantTreeOrnaments = sqliteTable(
  "tenant_tree_ornaments",
  {
    tenantId: text("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    mediaId: text("media_id"),
    caption: text("caption").notNull().default(""),
    dateLabel: text("date_label").notNull().default(""),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [primaryKey({ columns: [table.tenantId, table.position] })]
);

export const mediaAssets = sqliteTable(
  "media_assets",
  {
    id: text("id").primaryKey(),
    tenantId: text("tenant_id"),
    mimeType: text("mime_type").notNull(),
    filename: text("filename").notNull(),
    sizeBytes: integer("size_bytes").notNull(),
    dataBase64: text("data_base64").notNull(),
    createdAt: text("created_at").notNull(),
  },
  (table) => [index("idx_media_tenant").on(table.tenantId)]
);

export const rateLimits = sqliteTable("rate_limits", {
  key: text("key").primaryKey(),
  windowStart: text("window_start").notNull(),
  count: integer("count").notNull().default(0),
});
