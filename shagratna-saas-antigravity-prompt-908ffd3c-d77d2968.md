# CONVERSION BRIEF: «شجرتنا» from a single gift page to a multi-tenant SaaS

You are converting an existing Next.js project. You are not starting a new one, and you are not redesigning the page. Read §0 and §1 fully before writing any code, then build in the order of §13.

**Hard rules**

- The public page must look and behave exactly like `shagaratna/index.html`. This brief changes where the content comes from, not what the page looks like. Every timing in Appendix B stays.
- One deployment, one database, many tenants. Isolation is enforced in one layer (§6), not by convention in each route.
- A tenant id never comes from a request. It comes from the session (admin) or from the URL slug resolved to a tenant row on the server (public). §4 states what a wrong implementation leaks.
- One new surface and only one: the clients panel in §10, his alone. No public signup, no public directory, no email, no billing, no plans.
- Arabic (Egyptian colloquial) for everything a person sees: the public page, the admin, every error message. English for code, comments, env vars and this brief.
- `next` is **16.5.3**: route `params` is a Promise (`{ params: Promise<{ slug: string }> }`), `cookies()` and `headers()` are async. Await all of them. Do not write Next 14 style code.
- No build step beyond `next build`. No new runtime dependencies except what is listed in §11 (`@vercel/blob` is already installed).

---

## 0. What exists today

```
package.json                      zeko-christmas-gift, next 16.5.3, react 19.3.1,
                                  drizzle-orm 0.45.4, @libsql/client 0.18, zod 4.6.7,
                                  framer-motion 15, lucide-react, tailwind 4.3.3
drizzle.config.ts                 dialect "turso", url = TURSO_DATABASE_URL || file:./data/gift.db
next.config.ts                    serverExternalPackages: ["@libsql/client","libsql"], images.unoptimized
.env.example                      TURSO_DATABASE_URL, TURSO_AUTH_TOKEN, ADMIN_USERNAME,
                                  ADMIN_PASSWORD, SESSION_SECRET, DEFAULT_PUBLIC_PASSWORD,
                                  BLOB_READ_WRITE_TOKEN, CLOUDINARY_*

src/app/layout.tsx                <html lang="ar" dir="ltr">, next/font/google Cairo + Playfair + Marhey
src/app/page.tsx                  server component, force-dynamic, renders the OLD design (GiftExperience)
src/app/admin/page.tsx            server component, renders AdminDashboard
src/app/globals.css               151 lines, Tailwind 4 theme tokens

src/db/schema.ts                  7 tables, none of them tenant-aware
src/db/index.ts                   connection + lazy DDL + lazy demo seed
src/db/seed-data.ts               demo content (one couple, Arabic letter, 5 memory photos)
src/db/seed.ts                    npm run db:seed

src/lib/auth.ts                   scrypt hashes, HMAC-signed cookies, env-based admin credentials
src/lib/data.ts                   getGiftContent() reads every row of every table
src/lib/storage.ts                vercel-blob -> cloudinary -> database (base64 in media_assets)
src/lib/types.ts                  PublicSettings, OrnamentItem, PolaroidItem, ...
src/lib/format.ts                 Arabic-Indic digits, elapsed breakdown, isValidAssetUrl
src/lib/client-upload.ts          browser-side image compression (1400px, JPEG 0.84) then POST

src/app/api/gift/route.ts         GET public payload (content only when unlocked)
src/app/api/unlock/route.ts       POST password -> gate cookie
src/app/api/media/[id]/route.ts   GET any media row by id, public, immutable 1-year cache
src/app/api/admin/login/route.ts  POST env credentials -> admin cookie
src/app/api/admin/logout/route.ts
src/app/api/admin/data/route.ts   GET everything
src/app/api/admin/settings/route.ts   PATCH site_settings WHERE id = 1
src/app/api/admin/upload/route.ts     POST file, trusts file.type, 4.2 MB cap
src/app/api/admin/items/[collection]/route.ts        POST create, PATCH reorder
src/app/api/admin/items/[collection]/[id]/route.ts   PATCH, DELETE by id

src/components/festive/*          the OLD design (GiftExperience, InteractiveTree, ...)
src/components/admin/AdminDashboard.tsx   1,409 lines, tabs, CRUD, uploads
src/components/admin/AdminLogin.tsx

shagaratna/index.html             97,614 bytes: the NEW design, one page, seven beats.
                                  <style> lines 8-1675, seven <section class="beat">,
                                  <script> lines 1975-2946, CONFIG at line 1977,
                                  gate check `val === CONFIG.password` at line 2224,
                                  48 elements addressed by getElementById,
                                  <audio src="audio/music.mp3"> and "audio/voice.mp3" at lines 1685-1686
shagaratna/assets/tree.png        1,475,654 bytes
shagaratna/assets/bouquet.png     19,238 bytes
shagaratna/assets/photos/p1..p5.jpg
shagaratna/fonts/*.woff2          8 files: playfair 400/700, great-vibes, cairo 400/700/800,
                                  amiri-400-italic, vt323
public/demo/*                     couple-hero.jpg, holiday-melody.wav, memory-1..5.jpg (stock)
```

### The six facts that make it single-tenant, and that you are here to remove

1. **One site, hardcoded.** `site_settings` has an integer primary key fixed at `1`; `getRawSettingsRow()` reads `WHERE id = 1`; `PATCH /api/admin/settings` writes `WHERE id = 1`. `ornaments`, `polaroids`, `milestones`, `gift_tags`, `story_slides`, `media_assets` have no tenant column and `getGiftContent()` selects all rows of each table.
2. **One admin for the whole deployment.** `src/lib/auth.ts` compares the posted username and password against `ADMIN_USERNAME` / `ADMIN_PASSWORD` from the environment, and the admin cookie's `sub` is that same env username. There is no user table, no per-client credential, and no way to give a client access without giving them yours.
3. **The database is thrown away on every cold start.** `resolveDatabaseUrl()` in `src/db/index.ts` falls back to `file:${os.tmpdir()}/gift.db` whenever `VERCEL === "1"`. `ensureDbReady()` then recreates the schema and re-seeds the demo content whenever `site_settings` is empty. With no `TURSO_DATABASE_URL` set, every client edit and every uploaded photo dies with the instance.
4. **The new design is not part of the app.** `shagaratna/` sits at the repo root. Next serves `public/` and `src/app/`, so nothing under `shagaratna/` is reachable at any URL. That is why the deployed link still shows the old gate.
5. **The gate password ships inside the page.** `CONFIG.password` is compared in the browser at line 2224. Anyone who opens view-source has the password and the whole letter.
6. **Media is global and unauthenticated.** `GET /api/media/[id]` looks a row up by id alone, serves it with `Cache-Control: public, max-age=31536000, immutable`, and never checks who owns it or whether that tenant is published.

---

## 1. The target in one line

One Next.js app where every client owns a slug, so:

- `https://<domain>/t/<slug>` is their page, built from their own row in the database.
- `https://<domain>/t/<slug>/admin` is their editor, reachable only with their own username and password, and able to read and write only their own row.
- `https://<domain>/` shows no tenant list. With `DEFAULT_TENANT_SLUG` set it redirects there; otherwise it shows a small card that says the link is incomplete.

Adding a client is one screen behind his own login (§10). There is no public signup and no public directory: the only list of clients is that panel, and only he can open it.

---

## 2. Output

