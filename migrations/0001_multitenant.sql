-- Multi-tenant schema for «شجرتنا» (libSQL / SQLite dialect)
-- Legacy single-tenant tables are intentionally left untouched for one release.

CREATE TABLE IF NOT EXISTS tenants (
  id            TEXT PRIMARY KEY,
  slug          TEXT NOT NULL UNIQUE,
  display_name  TEXT NOT NULL,
  status        TEXT NOT NULL DEFAULT 'draft',
  created_at    TEXT NOT NULL,
  updated_at    TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS tenant_admins (
  id            TEXT PRIMARY KEY,
  tenant_id     TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  username      TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  session_epoch INTEGER NOT NULL DEFAULT 0,
  failed_count  INTEGER NOT NULL DEFAULT 0,
  locked_until  TEXT,
  last_login_at TEXT,
  created_at    TEXT NOT NULL,
  updated_at    TEXT NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_admin_login ON tenant_admins(tenant_id, username);

CREATE TABLE IF NOT EXISTS tenant_pages (
  tenant_id            TEXT PRIMARY KEY REFERENCES tenants(id) ON DELETE CASCADE,
  gate_password_hash   TEXT NOT NULL,
  gate_hint            TEXT NOT NULL DEFAULT '',
  year_text            TEXT NOT NULL DEFAULT '2027',
  hero_title           TEXT NOT NULL DEFAULT 'happy new year',
  hero_subtitle        TEXT NOT NULL DEFAULT '',
  from_name            TEXT NOT NULL DEFAULT '',
  to_name              TEXT NOT NULL DEFAULT '',
  together_since       TEXT NOT NULL,
  letter_title         TEXT NOT NULL DEFAULT 'A letter for you',
  letter_body          TEXT NOT NULL DEFAULT '',
  tree_title           TEXT NOT NULL DEFAULT 'زيّني شجرتنا',
  tree_subtitle        TEXT NOT NULL DEFAULT '',
  counter_title        TEXT NOT NULL DEFAULT 'بقانا سوا',
  counter_subtitle     TEXT NOT NULL DEFAULT '',
  dates_title          TEXT NOT NULL DEFAULT 'تواريخ مش هنساها',
  dates_json           TEXT NOT NULL DEFAULT '[]',
  tags_json            TEXT NOT NULL DEFAULT '[]',
  voice_url            TEXT,
  music_url            TEXT,
  counter_target_at    TEXT,
  counter_target_label TEXT NOT NULL DEFAULT '',
  closing_title        TEXT NOT NULL DEFAULT '',
  closing_body         TEXT NOT NULL DEFAULT '',
  messages_json        TEXT NOT NULL DEFAULT '[]',
  reasons_json         TEXT NOT NULL DEFAULT '[]',
  lyrics_json          TEXT NOT NULL DEFAULT '[]',
  updated_at           TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS tenant_photos (
  tenant_id  TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  slot       TEXT NOT NULL,
  media_id   TEXT NOT NULL,
  caption    TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL,
  PRIMARY KEY (tenant_id, slot)
);

CREATE TABLE IF NOT EXISTS tenant_story_slides (
  id         TEXT PRIMARY KEY,
  tenant_id  TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  position   INTEGER NOT NULL DEFAULT 0,
  kind       TEXT NOT NULL DEFAULT 'photo',
  media_id   TEXT,
  caption    TEXT NOT NULL DEFAULT '',
  bg_color   TEXT NOT NULL DEFAULT 'wine',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_story_tenant ON tenant_story_slides(tenant_id, position);

CREATE TABLE IF NOT EXISTS tenant_replies (
  id         TEXT PRIMARY KEY,
  tenant_id  TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  kind       TEXT NOT NULL DEFAULT 'text',
  body       TEXT NOT NULL DEFAULT '',
  media_id   TEXT,
  created_at TEXT NOT NULL,
  read_at    TEXT
);
CREATE INDEX IF NOT EXISTS idx_replies_tenant ON tenant_replies(tenant_id, created_at);

CREATE TABLE IF NOT EXISTS tenant_tree_ornaments (
  tenant_id  TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  position   INTEGER NOT NULL,
  media_id   TEXT,
  caption    TEXT NOT NULL DEFAULT '',
  date_label TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL,
  PRIMARY KEY (tenant_id, position)
);

CREATE TABLE IF NOT EXISTS media_assets (
  id          TEXT PRIMARY KEY,
  tenant_id   TEXT,
  mime_type   TEXT NOT NULL,
  filename    TEXT NOT NULL,
  size_bytes  INTEGER NOT NULL,
  data_base64 TEXT NOT NULL,
  created_at  TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_media_tenant ON media_assets(tenant_id);

CREATE TABLE IF NOT EXISTS rate_limits (
  key          TEXT PRIMARY KEY,
  window_start TEXT NOT NULL,
  count        INTEGER NOT NULL DEFAULT 0
);
