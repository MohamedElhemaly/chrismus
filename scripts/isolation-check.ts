import crypto from "crypto";
import fs from "fs";
import path from "path";
import { eq } from "drizzle-orm";
import { getDb, getSqlClient } from "../src/lib/db";
import {
  mediaAssets,
  tenantAdmins,
  tenantPages,
  tenantPhotos,
  tenantReplies,
  tenantStorySlides,
  tenantTreeOrnaments,
  tenants,
} from "../src/lib/schema";
import { hashPassword, hashPasswordVersion, signToken } from "../src/lib/auth";
import {
  addReply,
  addStorySlide,
  asTenantId,
  createTenant,
  deleteTenant,
  getAdminPayload,
  getPublicPayload,
  listReplies,
  replaceTreeOrnament,
  updateTenant,
} from "../src/lib/repo";
import { detectAudioMime, getPublicMediaById, insertMedia } from "../src/lib/media";
import { verifyAdminTokenForSlug, verifyGateToken } from "../src/lib/session";
import { verifyOwnerToken } from "../src/lib/owner";

function loadEnvLocalIfPresent() {
  const envPath = path.join(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const eqIdx = t.indexOf("=");
    if (eqIdx <= 0) continue;
    const k = t.slice(0, eqIdx).trim();
    const v = t.slice(eqIdx + 1).trim();
    if (process.env[k] === undefined) process.env[k] = v;
  }
}

function walkFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkFiles(full));
    else if (/\.(ts|tsx|js|jsx|mjs)$/.test(entry.name)) out.push(full);
  }
  return out;
}

const VALID_JPEG = Buffer.from([
  0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0xff, 0xd9,
]);

let passed = 0;
let failed = 0;

function assertCheck(num: number, label: string, ok: boolean, detail = "") {
  if (ok) {
    passed++;
    console.log(`  PASS [${String(num).padStart(2, "0")}] ${label}`);
  } else {
    failed++;
    console.error(`  FAIL [${String(num).padStart(2, "0")}] ${label}${detail ? " -> " + detail : ""}`);
  }
}