```
migrations/0001_multitenant.sql          the target schema, for reference and for review
scripts/migrate.ts                       npm run db:migrate        idempotent, applies the schema
scripts/tenant-create.ts                 npm run tenant:create     creates one tenant
scripts/isolation-check.ts               npm run check:isolation   25 checks, all must fail
scripts/sadmin-hash.ts                   npm run sadmin:hash       prints the owner password hash

src/lib/db.ts                            connection only; no DDL, no seeding, no /tmp
src/lib/schema.ts                        drizzle tables (replaces src/db/schema.ts)
src/lib/repo.ts                          EVERY query. Takes TenantId as the first argument.
src/lib/media.ts                         upload, store, read one asset for one tenant
src/lib/session.ts                       admin session, gate session, resolveAdminTenant()
src/lib/auth.ts                          keep: hashPassword, verifyPassword, safeCompareStrings
src/lib/rate-limit.ts                    DB-backed attempt counter
src/lib/types.ts                         TenantPage, TenantPhoto, PublicPayload, AdminPayload
src/lib/copy.ts                          every Arabic string the admin shows, in one file

src/app/layout.tsx                       lang="ar" dir="rtl", local fonts, no next/font/google
src/app/page.tsx                         root: redirect to DEFAULT_TENANT_SLUG or "link incomplete"
src/app/not-found.tsx

src/app/t/[slug]/page.tsx                server: resolve tenant, read gate cookie, render experience
src/app/t/[slug]/experience/ShagratnaExperience.tsx   client: gate + the seven beats
src/app/t/[slug]/experience/beats.ts     initBeats(root, cfg): () => void  (the ported script)
src/app/t/[slug]/experience/shagratna.css            the ported stylesheet, scoped under #sg-root

src/app/t/[slug]/admin/page.tsx          server: session must match slug, else notFound()
src/app/t/[slug]/admin/AdminShell.tsx    client: tabs, forms, uploads
src/app/t/[slug]/admin/AdminLogin.tsx    client: the login card

src/app/owner/page.tsx                   server: requireOwner(), then the clients table
src/app/owner/login/page.tsx             the owner login card
src/app/owner/ClientsTable.tsx           client: table, create form, manage actions
src/lib/owner.ts                         requireOwner(), owner session, owner cookie

src/app/api/owner/login/route.ts         POST owner login
src/app/api/owner/logout/route.ts        POST
src/app/api/owner/tenants/route.ts       GET list, POST create
src/app/api/owner/tenants/[id]/route.ts  PATCH rename/reslug/status, DELETE
src/app/api/owner/tenants/[id]/password/route.ts   POST reset a client password

src/app/api/t/[slug]/unlock/route.ts     POST gate password
src/app/api/t/[slug]/admin/login/route.ts
src/app/api/t/[slug]/admin/logout/route.ts
src/app/api/t/[slug]/admin/data/route.ts          GET
src/app/api/t/[slug]/admin/page/route.ts          PATCH (text fields)
src/app/api/t/[slug]/admin/photos/route.ts        POST upload+replace, DELETE by slot
src/app/api/t/[slug]/admin/password/route.ts      PATCH (change own password)
src/app/api/media/[id]/route.ts                   GET, tenant-checked

public/fonts/*.woff2                      moved from shagaratna/fonts
public/assets/tree.png, bouquet.png       moved from shagaratna/assets (shared design art, not client data)
public/demo/p1..p5.jpg                    moved from shagaratna/assets/photos (placeholders for empty slots)

docs/shagratna-original.html              the untouched source of the port, for reference only
```

Delete after the port: `shagaratna/` (the folder), `src/components/festive/`, `src/app/api/gift/`, `src/app/api/unlock/`, `src/app/api/admin/` (all of it), `src/db/`, `src/lib/data.ts`, `src/lib/storage.ts`, and the old `src/components/admin/`. Nothing may import them. Keep `src/lib/format.ts` (the admin needs `toLocalDatetimeInputValue` and the Arabic-Indic digits) and keep `src/lib/client-upload.ts` with one change: it now POSTs to `/api/t/[slug]/admin/photos`.

---

## 3. Data model

Write this as `migrations/0001_multitenant.sql` and apply the same statements from `scripts/migrate.ts`. SQLite dialect (libsql).

```sql
CREATE TABLE IF NOT EXISTS tenants (
  id            TEXT PRIMARY KEY,
  slug          TEXT NOT NULL UNIQUE,
  display_name  TEXT NOT NULL,
  status        TEXT NOT NULL DEFAULT 'draft',   -- 'draft' | 'live' | 'paused'
  created_at    TEXT NOT NULL,
  updated_at    TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS tenant_admins (
  id            TEXT PRIMARY KEY,
  tenant_id     TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  username      TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  session_epoch INTEGER NOT NULL DEFAULT 0,      -- bump to kill every session of this admin
  failed_count  INTEGER NOT NULL DEFAULT 0,
  locked_until  TEXT,
  last_login_at TEXT,
  created_at    TEXT NOT NULL,
  updated_at    TEXT NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_admin_login ON tenant_admins(tenant_id, username);

CREATE TABLE IF NOT EXISTS tenant_pages (
  tenant_id         TEXT PRIMARY KEY REFERENCES tenants(id) ON DELETE CASCADE,
  gate_password_hash TEXT NOT NULL,
  gate_hint         TEXT NOT NULL DEFAULT '',
  year_text         TEXT NOT NULL DEFAULT '2027',
  hero_title        TEXT NOT NULL DEFAULT 'happy new year',
  hero_subtitle     TEXT NOT NULL DEFAULT '',
  from_name         TEXT NOT NULL DEFAULT '',
  to_name           TEXT NOT NULL DEFAULT '',
  together_since    TEXT NOT NULL,
  letter_title      TEXT NOT NULL DEFAULT 'A letter for you',
  letter_body       TEXT NOT NULL DEFAULT '',     -- paragraphs separated by a blank line
  tree_title        TEXT NOT NULL DEFAULT 'زيّني شجرتنا',
  tree_subtitle     TEXT NOT NULL DEFAULT '',
  counter_title     TEXT NOT NULL DEFAULT 'بقانا سوا',
  counter_subtitle  TEXT NOT NULL DEFAULT '',
  dates_title       TEXT NOT NULL DEFAULT 'تواريخ مش هنساها',
  dates_json        TEXT NOT NULL DEFAULT '[]',   -- [{"title":"...","date":"..."}] max 3
  tags_json         TEXT NOT NULL DEFAULT '[]',   -- ["..."] max 5
  voice_url         TEXT,
  music_url         TEXT,
  updated_at        TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS tenant_photos (
  tenant_id  TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  slot       TEXT NOT NULL,        -- 'gate' | 'polaroid_a' | 'polaroid_b' | 'tree_1' | 'tree_2'
  media_id   TEXT NOT NULL,        -- a media_assets id that belongs to this tenant; no row for a slot means the page shows the demo placeholder
  caption    TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL,
  PRIMARY KEY (tenant_id, slot)
);

CREATE TABLE IF NOT EXISTS media_assets (
  id          TEXT PRIMARY KEY,
  tenant_id   TEXT,                -- NOT NULL for anything written from now on
  mime_type   TEXT NOT NULL,
  filename    TEXT NOT NULL,
  size_bytes  INTEGER NOT NULL,
  data_base64 TEXT NOT NULL,
  created_at  TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_media_tenant ON media_assets(tenant_id);

CREATE TABLE IF NOT EXISTS rate_limits (
  key          TEXT PRIMARY KEY,   -- '<scope>:<tenantId>:<ipHash>'
  window_start TEXT NOT NULL,
  count        INTEGER NOT NULL DEFAULT 0
);
```

Notes that matter:

- `media_assets` may already exist in the live database with uploaded photos. `scripts/migrate.ts` must run `PRAGMA table_info(media_assets)` and only then `ALTER TABLE media_assets ADD COLUMN tenant_id TEXT` if the column is missing. Never `DROP` a table that holds rows. Rows with `tenant_id IS NULL` are orphans: the media route returns 404 for them, and `tenant-create` backfills the first tenant's id onto them (§12).
- Keep the old tables (`site_settings`, `ornaments`, `polaroids`, `milestones`, `gift_tags`, `story_slides`) in the database for one release, untouched and unread, so nothing is lost. The app must not import them.
- Every read of `tenant_pages`, `tenant_photos` and `media_assets` goes through `src/lib/repo.ts` or `src/lib/media.ts`, and every one of those queries carries `tenant_id = ?`.
- There is no table for the owner. The owner credential is two environment variables and the session is a signed cookie (§10). That is deliberate: one account, no password reset flow, no email, nothing to leak from a users table.

---

## 4. Tenant resolution, and what a wrong implementation leaks

Two rules, and only two.

**Public page.** `GET /t/<slug>`: look up `tenants` by slug on the server. Missing slug, `status = 'paused'`, or a slug that fails `/^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/` returns `notFound()`. The tenant id that comes back is the only tenant id the whole request may use. Nothing else in the URL, the query string, a cookie or a header may change it.

**Admin.** `GET /t/<slug>/admin` and every `/api/t/<slug>/admin/*` route: read the session cookie, verify the signature, then load the admin row by `(tenant_id, admin_id)` together, then load that tenant's slug and compare it to the slug in the path. If they differ, `notFound()`. Not a redirect, not a 403 with an explanation: a 404, so the page cannot be used to discover that another slug exists.

