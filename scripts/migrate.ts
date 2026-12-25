import fs from "fs";
import path from "path";
import { createClient } from "@libsql/client";

function loadEnvLocalIfPresent() {
  const envPath = path.join(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (process.env[key] === undefined) {
      process.env[key] = val;
    }
  }
}

function resolveUrl(): string {
  const envUrl = process.env.TURSO_DATABASE_URL?.trim();
  if (envUrl) return envUrl;
  if (process.env.NODE_ENV === "production") {
    throw new Error("TURSO_DATABASE_URL is not set. Refusing to migrate without a database URL.");
  }
  const dataDir = path.join(process.cwd(), "data");
  if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
  console.warn("[migrate] TURSO_DATABASE_URL not set; using local file:./data/gift.db");
  return `file:${path.join(dataDir, "gift.db").replace(/\\/g, "/")}`;
}

async function main() {
  loadEnvLocalIfPresent();
  const url = resolveUrl();
  const authToken = process.env.TURSO_AUTH_TOKEN?.trim() || undefined;
  const client = createClient({ url, authToken });

  const sqlPath = path.join(process.cwd(), "migrations", "0001_multitenant.sql");
  const rawSql = fs.readFileSync(sqlPath, "utf8");

  // Strip SQL comments and split into statements cleanly
  const cleaned = rawSql
    .split(/\r?\n/)
    .map((line) => (line.trim().startsWith("--") ? "" : line))
    .join("\n");

  const statements = cleaned
    .split(";")
    .map((s) => s.trim())
    .filter(Boolean);

  // Check if media_assets already exists BEFORE creating index on tenant_id
  const mediaTableCheck = await client.execute(
    "SELECT name FROM sqlite_master WHERE type='table' AND name='media_assets'"
  );
  if (mediaTableCheck.rows.length > 0) {
    const info = await client.execute("PRAGMA table_info(media_assets)");
    const hasTenantId = info.rows.some((r) => String(r.name) === "tenant_id");
    if (!hasTenantId) {
      await client.execute("ALTER TABLE media_assets ADD COLUMN tenant_id TEXT");
      console.log("Added tenant_id column to existing media_assets table.");
    }
  }

  for (const stmt of statements) {
    await client.execute(stmt);
  }

  // Existing databases predate these columns; CREATE TABLE IF NOT EXISTS is a no-op for them.
  async function ensureColumn(table: string, column: string, ddl: string) {
    const info = await client.execute(`PRAGMA table_info(${table})`);
    const has = info.rows.some((r) => String(r.name) === column);
    if (has) return;
    await client.execute(`ALTER TABLE ${table} ADD COLUMN ${ddl}`);
    console.log(`Added ${table}.${column}.`);
  }

  await ensureColumn("tenant_pages", "counter_target_at", "counter_target_at TEXT");
  await ensureColumn("tenant_pages", "counter_target_label", "counter_target_label TEXT NOT NULL DEFAULT ''");
  await ensureColumn("tenant_pages", "closing_title", "closing_title TEXT NOT NULL DEFAULT ''");
  await ensureColumn("tenant_pages", "closing_body", "closing_body TEXT NOT NULL DEFAULT ''");
  await ensureColumn("tenant_pages", "messages_json", "messages_json TEXT NOT NULL DEFAULT '[]'");
  await ensureColumn("tenant_pages", "reasons_json", "reasons_json TEXT NOT NULL DEFAULT '[]'");
  await ensureColumn("tenant_pages", "lyrics_json", "lyrics_json TEXT NOT NULL DEFAULT '[]'");

  // Ensure foreign_keys is on for inspection reporting
  const tables = [
    "tenants",
    "tenant_admins",
    "tenant_pages",
    "tenant_photos",
    "tenant_story_slides",
    "tenant_replies",
    "tenant_tree_ornaments",
    "media_assets",
    "rate_limits",
  ];
  console.log("\nMigration complete. Table row counts:");
  for (const table of tables) {
    const res = await client.execute(`SELECT COUNT(*) AS c FROM ${table}`);
    console.log(`  ${table.padEnd(16)} ${String(res.rows[0]?.c ?? 0)}`);
  }

  // Report orphan legacy media rows if any
  const orphans = await client.execute(
    "SELECT COUNT(*) AS c FROM media_assets WHERE tenant_id IS NULL"
  );
  const orphanCount = Number(orphans.rows[0]?.c ?? 0);
  if (orphanCount > 0) {
    console.log(`  (legacy orphan media rows with tenant_id IS NULL: ${orphanCount})`);
  }

  client.close();
}

main().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
