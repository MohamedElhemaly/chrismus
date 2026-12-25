import fs from "fs";
import path from "path";
import { createClient, type Client } from "@libsql/client";
import { drizzle, type LibSQLDatabase } from "drizzle-orm/libsql";
import * as schema from "./schema";

function resolveDatabaseUrl(): string {
  const url = process.env.TURSO_DATABASE_URL?.trim();
  if (url) return url;
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "TURSO_DATABASE_URL is not set. Refusing to start with a throwaway database."
    );
  }
  const dataDir = path.join(process.cwd(), "data");
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  console.warn(
    "[db] TURSO_DATABASE_URL is not set; using local file:./data/gift.db (development only)."
  );
  return `file:${path.join(dataDir, "gift.db").replace(/\\/g, "/")}`;
}

type DbHolder = {
  client: Client;
  db: LibSQLDatabase<typeof schema>;
};

const globalForDb = globalThis as unknown as {
  __sgDbHolder?: DbHolder;
};

function getHolder(): DbHolder {
  if (!globalForDb.__sgDbHolder) {
    const url = resolveDatabaseUrl();
    const authToken = process.env.TURSO_AUTH_TOKEN?.trim() || undefined;
    const client = createClient({ url, authToken });
    const db = drizzle(client, { schema });
    globalForDb.__sgDbHolder = { client, db };
  }
  return globalForDb.__sgDbHolder;
}

export function getDb(): LibSQLDatabase<typeof schema> {
  return getHolder().db;
}

export function getSqlClient(): Client {
  return getHolder().client;
}

export { schema };