The API route's `[slug]` segment exists only so the client's own browser URLs are stable and the cookie can be path-scoped. It is never the source of the tenant id.

The one exception in the whole product is the owner panel (§10). There the tenant id does come from the URL path, but the authority comes from the owner session, the routes live entirely under `/owner` and `/api/owner`, and no tenant route may use the same pattern.

**What a wrong implementation leaks, plainly.**

- If the tenant id travels in the request (`?tenant=`, `tenantId` in the JSON body, or the path segment used directly by the query), any logged-in client can read and rewrite another client's letter, dates, tags and photos with one `curl`. The letter is the most private thing on the page.
- If `/t/<slug>/admin` renders from the URL slug instead of from the session, a logged-in client edits the address bar from their own slug to someone else's and lands inside that person's editor with full write access. Their own session is the key; the slug is just a label they typed.
- If `/api/media/<id>` serves any row by id, the photos of a paused or unfinished page are readable by anyone holding the link, and a media row whose `tenant_id` came from a form field lets a client write into another client's library, which then shows up on that person's page.
- If the gate cookie says only `unlocked` without a tenant id, unlocking one page unlocks every other page in the same browser, and the second client's content is one scroll away.
- If the session token carries a tenant id but the admin row is loaded by `admin_id` alone, a token with a valid signature but a mismatched pair reads another tenant. Load the pair.

---

## 5. Auth

Reuse `hashPassword` / `verifyPassword` / `safeCompareStrings` from the existing `src/lib/auth.ts` unchanged (`scrypt:salt:hex`, `crypto.timingSafeEqual`). Everything else in that file is replaced.

**Secret.** `SESSION_SECRET` must be set and at least 32 characters. If it is missing, throw at module load in production and return 503 from every auth route, with a server-side log line naming the variable. Delete the old derived fallback (`sha256(ADMIN_PASSWORD + TURSO_DATABASE_URL + "zeko-2027")`) entirely: it is guessable material, and with it anyone can mint an admin cookie for every tenant at once.

**Token.** `base64url(JSON.stringify(payload)) + "." + base64url(HMAC-SHA256(secret, that string))`. Payload: `{ v: 1, scope: "tadmin", tid, aid, ep, exp }` for admin, `{ v: 1, scope: "gate", tid, exp }` for the public gate. `ep` is the admin's `session_epoch`, checked on every request, so changing a password ends every existing session of that admin.

**Admin login.** `POST /api/t/[slug]/admin/login`, body `{ username, password }`, zod limits 1..100 and 1..200.

1. Resolve the tenant by slug. Unknown or paused: same `401` shape as a wrong password, never a different message, or the endpoint becomes a slug oracle.
2. Rate limit next: key `admin:<tenantId or "unknown">:<ipHash>`, limit 5 per 15 minutes. Over the limit: `429` with `{"error":"حاول تاني بعد شوية"}`. A slug that does not exist gets the same treatment, keyed on `unknown`, so it cannot be probed quickly either.
3. Load the admin by `(tenant_id, username)`. If the row is missing, still run `verifyPassword` against a fixed dummy hash, so a missing user and a wrong password take the same time.
4. On failure: increment `failed_count`; at 10, set `locked_until = now + 15 minutes`.
5. On success: clear the counters, set `last_login_at`, sign the token, set the cookie.

`ipHash` is `sha256(secret + "|" + firstHop)` of `x-forwarded-for`, first entry. Never store a raw IP.

**Cookie.** Name `sg_admin`, `path: "/t/<slug>"`, `httpOnly`, `sameSite: "lax"`, `secure` in production, `maxAge` 7 days. Path scoping means one browser can hold sessions for two tenants without them overwriting each other.

**Public gate.** `POST /api/t/[slug]/unlock`, body `{ password }`. A tenant that is not `live` returns `404` here, like the page. The posted password must be 4 to 64 characters, or `400`. Rate limit `gate:<tenantId>:<ipHash>` at 10 per 15 minutes. Verify against `tenant_pages.gate_password_hash`. On success set `sg_gate_<slug>` at `path: "/t/<slug>"`, `maxAge` 30 days, and return the full public payload in the response body. On failure return `401` with `{"error":"مش ده… فكر تاني"}`.

The gate is a soft gate, not an account. The admin UI must say so in one line (`الصفحة دي محمية بكلمة سر، مش بحساب. أي حد معاه اللينك والكلمة يشوفها.`), and the photos are readable by anyone who has both. Do not describe it as private or secure.

**Change password.** `PATCH /api/t/[slug]/admin/password`, body `{ current, next }`. `next` at least 10 characters. Requires the current password. On success: new hash, `session_epoch + 1`, then issue a fresh cookie for the caller so the person who just changed it stays logged in, and every other session dies.

**Logout.** `POST /api/t/[slug]/admin/logout`, clears `sg_admin` at the same path.

Nothing in this section applies to the owner. The owner credential, its cookie and its guard are separate and are specified in §10.

---

## 6. One place that touches the database

```ts
// src/lib/repo.ts
export type TenantId = string & { readonly __tenantId: unique symbol };
```

Every exported function in `repo.ts` and `media.ts` takes `tenantId: TenantId` as its **first** parameter. No route handler imports `@/lib/db`. The only files allowed to import the drizzle client are `src/lib/repo.ts` and `src/lib/media.ts`. `scripts/isolation-check.ts` greps for that rule and fails the build if a route imports the client directly.

Functions, at minimum:

```ts
getTenantBySlug(slug: string): Promise<{ id: TenantId; slug: string; status: string; displayName: string } | null>
getPublicPayload(tenantId: TenantId): Promise<PublicPayload>      // never includes a hash
getAdminPayload(tenantId: TenantId): Promise<AdminPayload>        // never includes a hash
updatePage(tenantId: TenantId, patch: PagePatch): Promise<AdminPayload>
replacePhoto(tenantId: TenantId, slot: PhotoSlot, mediaId: string, caption: string): Promise<AdminPayload>
removePhoto(tenantId: TenantId, slot: PhotoSlot): Promise<AdminPayload>
getAdminByUsername(tenantId: TenantId, username: string): Promise<AdminRow | null>
getAdminById(tenantId: TenantId, adminId: string): Promise<AdminRow | null>
setAdminPassword(tenantId: TenantId, adminId: string, hash: string): Promise<void>   // bumps session_epoch
recordLoginFailure(tenantId: TenantId, adminId: string): Promise<void>
clearLoginFailures(tenantId: TenantId, adminId: string): Promise<void>
consumeRateLimit(key: string, limit: number, windowMs: number): Promise<boolean>
```

`src/lib/media.ts`: `insertMedia(tenantId, buffer, mimeType, filename)`, `getMediaForTenant(tenantId, mediaId)`, `deleteMedia(tenantId, mediaId)`, `tenantMediaBytes(tenantId)`.

`src/lib/session.ts`: `resolveAdminTenant(slug): Promise<{ tenantId, adminId } | null>`, `resolveGate(slug, tenantId): Promise<boolean>`, `setAdminCookie`, `clearAdminCookie`, `setGateCookie`, `clearGateCookie`.

Any query that touches a tenant table without `tenant_id` in the `WHERE` clause is a bug, including the reorder and delete paths that the old code wrote as `where(eq(table.id, id))`. Deleting by id alone deletes another client's row if the id is guessed or copied.

**The platform block, owner only.** `repo.ts` carries a second block, marked with a comment `// platform: owner-only, never imported by a tenant route`:

```ts
listTenants(query?: string): Promise<TenantSummary[]>            // name, slug, status, created, lastEdit
countTenants(): Promise<{ total: number; live: number; paused: number }>
createTenant(input): Promise<{ tenant; admin; password }>        // password returned once, never stored
updateTenant(tenantId: TenantId, patch): Promise<void>            // name, slug, status
getTenantById(tenantId: TenantId): Promise<TenantRow | null>
resetAdminPassword(tenantId: TenantId): Promise<{ username; password }>
deleteTenant(tenantId: TenantId): Promise<{ mediaCount: number; bytes: number }>
```

These are the only functions in the file that are not scoped to the caller's tenant. Only `src/app/api/owner/*`, `scripts/tenant-create.ts` and `scripts/isolation-check.ts` may import them, and `scripts/isolation-check.ts` greps that nothing under `src/app/t/` or `src/app/api/t/` does. `deleteTenant` still takes a `TenantId`, because the id it deletes comes from the owner session's authority, not from the caller's.