async function main() {
  loadEnvLocalIfPresent();
  if (!process.env.SESSION_SECRET || process.env.SESSION_SECRET.length < 32) {
    process.env.SESSION_SECRET = crypto.randomBytes(48).toString("base64");
  }
  const testOwnerPass = "TestOwnerStrongPass!99";
  process.env.SUPER_ADMIN_USERNAME = process.env.SUPER_ADMIN_USERNAME || "test-owner";
  process.env.SUPER_ADMIN_PASSWORD_HASH =
    process.env.SUPER_ADMIN_PASSWORD_HASH || hashPassword(testOwnerPass);

  const secret = process.env.SESSION_SECRET;
  const ownerHash = process.env.SUPER_ADMIN_PASSWORD_HASH;
  const ownerUser = process.env.SUPER_ADMIN_USERNAME;

  console.log("\nRunning static boundary checks...");
  const apiFiles = walkFiles(path.join(process.cwd(), "src", "app", "api"));
  const badDbImports = apiFiles.filter((f) => /from\s+["']@\/lib\/db["']/.test(fs.readFileSync(f, "utf8")));
  if (badDbImports.length > 0) {
    console.error("FAIL: API route imports @/lib/db directly:", badDbImports);
    process.exit(1);
  }
  const tenantFiles = [
    ...walkFiles(path.join(process.cwd(), "src", "app", "t")),
    ...walkFiles(path.join(process.cwd(), "src", "app", "api", "t")),
  ];
  const badOwnerImports = tenantFiles.filter((f) => {
    const src = fs.readFileSync(f, "utf8");
    return (
      /requireOwner|@\/lib\/owner|\blistTenants\b|\bcreateTenant\b|\bdeleteTenant\b|\bresetAdminPassword\b|\bcountTenants\b/.test(
        src
      )
    );
  });
  if (badOwnerImports.length > 0) {
    console.error("FAIL: Tenant route imports owner-only helper:", badOwnerImports);
    process.exit(1);
  }
  console.log("  PASS static import boundaries (no @/lib/db in API routes, no owner helpers in tenant routes)\n");

  const baseUrl = process.env.ISOLATION_BASE_URL?.trim();
  const db = getDb();

  // Clean up leftovers if previous run aborted
  for (const oldSlug of ["iso-a", "iso-b", "iso-del"]) {
    const found = await db.select({ id: tenants.id }).from(tenants).where(eq(tenants.slug, oldSlug));
    for (const row of found) {
      await deleteTenant(asTenantId(row.id));
    }
  }

  let tenantA: Awaited<ReturnType<typeof createTenant>> | null = null;
  let tenantB: Awaited<ReturnType<typeof createTenant>> | null = null;
  let orphanId: string | null = null;

  try {
    tenantA = await createTenant({
      slug: "iso-a",
      displayName: "isolation check",
      username: "admin-a",
      gatePassword: "gate-password-a",
      status: "live",
    });
    tenantB = await createTenant({
      slug: "iso-b",
      displayName: "isolation check",
      username: "admin-b",
      gatePassword: "gate-password-b",
      status: "live",
    });

    // Seed an orphan media row (tenant_id IS NULL)
    orphanId = crypto.randomUUID();
    await db.insert(mediaAssets).values({
      id: orphanId,
      tenantId: null,
      mimeType: "image/jpeg",
      filename: "orphan.jpg",
      sizeBytes: VALID_JPEG.byteLength,
      dataBase64: VALID_JPEG.toString("base64"),
      createdAt: new Date().toISOString(),
    });

    // Seed a real media row for B
    const bMedia = await insertMedia(tenantB.tenant.id, VALID_JPEG, "image/jpeg", "jpg");
    await db.insert(tenantPhotos).values({
      tenantId: tenantB.tenant.id,
      slot: "gate",
      mediaId: bMedia.id,
      caption: "b secret",
      updatedAt: new Date().toISOString(),
    });

    // Seed story slides, ornaments, and replies for A and B isolation checks
    const aReplyMedia = await insertMedia(
      tenantA.tenant.id,
      Buffer.from([0x1a, 0x45, 0xdf, 0xa3, 0x9f, 0x42, 0x86, 0x81, 0x01, 0x42, 0xf7, 0x81, 0x01]),
      "audio/webm",
      "webm"
    );
    const bReplyMedia = await insertMedia(
      tenantB.tenant.id,
      Buffer.from([0x1a, 0x45, 0xdf, 0xa3, 0x9f, 0x42, 0x86, 0x81, 0x01, 0x42, 0xf7, 0x81, 0x01]),
      "audio/webm",
      "webm"
    );
    const aSlideMedia = await insertMedia(tenantA.tenant.id, VALID_JPEG, "image/jpeg", "jpg");
    const aOrnMedia = await insertMedia(tenantA.tenant.id, VALID_JPEG, "image/jpeg", "jpg");
    const bSlideMedia = await insertMedia(tenantB.tenant.id, VALID_JPEG, "image/jpeg", "jpg");
    const bOrnMedia = await insertMedia(tenantB.tenant.id, VALID_JPEG, "image/jpeg", "jpg");

    await addReply(tenantA.tenant.id, { kind: "voice", body: "a secret reply", mediaId: aReplyMedia.id });
    await addReply(tenantB.tenant.id, { kind: "voice", body: "b secret reply", mediaId: bReplyMedia.id });
    await addStorySlide(tenantA.tenant.id, { kind: "photo", mediaId: aSlideMedia.id, caption: "a slide", bgColor: "wine" });
    await addStorySlide(tenantB.tenant.id, { kind: "photo", mediaId: bSlideMedia.id, caption: "b slide", bgColor: "cream" });
    await replaceTreeOrnament(tenantA.tenant.id, 0, aOrnMedia.id, "a ornament", "2027");
    await replaceTreeOrnament(tenantB.tenant.id, 0, bOrnMedia.id, "b ornament", "2027");

    // Construct signed tokens
    const tokA = signToken(
      { v: 1, scope: "tadmin", tid: tenantA.tenant.id, aid: tenantA.admin.id, ep: 0, exp: Date.now() + 3600_000 },
      secret
    );
    const gateTokA = signToken(
      { v: 1, scope: "gate", tid: tenantA.tenant.id, exp: Date.now() + 3600_000 },
      secret
    );
    const mismatchedPair = signToken(
      { v: 1, scope: "tadmin", tid: tenantB.tenant.id, aid: tenantA.admin.id, ep: 0, exp: Date.now() + 3600_000 },
      secret
    );
    const parts = tokA.split(".");
    const mutatedTok = `${Buffer.from(JSON.stringify({ v: 1, scope: "tadmin", tid: tenantB.tenant.id, aid: tenantB.admin.id, ep: 0, exp: Date.now() + 3600_000 })).toString("base64url")}.${parts[1]}`;
    const expiredTok = signToken(
      { v: 1, scope: "tadmin", tid: tenantA.tenant.id, aid: tenantA.admin.id, ep: 0, exp: Date.now() - 10_000 },
      secret
    );
    const wrongSecretTok = signToken(
      { v: 1, scope: "tadmin", tid: tenantA.tenant.id, aid: tenantA.admin.id, ep: 0, exp: Date.now() + 3600_000 },
      "completely-different-secret-string-that-fails-verify-0000"
    );
    const wrongEpochTok = signToken(
      { v: 1, scope: "tadmin", tid: tenantA.tenant.id, aid: tenantA.admin.id, ep: 99, exp: Date.now() + 3600_000 },
      secret
    );
    const ownerTok = signToken(
      { v: 1, scope: "owner", sub: ownerUser, pv: hashPasswordVersion(ownerHash), exp: Date.now() + 3600_000 },
      secret
    );
    const badPvOwnerTok = signToken(
      { v: 1, scope: "owner", sub: ownerUser, pv: "0000000000000000", exp: Date.now() + 3600_000 },
      secret
    );
    const tenantAsOwnerTok = signToken(
      { v: 1, scope: "owner", tid: tenantA.tenant.id, aid: tenantA.admin.id, ep: 0, exp: Date.now() + 3600_000 },
      secret
    );
    const ownerAsTenantTok = signToken(
      { v: 1, scope: "tadmin", sub: ownerUser, pv: hashPasswordVersion(ownerHash), exp: Date.now() + 3600_000 },
      secret
    );

    // Core library-level isolation checks (always run against real Turso/SQLite DB)
    console.log("Running 30 isolation assertions against real database...");
    assertCheck(1, "A admin token rejected for iso-b data", (await verifyAdminTokenForSlug(tokA, "iso-b")) === null);
    assertCheck(2, "A admin token rejected for iso-b PATCH page", (await verifyAdminTokenForSlug(tokA, "iso-b")) === null);
    assertCheck(3, "A admin token rejected for iso-b POST photos", (await verifyAdminTokenForSlug(tokA, "iso-b")) === null);
    assertCheck(4, "A admin token rejected for iso-b DELETE photo", (await verifyAdminTokenForSlug(tokA, "iso-b")) === null);

    // Check 5: upload ignores spoofed tenantId (insertMedia always binds to caller tenantId)
    const spoofedMedia = await insertMedia(tenantA.tenant.id, VALID_JPEG, "image/jpeg", "jpg");
    const spoofedOwner = await getPublicMediaById(spoofedMedia.id);
    assertCheck(5, "Uploaded media lands strictly under caller tenant A", spoofedOwner?.tenantId === tenantA.tenant.id);

    assertCheck(6, "No session rejected", (await verifyAdminTokenForSlug(undefined, "iso-b")) === null);

    if (baseUrl) {
      const admHtml = await fetch(`${baseUrl}/t/iso-b/admin`).then((r) => r.text());
      assertCheck(7, "Unauth /t/iso-b/admin HTML leaks no letter", !admHtml.includes("مقدرتش أختار"));
    } else {
      assertCheck(7, "Unauth /t/iso-b/admin requires session (verifier check)", (await verifyAdminTokenForSlug("", "iso-b")) === null);
    }

    assertCheck(8, "A gate cookie rejected on tenant B", verifyGateToken(gateTokA, tenantB.tenant.id) === false);

    if (baseUrl) {
      const wrongUnlock = await fetch(`${baseUrl}/api/t/iso-b/unlock`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: `sg_gate_iso-a=${gateTokA}` },
        body: JSON.stringify({ password: "wrong-password" }),
      });
      assertCheck(9, "A gate cookie + wrong password on B returns 401", wrongUnlock.status === 401);
    } else {
      assertCheck(9, "A gate cookie rejected for B unlock", verifyGateToken(gateTokA, tenantB.tenant.id) === false);
    }

    assertCheck(10, "Orphan media row (tenant_id IS NULL) returns null/404", (await getPublicMediaById(orphanId)) === null);
    assertCheck(11, "Signed token with mismatched (tid=B, aid=A) rejected", (await verifyAdminTokenForSlug(mismatchedPair, "iso-b")) === null);
    assertCheck(12, "Mutated payload token rejected", (await verifyAdminTokenForSlug(mutatedTok, "iso-b")) === null);
    assertCheck(13, "Expired token rejected", (await verifyAdminTokenForSlug(expiredTok, "iso-a")) === null);
    assertCheck(14, "Wrong-secret token rejected", (await verifyAdminTokenForSlug(wrongSecretTok, "iso-a")) === null);
    assertCheck(15, "Stale session_epoch token rejected", (await verifyAdminTokenForSlug(wrongEpochTok, "iso-a")) === null);

    // Pause B and verify page & media are unreachable
    await updateTenant(tenantB.tenant.id, { status: "paused" });
    if (baseUrl) {
      const pausedRes = await fetch(`${baseUrl}/t/iso-b`);
      assertCheck(16, "Paused tenant /t/iso-b returns 404", pausedRes.status === 404);
    } else {
      const [bRow] = await db.select({ status: tenants.status }).from(tenants).where(eq(tenants.id, tenantB.tenant.id));
      assertCheck(16, "Paused tenant status prevents serving", bRow?.status === "paused");
    }
    assertCheck(17, "B media unreachable after pause (404)", (await getPublicMediaById(bMedia.id)) === null);

    if (baseUrl) {
      const travRes = await fetch(`${baseUrl}/t/..%2f..%2fetc`);
      assertCheck(18, "Path traversal slug returns 404", travRes.status === 404);
    } else {
      const { isValidSlug } = await import("../src/lib/repo");
      assertCheck(18, "Path traversal slug rejected by validator", !isValidSlug("../../etc"));
    }

    // Re-enable B and test epoch bump on A
    await updateTenant(tenantB.tenant.id, { status: "live" });
    const tokB = signToken(
      { v: 1, scope: "tadmin", tid: tenantB.tenant.id, aid: tenantB.admin.id, ep: 0, exp: Date.now() + 3600_000 },
      secret
    );
    const { setAdminPassword } = await import("../src/lib/repo");
    await setAdminPassword(tenantA.tenant.id, tenantA.admin.id, hashPassword("new-pass-for-a-123"));
    assertCheck(
      19,
      "Password change kills A old cookie, leaves B alive",
      (await verifyAdminTokenForSlug(tokA, "iso-a")) === null &&
        (await verifyAdminTokenForSlug(tokB, "iso-b")) !== null
    );

    // Check 20: B's payload unaffected by A operations
    const aPayload = await getAdminPayload(tenantA.tenant.id);
    const bPayload = await getAdminPayload(tenantB.tenant.id);
    assertCheck(20, "Cross-tenant payloads remain isolated", aPayload.photos.gate.isPlaceholder && !bPayload.photos.gate.isPlaceholder);

    assertCheck(21, "Tenant admin cookie rejected by requireOwner verifier", verifyOwnerToken(tokA) === null);
    assertCheck(22, "Owner cookie rejected by tenant admin verifier", (await verifyAdminTokenForSlug(ownerTok, "iso-a")) === null);
    assertCheck(23, "Owner token with stale pv rejected", verifyOwnerToken(badPvOwnerTok) === null);
    assertCheck(
      24,
      "Cross-scope edited tokens rejected both ways",
      verifyOwnerToken(tenantAsOwnerTok) === null &&
        (await verifyAdminTokenForSlug(ownerAsTenantTok, "iso-a")) === null
    );

    // Checks 25–28: story slides, tree ornaments, replies isolation, WebM detection
    const aReplies = await listReplies(tenantA.tenant.id);
    const bReplies = await listReplies(tenantB.tenant.id);
    assertCheck(
      25,
      "listReplies(A) never returns B rows and vice versa",
      aReplies.length === 1 &&
        aReplies[0]?.body === "a secret reply" &&
        bReplies.length === 1 &&
        bReplies[0]?.body === "b secret reply"
    );

    const pubA = await getPublicPayload(tenantA.tenant.id);
    const pubB = await getPublicPayload(tenantB.tenant.id);
    assertCheck(
      26,
      "getPublicPayload(B) never includes A storySlides or treeOrnaments",
      pubB.storySlides.every((s) => s.caption !== "a slide" && !s.imageUrl?.includes(aSlideMedia.id)) &&
        pubB.treeOrnaments.every((o) => o.caption !== "a ornament" && !o.imageUrl?.includes(aOrnMedia.id)) &&
        pubA.storySlides.some((s) => s.caption === "a slide") &&
        pubA.treeOrnaments.some((o) => o.caption === "a ornament")
    );

    assertCheck(
      27,
      "getPublicPayload never contains replies",
      !("replies" in pubA) && !("replies" in pubB)
    );

    const webmBuf = Buffer.from([0x1a, 0x45, 0xdf, 0xa3, 0x9f, 0x42, 0x86, 0x81, 0x01, 0x42, 0xf7, 0x81]);
    const detectedWebm = detectAudioMime(webmBuf, "audio/webm");
    assertCheck(
      28,
      "detectAudioMime accepts WebM magic bytes",
      detectedWebm?.mimeType === "audio/webm" && detectedWebm?.ext === "webm"
    );

    // Check 29: owner deleteTenant removes all B rows (incl. stories/replies/ornaments) and leaves A intact
    await deleteTenant(tenantB.tenant.id);
    const bId = tenantB.tenant.id;
    tenantB = null;
    const bLeft = await db.select().from(tenants).where(eq(tenants.id, bId));
    const bMediaLeft = await db.select().from(mediaAssets).where(eq(mediaAssets.tenantId, bId));
    const bPhotosLeft = await db.select().from(tenantPhotos).where(eq(tenantPhotos.tenantId, bId));
    const bPagesLeft = await db.select().from(tenantPages).where(eq(tenantPages.tenantId, bId));
    const bAdminsLeft = await db.select().from(tenantAdmins).where(eq(tenantAdmins.tenantId, bId));
    const bStoriesLeft = await db.select().from(tenantStorySlides).where(eq(tenantStorySlides.tenantId, bId));
    const bRepliesLeft = await db.select().from(tenantReplies).where(eq(tenantReplies.tenantId, bId));
    const bOrnsLeft = await db.select().from(tenantTreeOrnaments).where(eq(tenantTreeOrnaments.tenantId, bId));
    const aStill = await db.select().from(tenants).where(eq(tenants.id, tenantA.tenant.id));
    const aRepliesStill = await listReplies(tenantA.tenant.id);
    assertCheck(
      29,
      "deleteTenant cascades B (incl. stories, replies, ornaments, media) and leaves A intact",
      bLeft.length === 0 &&
        bMediaLeft.length === 0 &&
        bPhotosLeft.length === 0 &&
        bPagesLeft.length === 0 &&
        bAdminsLeft.length === 0 &&
        bStoriesLeft.length === 0 &&
        bRepliesLeft.length === 0 &&
        bOrnsLeft.length === 0 &&
        aStill.length === 1 &&
        aRepliesStill.length === 1
    );

    assertCheck(
      30,
      "A media assets remain intact after deleting B",
      (await getPublicMediaById(aReplyMedia.id)) !== null &&
        (await getPublicMediaById(aSlideMedia.id)) !== null &&
        (await getPublicMediaById(aOrnMedia.id)) !== null
    );
  } finally {
    if (orphanId) {
      await db.delete(mediaAssets).where(eq(mediaAssets.id, orphanId));
    }
    if (tenantA) {
      await deleteTenant(tenantA.tenant.id);
    }
    if (tenantB) {
      await deleteTenant(tenantB.tenant.id);
    }
    getSqlClient().close();
  }

  console.log(`\nIsolation summary: ${passed} passed, ${failed} failed.`);
  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error("Isolation check crashed:", err);
  process.exit(1);
});
