import fs from "fs";
import path from "path";
import { createTenant } from "../src/lib/repo";
import { getSqlClient } from "../src/lib/db";

function loadEnvLocalIfPresent() {
  const envPath = path.join(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const eq = t.indexOf("=");
    if (eq <= 0) continue;
    const k = t.slice(0, eq).trim();
    const v = t.slice(eq + 1).trim();
    if (process.env[k] === undefined) process.env[k] = v;
  }
}

function getArg(name: string): string | undefined {
  const prefix = `--${name}=`;
  const hit = process.argv.slice(2).find((a) => a.startsWith(prefix));
  return hit ? hit.slice(prefix.length) : undefined;
}

async function main() {
  loadEnvLocalIfPresent();
  const slug = getArg("slug");
  const displayName = getArg("name");
  const username = getArg("username");
  const password = getArg("password");
  const gatePassword = getArg("gate");

  if (!slug || !displayName || !username) {
    console.error(
      'Usage: npm run tenant:create -- --slug=sara --name="سارة" --username=sara [--password=...] [--gate=2027]'
    );
    process.exit(1);
  }

  const res = await createTenant({
    slug,
    displayName,
    username,
    password,
    gatePassword,
    withReadyContent: true,
    status: "live",
  });

  const base = (process.env.NEXT_PUBLIC_SITE_URL?.trim() || "http://localhost:3000").replace(
    /\/$/,
    ""
  );
  console.log("\nTenant created:");
  console.log(`  Public URL : ${base}/t/${res.tenant.slug}`);
  console.log(`  Admin URL  : ${base}/t/${res.tenant.slug}/admin`);
  console.log(`  Username   : ${res.admin.username}`);
  console.log(`  Password   : ${res.password}`);
  console.log(`  Change later from ${base}/t/${res.tenant.slug}/admin -> الأمان\n`);

  getSqlClient().close();
}

main().catch((err) => {
  console.error("Failed to create tenant:", err instanceof Error ? err.message : err);
  process.exit(1);
});