---

## 7. Media and uploads

**Storage.** Keep the existing priority, minus Cloudinary: Vercel Blob when `BLOB_READ_WRITE_TOKEN` is set, otherwise base64 in `media_assets` served by `/api/media/[id]`. Delete the Cloudinary branch; it is dead weight and an unverified third path.

**Limits, enforced on the server.**

| rule | value |
|---|---|
| one image | 2 MB after the browser-side compression that already exists in `client-upload.ts` (1400 px, JPEG 0.84) |
| one audio file | 4 MB, and only `audio/mpeg`, `audio/mp4`, `audio/aac`, `audio/ogg`, `audio/wav` |
| per tenant total | 20 MB, counted from `media_assets` (or Blob metadata) before every write |
| slots | 5 photos exactly (`gate`, `polaroid_a`, `polaroid_b`, `tree_1`, `tree_2`) plus `voice` and `music` |

**Validation.** Do not trust `file.type`. Read the first 12 bytes and match magic numbers: JPEG `FF D8 FF`, PNG `89 50 4E 47`, WebP `52 49 46 46 .... 57 45 42 50`. Reject anything else with `400` and the Arabic message `الملف ده مش صورة`. Derive the stored mime type and the filename extension from the detected type, not from the upload. Reject a file whose declared size and actual byte length disagree. Cap the request body before parsing it.

**The URL.** Store `media_assets.id` in `tenant_photos.media_id`. The public URL for a stored photo is `/api/media/<id>`; a slot with no row resolves to its demo placeholder (`/demo/p1.jpg` and so on, from Appendix A) in `getPublicPayload`, so the page always has a URL to render. Never store a full external URL in a slot: `isValidAssetUrl` in the old code accepted any `http(s)` URL and any `data:` URL, which lets a tenant point a slot at a tracker, at another tenant's media, or at a 5 MB data URI inside the row. Slots accept only ids that belong to that tenant.

**Serving.** `GET /api/media/[id]`:

1. Read the asset, then its tenant, then the tenant's status.
2. Asset missing, `tenant_id IS NULL`, or tenant not `live`: `404`. No body, no explanation. A gate cookie does not override this: a paused page has no reachable media at all.
3. Keep the `Range` support and `Accept-Ranges: bytes` (the voice note needs it).
4. `Cache-Control: public, max-age=31536000, immutable` is only correct for a live tenant; use `private, max-age=0, must-revalidate` for anything else.

**Deleting.** Replacing a slot writes the new `media_id` and deletes the old row in the same transaction when that row is no longer referenced by any slot. Removing a slot writes nothing else.

---

## 8. Porting the design into a Next page

This is the largest piece of work. It is a port, not a rewrite.

### 8.1 Move the files

- `shagaratna/fonts/*.woff2` -> `public/fonts/*.woff2`, same names. Keep the exact `@font-face` block from the top of `index.html` but change `url('fonts/x.woff2')` to `url('/fonts/x.woff2')`. Remove `next/font/google` from `layout.tsx` and drop Marhey entirely; the design uses Playfair Display, Great Vibes, Cairo, Amiri and VT323 only. In the page head, preload `cairo-700.woff2` and `playfair-700.woff2` with `<link rel="preload" as="font" type="font/woff2" crossOrigin="anonymous">`.
- `shagaratna/assets/tree.png` and `bouquet.png` -> `public/assets/`. These are the design's own artwork, identical for every tenant, not client data.
- `shagaratna/assets/photos/p1..p5.jpg` -> `public/demo/p1..p5.jpg`. These are stock placeholder photos. They are what an empty slot shows, so a brand-new tenant looks finished instead of broken. The admin must say they are placeholders.
- `shagaratna/index.html` -> `docs/shagratna-original.html`, unchanged, for reference. The served page is the port.

### 8.2 Stylesheet

Take the whole `<style>` block (lines 8-1675) into `src/app/t/[slug]/experience/shagratna.css`, and prefix **every** selector with `#sg-root ` (mechanical: `#beat-gate` becomes `#sg-root #beat-gate`, `.snowcap` becomes `#sg-root .snowcap`, `body` becomes `#sg-root`). Leave `@font-face` and `@keyframes` unprefixed, and rename `:root` to `#sg-root` so the custom properties sit on the container. Import the file once, from `page.tsx`. Everything renders inside `<div id="sg-root" dir="rtl" lang="ar">`.

Do not convert this to Tailwind and do not rename any class or id. The imperative script addresses 48 elements by id (the full list is the last line of Appendix B); renaming them turns a mechanical port into a rewrite.

### 8.3 Markup

Move the seven `<section class="beat">` blocks into JSX inside `ShagratnaExperience.tsx`, keeping ids, classes, nesting and inline SVG exactly. Two changes:

- `class=` becomes `className=`, `for=` becomes `htmlFor=`, self-closing tags get their slash, `&nbsp;` becomes `{" "}`. Nothing else.
- Anything that was written into the DOM by the script from `CONFIG` (`gate-hint`, `letter-from`, `letter-to`, the letter paragraphs, the date cards, the tags, the counter start) is now rendered from the payload, either in JSX or by the same script from the passed config. Pick one per element and be consistent; the simplest is to keep the script doing it, exactly as it does today, so the diff stays small.

### 8.4 The script becomes `initBeats(root, cfg): () => void`

Move the whole `<script>` body (lines 1975-2946) into `beats.ts` as one exported function. Inside it:

- `CONFIG` becomes the `cfg` argument. Same shape, same key names, so the body of the code does not change.
- `document.body` becomes `root` (the particles, the `is-unlocked` class, anything appended). `document.getElementById("x")` stays as it is: the ids are unique and only one instance mounts.
- The gate handler at line 2224 stops comparing `val === CONFIG.password`. It becomes `fetch('/api/t/<slug>/unlock', { method:'POST', body: JSON.stringify({password: val}) })`. On `200` it runs the same unlock sequence (add `is-unlocked`, lift the card, `snowBoost = 4.2`, sparkles, `startMusicIfAllowed()`, the 700 ms scroll) and then hands the returned payload to React so the beats stay rendered. On `401` it runs the same shake and 2 s error, with the server's Arabic message. The password must not exist anywhere in the client bundle.
- `Store` keys get the slug: `sg.<slug>.unlocked`, `sg.<slug>.ornaments`, `sg.<slug>.stamps`, `sg.<slug>.scratched`, `sg.<slug>.audio`. Two tenants opened in the same browser must not share state. The unlock flag additionally must not be trusted alone: the server is what decides, the key only avoids a flash.
- The function returns a cleanup that cancels every `requestAnimationFrame`, disconnects every `IntersectionObserver`, clears every pending `setTimeout`/`setInterval` (keep the ids in an array), pauses both `<audio>` elements, and removes any particle nodes it appended to `root`. React StrictMode mounts twice in development; without the cleanup, every listener and every animation runs twice and the page breaks in a way that only shows up in dev.

### 8.5 What the server sends, and what the page does with it

`page.tsx` (server, `export const dynamic = "force-dynamic"`):

1. `getTenantBySlug(slug)` -> `notFound()` when missing or paused.
2. `resolveGate(slug, tenant.id)` from the cookie.
3. When gated: render the gate only, with `gate` fields (year, hero title, subtitle, gate photo URL, hint) and **no** content in the HTML. View-source must not contain the letter, the dates, the tags or the photos.
4. When unlocked: render all seven beats server-side and pass the full payload, so the page arrives complete in one request with no client fetch and no layout shift.
5. `<ShagratnaExperience slug unlocked gate config />` is a client component; it renders the gate or the beats, and runs `useEffect(() => initBeats(root, cfg), [unlocked, cfg])`.

`generateMetadata`: `title` from the tenant's `year_text` and `hero_title`, `description` from `hero_subtitle`, `robots: { index: false, follow: false }` by default, `themeColor: "#2B070C"`, and `openGraph.images` with the absolute URL of the gate photo (built from `NEXT_PUBLIC_SITE_URL`). A gift link gets pasted into WhatsApp; without `og:image` it previews as a blank box.

### 8.6 What stays hardcoded, and what does not

Hardcoded, identical for every tenant: the ornament SVGs, the three code lines under the bouquet, the seven beats' structure, the snow, the wax seal, every timing in Appendix B, the placeholder art in `public/assets/`, the `شجرة` / `بوكيه` fallbacks.

