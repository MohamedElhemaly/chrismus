# Our 2027 Story — Interactive New Year & Christmas Gift App

A mobile-first, romantic New Year & Christmas web app built with **Next.js (App Router)**, **React**, **TypeScript**, **Tailwind CSS**, **Framer Motion**, **Lucide React**, and **Drizzle ORM + Turso (libSQL)**, complete with a password-protected `/admin` CMS dashboard.

## Features

### Public Experience (`/`)
- Deep burgundy/crimson festive radial backdrop with continuous falling snow, fixed top pine garland & swinging charms, and a floating bottom-right music visualizer/mute toggle.
- **Screen 1 — Password Gate (`2027`):** Hanging red glass heart ornament with golden bow & couple photo, year, English serif heading, Arabic RTL subtitle, rounded frosted input, shake feedback on wrong password, and smooth unlock transition.
- **Screen 2 — Love Letter Card:** Snow-capped warm cream/parchment card with serif heading and scrollable Arabic RTL romantic message.
- **Screen 3 — Interactive Christmas Tree (`زيني شجرتنا`):** Glowing illustrated tree in a red pot with twinkling fairy lights and an open red gift box holding framed photo ornaments. Tap an ornament to view it inside a snow-topped Polaroid modal; closing it smoothly hangs the ornament onto the tree.
- **Screen 4 — Polaroid Memories Gallery:** Slightly tilted snow-topped Polaroid cards with handwritten-style Arabic captions.
- **Screen 5 — Live Relationship Counter (`بقالنا سوا`):** Snow-topped hanging wooden board counting Days (`يوم`), Hours (`ساعة`), Minutes (`دقيقة`), and Seconds (`ثانية`) in real time with Arabic-Indic tabular numerals.
- **Screen 6 — Unforgettable Dates (`تواريخ مش هننساها`):** Snow-topped white milestone cards decorated with red snowflake icons.
- **Screen 7 — Hanging Gift Tags:** Swaying kraft-paper cardboard tags on red strings with gold stars, holly berries, and sweet Arabic/English notes.
- **Screen 8 — Story Recap:** Cream `story` pill button launching an Instagram-Stories-style full-screen auto-advancing slide viewer with progress bars and tap navigation.

### Protected Admin Dashboard (`/admin`)
- Separate HttpOnly signed cookie session auth (`ADMIN_USERNAME` / `ADMIN_PASSWORD`).
- **General & Security:** Edit unlock password, year, hero titles, footer handle, heart ornament main photo, and background music (MP3/WAV/M4A upload or pasted URL with inline preview).
- **Love Letter:** Edit serif heading & Arabic RTL message.
- **Tree Ornaments:** Add, edit, reorder, and delete photo ornaments.
- **Polaroid Gallery:** Multi-image upload, captions, dates, tilt angle, reorder, delete.
- **Counter & Dates:** Exact start date/time picker + milestone CRUD & reordering.
- **Gift Tags:** Add/edit notes, choose decorative badge (`star` / `holly` / `none`), reorder, delete.
- **Story Recap:** Toggle between pulling from the Polaroid gallery automatically or custom uploaded slides.

## Quick Start (Local)

1. Copy environment variables (optional locally — defaults work automatically):
   ```bash
   cp .env.example .env.local
   ```
2. Install & seed the local SQLite database (`./data/gift.db`):
   ```bash
   npm install
   npm run db:seed
   ```
   *(The app also auto-creates tables & seeds demo content lazily on first request if empty.)*
3. Run the dev server:
   ```bash
   npm run dev
   ```
4. Open:
   - Public gift: `http://localhost:3000` (default unlock password: **`2027`**)
   - Admin studio: `http://localhost:3000/admin` (default login: **`admin`** / **`admin2027`** — change in `.env.local` / Vercel env vars!)

## Zero-Cost Deployment (Vercel + Turso)

1. Create a free database at [Turso](https://turso.tech) and copy `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN`.
2. Deploy this repo to [Vercel](https://vercel.com) and add these Environment Variables:
   - `TURSO_DATABASE_URL`
   - `TURSO_AUTH_TOKEN`
   - `ADMIN_USERNAME`
   - `ADMIN_PASSWORD`
   - `SESSION_SECRET` (a long random string)
3. **Media Storage (Automatic Fallback Built-In):**
   - Out of the box, uploaded images & audio are compressed client-side (images) and stored safely in Turso `media_assets`, served via `/api/media/[id]` with immutable caching and HTTP `Range` support for smooth audio playback.
   - Optionally set `BLOB_READ_WRITE_TOKEN` (Vercel Blob) **or** `CLOUDINARY_CLOUD_NAME` / `CLOUDINARY_API_KEY` / `CLOUDINARY_API_SECRET` (Cloudinary) to store uploads externally instead.

## Useful Scripts

- `npm run dev` — start development server
- `npm run build` — production build
- `npm run lint` — run ESLint
- `npm run db:push` — push Drizzle schema to Turso/SQLite
- `npm run db:seed` — initialize schema & seed demo content