From the database, per tenant: everything in Appendix A. That is the gate password and hint, the year, the hero lines, from/to, the start date, the letter title and body, the tree and counter and dates titles, the three date cards, the five tags, five photos with two captions, and the two audio files.

Missing assets behave exactly as the original brief says: a slot with no row shows that slot's demo placeholder from `public/demo/`, a slot whose media no longer resolves falls back to the burgundy-to-gold gradient through the existing `onerror` handler, a missing tree or bouquet shows the dashed gold box, a missing voice note hides the audio pill, a missing music file hides the toggle. Never a broken image, never a console error.

### 8.7 Root page

`src/app/page.tsx`: if `DEFAULT_TENANT_SLUG` is set, `redirect('/t/' + slug)`. Otherwise a single cream card on velvet, in Arabic: `اللينك ناقص` and `افتح اللينك الكامل اللي وصلك.` No list, no search, no form.

---

## 9. The admin

One screen, eight tabs, Arabic, right to left, in the same world as the page: velvet background, cream cards, gold accents, Cairo. It is a form, not a design showcase: large tap targets, one column at 390 px, two columns above 900 px.

**Header.** The tenant's `display_name`, the slug, and two buttons: `افتح الصفحة` (opens `/t/<slug>` in a new tab) and `خروج`.

**Tabs and their fields** (limits and labels in Appendix A):

1. `الباب`: gate password (with a `غيّر كلمة السر` confirm field), hint, gate photo.
2. `النصوص`: year, hero title, hero subtitle, from, to, letter title, letter body, tree title, tree subtitle, counter title, counter subtitle, start date (`datetime-local`), dates title.
3. `الصور`: the five slots as cards with a preview, `غيّر الصورة`, `شيل الصورة`, a size hint (`أقصى حجم ٢ ميجا، وأفضل مقاس ٤:٥`), and a caption field on `polaroid_a` and `polaroid_b`.
4. `التواريخ`: three rows of title + date text.
5. `التاجات`: five single-line inputs.
6. `الصوت`: voice note and music, each with a player once uploaded, and `شيل`.
7. `المعاينة`: the public URL in a read-only field, `انسخ اللينك`, and a line stating the page's status (`شغالة` or `موقوفة`). There is no pause toggle in this pass; changing `tenants.status` is a database operation.
8. `الأمان`: change password (`كلمة السر الحالية`, `كلمة السر الجديدة`, `تأكيد`), and the one-line explanation that the gate is a soft gate.

**Behaviour.**

- Save per tab, one `PATCH`, optimistic toast `تم الحفظ`, and on `400` show the field errors the server returned, next to the fields, in Arabic. Never a generic alert.
- Uploads: `client-upload.ts` compression first, then `POST`, then replace the preview in place. Progress state on the button. On `413` show `الصورة كبيرة، جرّب صورة أصغر`.
- A password field never renders a saved value. Show `••••••••` and a `غيّر` button.
- Unsaved changes: warn once on tab change (`فيه تغييرات مش متحفظة`).
- The admin never lists tenants, never shows a slug it does not own, never shows the session token, and never returns a stack trace. Every server error is logged with the tenant id and returned as `{"error":"مش قادر أحفظ، جرّب تاني"}`.

**Login screen.** `دخول`, `اسم المستخدم`, `كلمة السر`, and on failure `البيانات غلط` (identical for unknown user, wrong password and paused tenant). Rate-limit message: `حاول تاني بعد شوية`.

---

## 10. The clients panel (super-admin)

He asked for a screen of his own where he creates a client account. This section replaces the earlier decision to create tenants by CLI only: the panel is the normal path, and `npm run tenant:create` stays as the bootstrap fallback for when he is inside the repo. Both call the same function, so they cannot drift.

The panel is the only surface in the product that reads across tenants, and it belongs to him alone.

### 10.1 The credential

Two environment variables. No table, no signup, no password reset by email:

- `SUPER_ADMIN_USERNAME`
- `SUPER_ADMIN_PASSWORD_HASH`, a `scrypt:salt:hex` string produced by `npm run sadmin:hash -- --password='...'`

The plaintext never goes into Vercel and never leaves his machine. If either variable is missing, `/owner/login` returns `503` and logs which one, and no owner session can exist anywhere. There is no default username and no default password: unlike the old `ADMIN_USERNAME` / `ADMIN_PASSWORD` pair, an unconfigured deployment has no owner at all.

### 10.2 The session

Cookie `sg_owner`, `path: "/"`, httpOnly, `sameSite: "lax"`, `secure` in production, `maxAge` 12 hours. Twelve hours, not seven days, because this cookie can read and delete every client.

Payload `{ v: 1, scope: "owner", sub: <username>, pv: <first 16 hex of sha256(SUPER_ADMIN_PASSWORD_HASH)>, exp }`, signed with the same `SESSION_SECRET` and the same HMAC construction as §5.

`pv` is the revocation lever: changing the hash in Vercel and redeploying ends every owner session that exists, with no table and no cleanup. It is the same trick the old gate cookie used with `getPasswordVersion`.

`requireOwner()` in `src/lib/owner.ts`: verify the signature, require `scope === "owner"`, compare `sub` to `SUPER_ADMIN_USERNAME` with `safeCompareStrings`, compare `pv`, require `exp` in the future. Any failure is `null`. Every `/owner/*` page and every `/api/owner/*` route calls it first, before it reads a row.

Login: `POST /api/owner/login`, body `{ username, password }`, rate limit `owner:<ipHash>` at 5 per 15 minutes, `verifyPassword` against the hash, and the same dummy-hash timing for an unknown username. Failure message `البيانات غلط`, identical in every case.

### 10.3 Separation from tenant admins

This part must be exact, because it is the one place where a mistake hands one client every other client.

- Two cookies, two scopes, two payloads, two guards. `resolveAdminTenant()` rejects any token whose `scope !== "tadmin"`. `requireOwner()` rejects any token whose `scope !== "owner"`. There is no shared `isLoggedIn()` helper, and no cookie that either guard accepts.
- No route under `src/app/t/` or `src/app/api/t/` may call `requireOwner()`, and no route under `src/app/owner/` or `src/app/api/owner/` may accept a tenant cookie. A tenant admin who opens `/owner` gets the login card and nothing else.
- The owner opening a client's `/t/<slug>/admin` gets that client's login card, not a session. He manages clients from the panel; he does not log in as them.
- The owner routes are the only ones allowed to pass a tenant id that came from the URL path, and only as the subject of the action, never as the authorisation. That is the single documented exception to §4, and it lives entirely inside `/owner` and `/api/owner`.
- The owner still cannot read a plaintext password. The gate password and the client's admin password are scrypt hashes, and no route returns them.

### 10.4 The clients screen, `/owner`

Above the table, three numbers: `إجمالي العملاء`, `شغالين`, `موقوفين`.

The table, newest first, searchable by name and slug (he will pass ten clients quickly):

| column | content |
|---|---|
| الاسم | `display_name`, editable in place |
| اللينك | the slug, as a link that opens `/t/<slug>` in a new tab |
| اتعمل | `created_at` in Cairo local time |
| آخر تعديل | the later of `tenants.updated_at` and `tenant_pages.updated_at` |
| الحالة | `شغالة` or `موقوفة` |
| actions | `تعديل`, `إعادة كلمة السر`, `إيقاف` / `تشغيل`, `حذف` |

Below 700 px the table becomes one stacked card per client with the same actions, because he will use this from his phone.

### 10.5 Creating a client

`+ عميل جديد` opens a form:

- `اسم العميل`, 2 to 60 characters.
- `اللينك`, auto-suggested from the name (lowercase, non-Latin characters stripped, spaces to dashes), editable, validated against the same regex and reserved list as §12, refused when taken. Under the field, the full URL preview: `example.com/t/sara`.
- `اسم الدخول`, default the slug, 3 to 40 characters, `[a-z0-9._-]`.
- `كلمة سر العميل`, generated: 20 characters, shown once in a read-only field with `انسخ` and the line `هتظهر مرة واحدة بس. انسخها وابعتها للعميل.` He can regenerate it or type his own.
- `كلمة سر الزوار`, default `2027`, editable, 4 to 64 characters.
- `ابدأ بمحتوى جاهز`, checked by default: seeds the Appendix C copy into `tenant_pages`, so the page looks finished the moment it exists. Unchecked leaves the empty defaults, which still render with the demo photos and the placeholder lines.

On success the panel shows a card with the public URL, the admin URL, the username and the password, plus `انسخ الكل` and a ready message in Arabic he can paste into WhatsApp:

```
شجرتنا بتاعتك جاهزة
اللينك: <public url>
لوحة التحكم: <admin url>
اسم الدخول: <username>
كلمة السر: <password>
غيّر كلمة السر أول ما تدخل.
```

The password is generated inside that request, returned once, and never stored or returned again. No route can retrieve it later. A lost password is a reset, not a lookup.

### 10.6 Managing a client

- **Rename.** `display_name`, 2 to 60 characters. No effect on the URL.
- **Reslug.** Same validation as creation. Before saving, warn: `اللينك القديم هيقف، والعميل هيعمل دخول تاني.` The old gate and admin cookies are path-scoped to the old slug, so they stop applying by construction and the client logs in once more. Nothing else moves.
- **Disable / re-enable.** `status` `paused` / `live`. A paused client's page, unlock route and media all return 404, and their admin login returns the same 401 as a wrong password. This is how he stops a client who has not paid without touching their content, so `تشغيل` restores everything exactly as it was.
- **Reset password.** Generates a new 20-character password, returns it once, writes the new hash, and bumps `session_epoch` so the client's open session dies immediately.
- **Delete.** Requires typing the slug to confirm, then deletes `tenant_photos`, `tenant_pages`, `tenant_admins`, every `media_assets` row with that `tenant_id`, the Blob objects when Blob is in use, and the tenant row, in that order. Log the slug, the media count and the byte total server-side. No soft delete and no undo in this pass, and the confirm dialog says so (`ده مش بيترجع`).

### 10.7 What the panel does not do

No billing, no plans, no invoices, no usage graphs, no email to clients, and no editing a client's letter or photos on their behalf. Each of those is a separate feature with its own brief. The panel creates, renames, reslugs, pauses, resets and deletes. That is all.

---

## 11. Persistence, environment, deployment

**Delete the `/tmp` path.** `resolveDatabaseUrl()` becomes:

```ts
const url = process.env.TURSO_DATABASE_URL?.trim();
if (url) return url;
if (process.env.NODE_ENV === "production") {
  throw new Error("TURSO_DATABASE_URL is not set. Refusing to start with a throwaway database.");
}
return "file:./data/gift.db";   // local development only, logged as a warning
```

Remove `os.tmpdir()`, the `VERCEL`/`AWS_LAMBDA_FUNCTION_NAME` branches and the whole `runSchemaAndSeed()` call from the request path. No route may create a table and no route may seed. If a table is missing at runtime, log the real error server-side and return `503` with `الصفحة مش جاهزة` to the visitor; the fix is running the migration, not an automatic write during someone's page load.

**Environment variables to set in Vercel (Production and Preview) and in `.env.local`:**

| variable | required | what it is | what breaks without it |
|---|---|---|---|
| `TURSO_DATABASE_URL` | yes | `libsql://<db>-<org>.turso.io` | the app refuses to start in production |
| `TURSO_AUTH_TOKEN` | yes | token from the Turso dashboard for that database | every query fails with an auth error |
| `SESSION_SECRET` | yes | 48 random bytes, base64, at least 32 chars | auth routes return 503, nothing can log in |
| `NEXT_PUBLIC_SITE_URL` | yes | `https://<domain>`, no trailing slash | `og:image` and copied links are relative and broken |
| `DEFAULT_TENANT_SLUG` | no | the slug `/` redirects to | `/` shows the "link incomplete" card |
| `SUPER_ADMIN_USERNAME` | yes | his owner login name for `/owner` | `/owner/login` returns 503 and no owner session can exist |
| `SUPER_ADMIN_PASSWORD_HASH` | yes | the `scrypt:salt:hex` line from `npm run sadmin:hash` | the same 503, and nobody can open the panel |
| `BLOB_READ_WRITE_TOKEN` | no | Vercel Blob store token | photos are stored as base64 in Turso instead: works, but slower and it eats the database's free quota |

**Delete from the code and from Vercel:** `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `DEFAULT_PUBLIC_PASSWORD`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`. They describe a single-admin world that no longer exists. Leaving `ADMIN_PASSWORD` set is harmless only if nothing reads it; make sure nothing does. `.env.example` and `README.md` must be rewritten to match the table above, and `.env.example` must not keep a placeholder for a variable the code no longer reads.

**Deployment notes.** `serverExternalPackages` stays as it is. Environment changes require a new deployment; Vercel does not hot-reload them. Turso's free tier is one database with a storage and row-read quota shared by every tenant: 20 MB per tenant (five photos plus two audio files) is the number that keeps that sane, and Blob keeps the photos out of it.

**Commercial note to keep in the README:** Vercel's Hobby plan is non-commercial. Charging clients for pages hosted there needs Pro or another host, and that is a decision outside this brief.

---

## 12. Scripts

**`npm run db:migrate`** (`scripts/migrate.ts`): connects with the same env resolution, runs `migrations/0001_multitenant.sql` statement by statement, runs the `PRAGMA table_info(media_assets)` check before the conditional `ALTER`, then prints a table of what exists and how many rows each table holds. Idempotent: safe to run twice, and it must never seed a tenant.

**`npm run tenant:create -- --slug=sara --name="سارة" --username=sara [--password=...] [--gate=...]`** (`scripts/tenant-create.ts`):

- Calls the same `createTenant()` the panel calls, with the same validation. It is a second entry point, never a second implementation.
- Validates the slug against `/^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/` and a reserved list (`admin`, `api`, `t`, `owner`, `_next`, `favicon.ico`, `robots.txt`, `sitemap.xml`, `login`, `new`).
- Refuses if the slug or `(tenant, username)` already exists.
- Generates a 20-character password when `--password` is absent.
- Inserts `tenants` (`status = 'live'`), `tenant_admins` (scrypt hash) and `tenant_pages` with the defaults from Appendix A. It inserts **no** photo rows: an empty slot falls back to its demo placeholder, so a fresh tenant looks finished instead of broken.
- Inside the shared `createTenant()`, on the very first tenant only: `UPDATE media_assets SET tenant_id = <new id> WHERE tenant_id IS NULL`, so the photos he uploaded to the old single admin belong to his own client page. Whichever entry point creates the first tenant, the panel or the script, this happens once.
- Prints, once: the public URL, the admin URL, the username, the password, and the command to change the password later.

**`npm run sadmin:hash -- --password='...'`** (`scripts/sadmin-hash.ts`): prints one `scrypt:salt:hex` line to paste into `SUPER_ADMIN_PASSWORD_HASH`, and nothing else. It must not write the value to a file, and it must not print the password back.

**`npm run check:isolation`** (`scripts/isolation-check.ts`): inserts two throwaway tenants directly, slugs `iso-a` and `iso-b`, `display_name = 'isolation check'`, with their own admins, then asserts every one of these fails, and deletes both at the end, also when a check fails:

1. A's admin session on `GET /api/t/iso-b/admin/data` -> 403 or 404.
2. A's admin session on `PATCH /api/t/iso-b/admin/page` -> 403 or 404.
3. A's admin session on `POST /api/t/iso-b/admin/photos` -> 403 or 404.
4. A's admin session on `DELETE` of B's photo slot -> 403 or 404.
5. A's admin session uploading with `tenantId` = B in the form -> the row lands under A.
6. No session uploading anything -> 401.
7. No session on `/t/iso-b/admin` -> the HTML contains no tenant text, only the login card.
8. A's gate cookie on `/t/iso-b` -> the gate, and the HTML contains none of B's letter or dates.
9. A's gate cookie posting B's unlock with a wrong password -> 401.
10. Any caller fetching a media row whose `tenant_id IS NULL` (a legacy orphan) -> 404.
11. A token with `tid` = B and `aid` = A's admin id, correctly signed -> 404 (the pair must be loaded together).
12. A token with a mutated payload -> 401 (signature).
13. An expired token -> 401.
14. A token signed with a different secret -> 401.
15. A token whose `ep` does not match `session_epoch` -> 401.
16. `/t/iso-b` after B is paused -> 404, no content.
17. B's media after B is paused -> 404.
18. `/t/iso-b` with a slug of `..%2f..%2fetc` -> 404, never 500.
19. A changes their password -> A's old cookie dies, B's session still works.
20. Reordering or deleting an item with an id that belongs to B, using A's session -> 404, and B's rows are unchanged afterwards.
21. A's tenant admin cookie on `GET /api/owner/tenants` -> 401.
22. The owner cookie on `GET /api/t/iso-a/admin/data` -> 401. The owner manages clients from `/owner`; the owner cookie is not a tenant session.
23. An owner token with a valid signature but a `pv` that does not match `SUPER_ADMIN_PASSWORD_HASH` -> 401.
24. A tenant token whose `scope` was edited to `owner`, and an owner token whose `scope` was edited to `tadmin` -> 401 both ways (signature and scope).
25. `DELETE /api/owner/tenants/<id>` removes that tenant, its admins, its page, its photos and every `media_assets` row with that `tenant_id`, and touches no row of the other tenant.

---

## 13. Build order

1. `migrations/0001_multitenant.sql`, `scripts/migrate.ts`, `src/lib/db.ts`, `src/lib/schema.ts`. Run it against the real database and confirm the tables.
2. `src/lib/repo.ts`, `src/lib/media.ts`, `src/lib/types.ts`. No routes yet.
3. `src/lib/session.ts`, `src/lib/auth.ts`, `src/lib/rate-limit.ts`.
4. The API routes under `/api/t/[slug]/` and the new `/api/media/[id]`.
5. The port: fonts and assets, the stylesheet, the markup, `beats.ts`, `ShagratnaExperience.tsx`, `page.tsx`.
6. The admin: login, shell, eight tabs.
7. The owner: `src/lib/owner.ts`, the login, the clients table, the create form, the manage actions, the five `/api/owner` route files.
8. `scripts/sadmin-hash.ts`, `scripts/tenant-create.ts`, `scripts/isolation-check.ts`. Run the isolation check until it is green.
9. Delete the old files listed in §2, and confirm `next build` passes with no unused imports.
10. `README.md`: the env table, the four scripts, and the manual checklist from §16, in English.

---

## 14. Done means

1. Two tenants exist. Each `/t/<slug>` shows that tenant's own text and photos, and the two look different.
2. Each `/t/<slug>/admin` accepts only that tenant's username and password, and the address bar slug cannot be used to reach another tenant.
3. `npm run check:isolation` passes all 25 checks, against the real database.
4. `view-source` on a locked page contains no letter, no dates, no tags, no photo URLs, and no gate password.
5. With a valid gate cookie the page arrives complete in one request, all seven beats server-rendered.
6. All seven beats still work and still look the same: the gate unlocks with a shake on a wrong password, seven ornaments place by drag and by tap, the bouquet assembles from pixels in under 3 s, three stamps snap in and a fourth springs back, the seal presses and the envelope flies, the letter writes word by word, both polaroids scratch off, the counter ticks in Arabic-Indic digits, the voice note plays, nothing autoplays before a tap.
7. A client edits their letter and replaces a photo, and both are on their page immediately after a reload.
8. Redeploy the project. The edited letter and the replaced photo are still there. That is the check that the `/tmp` fallback is really gone.
9. Two tenants unlocked in the same browser keep separate state; logging out of one does not affect the other.
10. No console errors, no horizontal scroll, no clipped text at 320, 390 and 430 px.
11. `/owner` lists every client with its slug, its created date, its last edit and a link to its page; a tenant admin cookie gets the login card there, and an owner cookie gets the login card at `/t/<slug>/admin`.
12. He creates a client from the panel, the password is shown once, the client logs in at their own `/t/<slug>/admin` and edits their own page, and no other client's page changes.
13. `إيقاف` makes that client's page, media and login return 404 or 401, and `تشغيل` brings all of it back unchanged.
14. `next build` is clean, and nothing imports a deleted file.

---

## 15. Do not

- Do not add signup, a public directory, email, billing, plans or an "invite client" flow. The clients panel in §10 is the only cross-tenant surface, and it is behind the owner login.
- Do not let a tenant cookie open any `/owner` route, and do not let the owner cookie act as a tenant session. Two scopes, two guards, no shared helper.
- Do not redesign the page, rename a beat, change a timing, or replace an SVG with an emoji.
- Do not put the gate password, a tenant's hash, `SESSION_SECRET` or any env value into the client bundle or into an API response.
- Do not read a tenant from a query string, a request body field, a header or a form field. Ever.
- Do not use `generateStaticParams`, ISR or a route-level cache for `/t/[slug]`. Content changes when the client saves.
- Do not use `dangerouslySetInnerHTML` for tenant text. React escapes; keep it that way. The letter's word-by-word animation must build spans from text nodes, not from an HTML string.
- Do not serve media with a year-long public cache when the tenant is not live.
- Do not keep `/tmp`, the lazy schema creation, the lazy seed, the Cloudinary branch or the derived session secret.
- Do not return a stack trace, a SQL error or a raw exception to a client. Log it, return the Arabic sentence.
- Do not translate the Arabic copy into English anywhere a person can see it.

---

## 16. What he must do himself, outside the editor

1. **Create the database.** Turso dashboard, `Create Database`, region closest to him (`eu-central` or `aws-eu-central-1`), then `Create Token` for that database. Copy the `libsql://...` URL and the token. No CLI needed.
2. **Generate his owner password hash**, locally, in the repo: `npm run sadmin:hash -- --password='...'`. It prints one `scrypt:...` line. Copy it. Do not commit it, and do not paste the plaintext anywhere.
3. **Put the variables in Vercel** (Project, Settings, Environment Variables, Production and Preview): `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`, `SESSION_SECRET` (`openssl rand -base64 48`, at least 32 characters), `NEXT_PUBLIC_SITE_URL`, `SUPER_ADMIN_USERNAME`, `SUPER_ADMIN_PASSWORD_HASH`. Add the same six to `.env.local`.
4. **Optional but recommended: a Blob store.** Vercel, Storage, Create, Blob, connect it to the project. That adds `BLOB_READ_WRITE_TOKEN` by itself, and keeps photos out of the database quota.
5. **Delete the old variables:** `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `DEFAULT_PUBLIC_PASSWORD`, and the three `CLOUDINARY_*`, from Vercel and from `.env.local`.
6. **Run the migration** against that database: `npm run db:migrate`. Confirm in the Turso dashboard that `tenants`, `tenant_admins`, `tenant_pages`, `tenant_photos`, `media_assets` and `rate_limits` exist.
7. **Redeploy.** Environment variables only take effect on a new deployment.
8. **Log in as the owner** at `/owner/login`, with `SUPER_ADMIN_USERNAME` and the password he hashed in step 2. A 503 here means one of the two variables is missing, or the hash was pasted with a line break in it.
9. **Create his own client from the panel:** name, slug `zeko`, his username, gate `2027`, ready content checked. Keep the password it shows him.
10. **Open `/t/zeko/admin`**, replace the five demo photos, check the letter and the dates, then `افتح الصفحة`.
11. **Test on his phone** at 390 px, and check the WhatsApp preview shows the photo.
12. **Every new client from the panel:** `+ عميل جديد`, then send them the message the panel gives him, and tell them to change their password on first login. `npm run tenant:create` is the fallback for when he is inside the repo, not the normal path.
13. **To stop a client who has not paid:** `إيقاف`. Their page returns 404 and their login stops working, their content is untouched, and `تشغيل` brings it all back.
14. **Before charging anyone:** Vercel Hobby is non-commercial, so move to Pro or a VPS, and watch the Turso storage quota, since every client's photos count against the same database.

---

## Appendix A: the content fields

Everything a tenant can edit, with the exact limits the server enforces.

| admin label | column | default | limit | where it appears |
|---|---|---|---|---|
| كلمة سر الزوار | `tenant_pages.gate_password_hash` | from `--gate` | 4..64 chars, scrypt-hashed | beat 1 |
| التلميح | `gate_hint` | `الرقم = تاريخ بدايتنا` | 80 | under the pill, beat 1 |
| السنة | `year_text` | `2027` | 8 | beat 1, big gold numerals |
| العنوان الإنجليزي | `hero_title` | `happy new year` | 40 | beat 1, Great Vibes |
| السطر العربي | `hero_subtitle` | `كل اللي بينا السنة دي هنا` | 60 | beat 1 |
| من | `from_name` | `محمد` | 40 | beat 5 header |
| إلى | `to_name` | empty | 40 | beat 5 header; empty renders `إلى: [ الاسم ]` |
| تاريخ البداية | `together_since` | `2025-05-29T00:00:00+03:00` | a valid ISO date | beat 7 counter |
| عنوان الخطاب | `letter_title` | `A letter for you` | 60 | beat 4, above the envelope |
| الخطاب | `letter_body` | the four paragraphs in Appendix C | 1,200 chars, max 6 paragraphs, blank line between | beat 5, one paragraph per block |
| عنوان الشجرة | `tree_title` | `زيّني شجرتنا` | 40 | beat 2 |
| سطر الشجرة | `tree_subtitle` | `اسحب كل زينة على الشجرة، كل واحدة ذكرى` | 90 | beat 2 |
| عنوان العداد | `counter_title` | `بقانا سوا` | 30 | beat 7 wooden sign |
| سطر العداد | `counter_subtitle` | `وكل ثانية بعديها بتقرّبنا أكتر` | 90 | beat 7 |
| عنوان الذكريات | `dates_title` | `تواريخ مش هنساها` | 40 | beat 6 |
| التواريخ | `dates_json` | three cards, Appendix C | 3 items, title 60, date 30 | beat 6 |
| التاجات | `tags_json` | five, Appendix C | 5 items, 40 each | beat 7 |
| صورة القلب | `tenant_photos` slot `gate` | `/demo/p1.jpg` | 2 MB, 4:5 preferred | beat 1 heart |
| بولارويد ١ + تعليق | slot `polaroid_a`, `caption` | `/demo/p2.jpg`, `أول شجرة ليّنا` | 2 MB, caption 60 | beat 6 |
| بولارويد ٢ + تعليق | slot `polaroid_b`, `caption` | `/demo/p3.jpg`, `كل سنة وأنت هنا` | 2 MB, caption 60 | beat 6, under the scratch layer |
| صور الشجرة | slots `tree_1`, `tree_2` | `/demo/p4.jpg`, `/demo/p5.jpg` | 2 MB each | beat 2, hanging ornaments |
| فويس نوت | `voice_url` | none | 4 MB audio | beat 7 pill |
| الموسيقى | `music_url` | none | 4 MB audio | fixed pill, after unlock |

---

## Appendix B: the seven beats and their timings (frozen)

These come from the original build brief and from the shipped `index.html`. Do not change a number.

1. **الباب** (beat-gate). Burgundy radial, gold string with seven felt ornaments swaying ±2° on 4-6 s loops. Cream card with snow cap, `2027` in Playfair 700 at 42 px, heart ornament with the gate photo clipped inside, `happy new year` in Great Vibes 30 px, password pill, hint. Correct password: card lifts, `snowBoost = 4.2`, 16 sparkles, music starts on that tap (iOS needs the gesture), scroll to beat 2 after **700 ms**. Wrong: shake **300 ms**, error visible **2 s**.
2. **الشجرة** (beat-tree). Title, sub, counter pill in Arabic-Indic digits. Seven ornaments in a horizontal tray, seven invisible anchors on the tree. Drop or tap: the ornament flies to the nearest free anchor in **350 ms** with `cubic-bezier(.34,1.56,.64,1)`, sparkle puff, one more fairy light. At 7/7: tree glows, headline swaps, **24** tulip petals, auto-scroll after **900 ms**.
3. **البوكيه** (beat-bouquet). Background cross-fades to `#0B0806` with a warm beam from 26% / 8%. Canvas reveal of `bouquet.png`: 7 x 7 px cells, shuffled, **2800 ms**, 6 to 90 cells per frame ease-out, 40 loose 4 px squares drifting up, then the crisp `<img>` with `image-rendering: pixelated`. Three VT323 code lines at the bottom.
4. **الظرف** (beat-envelope). The only light beat: cream `#F3E7D2`, four blurred watercolour blobs. Envelope SVG 322 x 202, three dashed slots, eight flower stamps, a `٠ من ٣` label, a gold pill `اقفل الظرف بالشمع` disabled until three. Fourth stamp springs back. Seal press **420 ms** with a 1.08 overshoot, flap `rotateX`, envelope flies off the top, auto-scroll to beat 5.
5. **الخطاب** (beat-letter). Velvet. Black torn-edge card at -1.6°, header `من:` / `إلى:`, Amiri italic 14.5 px, line-height 2.2. Words, never letters: **60 ms** stagger, total about **2.6 s**, the wax seal last.
6. **الذكريات** (beat-memories). Two polaroids at -5° and +4°, snow caps. Scratch layer on the second: canvas `destination-out`, **22 px** brush, fades the rest at **55%** cleared, plus a `reveal` button for keyboard. Three date cards stagger in.
7. **العداد** (beat-close). Clothesline with three kraft tags swaying ±1.5°, wooden sign with four cream panels ticking every second in Arabic-Indic digits with `tabular-nums`, the remaining two tags, the voice pill with a 7-bar waveform, a `story` pill that scrolls back to the top.

Global: snow canvas at **70** flakes on mobile and **110** on desktop, radius 1-3 px, alpha .5, opacity eased to .18 on the envelope beat; reveal system at `threshold .35`, **600 ms**, **90 ms** stagger; a 2 px gold progress hairline; `prefers-reduced-motion` turns transitions to 1 ms, snow to 20 static flakes, the bouquet instant, the letter already written.

The 48 ids the script addresses, and that the port must keep: `beat-gate beat-tree beat-bouquet beat-envelope beat-letter beat-memories beat-close gate-card gate-form gate-password gate-hint gate-error gate-photo gate-heart-clip gate-heart-grad gate-bow-gold snow progress-bar music music-pill voice voice-pill voice-play-btn tree-img tree-fallback tree-lights tree-stage tree-counter tree-placed tree-heading orn-tray bouquet-canvas bouquet-closing bouquet-fallback bouquet-img bouquet-stage envelope-wrap stamp-slots stamp-tray env-count env-wax-seal seal-btn letter-body letter-from letter-to letter-wax-seal pol-b-frame scratch-canvas scratch-reveal-btn dates-list kraft-row tags-strip-panel c-days c-hours c-mins c-secs story-btn`.

---

## Appendix C: the copy that must not change

The first tenant's seed content, so his own page is what he approved:

```
gate password  2027
hint           الرقم = تاريخ بدايتنا
from           محمد
to             (empty)
togetherSince  2025-05-29T00:00:00+03:00
year           2027
heroTitle      happy new year
heroSubtitle   كل اللي بينا السنة دي هنا
letterTitle    A letter for you
treeTitle      زيّني شجرتنا
treeSubtitle   اسحب كل زينة على الشجرة، كل واحدة ذكرى
counterTitle   بقانا سوا
counterSub    وكل ثانية بعديها بتقرّبنا أكتر
datesTitle     تواريخ مش هنساها

dates
  أول مرة شوفتك فيها   /  ٢٩ مايو ٢٠٢٥
  أول خروجة لينا سوا   /  ١٣ يناير ٢٠٢٦
  فاكرة اليوم ده؟      /  ٩ أبريل ٢٠٢٦

tags
  بحبك
  مبسوط بوجودك وانا سواك
  يارب كل السنين سوا
  merry christmas
  love you all

letter
  حبيبي،
  مقدرتش أختار وردة واحدة، فعملتلك البوكيه كله.
  كل ورقة فيه حاجة صغيرة بحبها فيك: ضحكتك الصبح، وطريقتك وانت بتحكي عن يومك، وصوتك لما بتقول اسمي.
  السنة دي كلها عايزها معاك… وكل اللي جاي كمان.
```

Admin strings that must appear exactly as written, because they are the only Arabic the client reads in the editor:

```
لوحة التحكم        الباب        النصوص        الصور        التواريخ
التاجات            الصوت        المعاينة       الأمان        خروج
افتح الصفحة        انسخ اللينك   تم الحفظ        فيه تغييرات مش متحفظة
كلمة السر الحالية  كلمة السر الجديدة  تأكيد      غيّر
غيّر الصورة        شيل الصورة    أقصى حجم ٢ ميجا، وأفضل مقاس ٤:٥
الصورة كبيرة، جرّب صورة أصغر    الملف ده مش صورة
مش قادر أحفظ، جرّب تاني          حاول تاني بعد شوية
البيانات غلط       دخول          اسم المستخدم    كلمة السر
الصفحة مش جاهزة    اللينك ناقص    افتح اللينك الكامل اللي وصلك
الصفحة دي محمية بكلمة سر، مش بحساب. أي حد معاه اللينك والكلمة يشوفها.
```
