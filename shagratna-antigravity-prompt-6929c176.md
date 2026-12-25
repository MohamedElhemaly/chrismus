# BUILD BRIEF — «شجرتنا» · a one-page Christmas site

You are building **one page**. Output exactly this, nothing else:

```
index.html          ← all markup, CSS and JS (or style.css + app.js next to it)
assets/             ← tree.png, bouquet.png, photos/p1.jpg … p5.jpg
audio/              ← voice.mp3, music.mp3   (optional, page must work without them)
fonts/              ← the woff2 files for the families in §3 (8 files total)
```

**Hard rules**
- No frameworks, no npm, no build step, no bundler, no server. Double-clicking `index.html` must open the finished page, offline.
- No `fetch()` of local files, no external CDN links, no `<script src="http…">`. Everything local or inline.
- Mobile first. Design at **390 × 844**; it must also look right at 320 and 430 wide, and centered with a max-width of 480 on desktop.
- The page is **Arabic, Egyptian colloquial, RTL**: `<html lang="ar" dir="rtl">`. Latin words (`2027`, `happy new year`, `letterbox`, `story`) sit in `<span dir="ltr">` blocks with their own font.
- Total page weight under 6 MB.

---

## 1. The idea in one line

A dark burgundy velvet page where a Christmas tree grows into a **pixel-art tulip bouquet**, and the bouquet turns into a **sealed letter**. One continuous scroll, seven beats, no menus, no nav bar.

Colour world: **burgundy velvet + cream paper + gold**, with two accents borrowed from the bouquet — tulip pink and sage green.

Order of beats (top to bottom):
1. الباب — the lock screen
2. الشجرة — decorate the tree
3. البوكيه — the bouquet builds itself
4. الظرف — pick three flower stamps, seal the envelope
5. الخطاب — the letter opens and writes itself
6. الذكريات — scratch-off polaroids + dated memory cards
7. العداد — the "بقانا سوا" counter, the gift tags, the voice note

---

## 2. Assets you must place (exact names)

| file | what it is | how to get it |
|---|---|---|
| `assets/tree.png` | the 3D cartoon tree: glossy green tiers, Santa hat, multicolour fairy lights, 3–4 hanging photo ornaments, red pot, and the open red gift box with gold ribbon underneath. Transparent background, ~1200 px tall | export a clean frame from the tree video, cut the object out, save PNG |
| `assets/bouquet.png` | the pixel-art bouquet: pink tulips, kraft-paper cone, dusty-rose satin bow. Transparent background, ~1400 px tall, `image-rendering: pixelated` when scaled | export a frame from the bouquet video, cut out, save PNG |
| `assets/photos/p1.jpg … p5.jpg` | 4:5 portrait photos, any resolution ≥ 800 px wide | the user's own photos |
| `audio/voice.mp3` | an ~11 second voice note | the user records it |
| `audio/music.mp3` | optional background loop | the user picks it |

Which photo goes where: `p1` sits inside the heart ornament on the gate, `p2` is polaroid A, `p3` is the photo under the scratch layer on polaroid B, `p4` and `p5` are optional — use them as two of the hanging photo ornaments on the tree. If a photo is missing, that frame shows a warm burgundy-to-gold gradient instead.

**Never show a broken image.** For every asset: `onerror` → hide the `<img>` and show a placeholder — for the tree and the bouquet, a 2 px dashed gold rounded box with the word `شجرة` or `بوكيه` in Cairo 12 px, centred. If `audio/voice.mp3` is missing, hide the audio pill entirely; if `music.mp3` is missing, hide the music toggle.

Also put in `<head>`: `<title>شجرتنا</title>`, `<meta name="theme-color" content="#2B070C">`, and `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`.

---

## 3. Design tokens

```css
:root{
  --wine:#4A0F16;  --wine-deep:#2B070C; --wine-light:#6E1A24;
  --cream:#F6EBD7; --cream-2:#EFE0C4;  --paper:#FBF2E0;
  --gold:#D8B26A;  --gold-light:#F1DCA6; --gold-dark:#B9903F;
  --tulip:#E2788E; --rose:#C9425F; --sage:#8C9E7E; --snow:#FFFFFF;
  --ink:#170E10;
  --ease:cubic-bezier(.2,.7,.2,1);
  --ease-bounce:cubic-bezier(.34,1.56,.64,1);
}
```

Type — download these woff2 into `fonts/` and declare `@font-face` with `font-display:swap`:

| role | font | use |
|---|---|---|
| display serif | **Playfair Display** 400 + 700 | `2027`, `A letter for you`, numbers |
| script | **Great Vibes** 400 | `happy new year`, the letter signature |
| Arabic UI | **Cairo** 400 / 700 / 800 | every Arabic heading and label |
| Arabic handwriting | **Amiri** 400 italic | the letter body |
| pixel mono | **VT323** 400 | the small code lines under the bouquet |

Fallback stacks: `'Playfair Display',Georgia,serif` · `'Great Vibes','Playfair Display',cursive` · `'Cairo',system-ui,sans-serif` · `'Amiri',serif` · `'VT323',monospace`.

Shapes: cards `border-radius:16px`, pills `999px`, polaroid frames `8px`, buttons `24px`. Shadows: `0 18px 34px rgba(0,0,0,.45)` on velvet, `0 20px 34px rgba(90,60,30,.28)` on paper.

The signature material detail: **every cream card has a snow cap** — a 9 px white bar with round ends along its top edge, plus 6–8 overlapping white circles of 14–22 px sitting on that edge. Build it once as `.snowcap` and reuse it.

---

## 4. Page shell

- `body{background:var(--wine-deep)}`; one `<main>` with seven `<section class="beat">`, each `min-height:100dvh`, `scroll-snap-align:start`; `main{scroll-snap-type:y proximity}`.
- Fixed 2 px gold progress hairline at the very top, width = scroll %.
- Fixed audio pill (music) bottom-inline-start, 44 px circle, cream with a gold note glyph; hidden until the user unlocks the page.
- One fixed full-screen `<canvas id="snow">` behind everything: 70 flakes on mobile, 110 on desktop, radius 1–3 px, slow drift with a sine sway, alpha .5. On the cream envelope beat (§6.4) its opacity eases down to .18.
- Reveal system: every element marked `.reveal` starts `opacity:0; transform:translateY(24px)`; an `IntersectionObserver` at `threshold:.35` adds `.in-view` → 600 ms `var(--ease)`, stagger `90ms` per child via `--i`. A section only plays its timeline once (keep a `played` flag).
- `localStorage` keys: `xmas.unlocked`, `xmas.ornaments`, `xmas.stamps`, `xmas.scratched`, `xmas.audio` — all wrapped in `try/catch` so private mode never breaks the page. On reload, restore silently — but if `xmas.unlocked` is set, skip the gate (fade in over 400 ms).
- `@media (prefers-reduced-motion:reduce)`: all transitions/animations to `1ms`, snow to 20 static flakes, the bouquet appears instantly, the letter is already written.

---

## 5. Personalisation block (put it at the very top of the JS)

```js
const CONFIG = {
  password: "2027",              // what she types to unlock
  hint: "الرقم = تاريخ بدايتنا",
  fromName: "محمد",
  toName: "",                    // leave "" → renders «إلى: [ الاسم ]» so he fills it himself
  togetherSince: "2025-05-29T00:00:00+03:00",
  dates: [                       // the three memory cards
    { title: "أول مرة شوفتك فيها", date: "٢٩ مايو ٢٠٢٥" },
    { title: "أول خروجة لينا سوا", date: "١٣ يناير ٢٠٢٦" },
    { title: "فاكرة اليوم ده؟",     date: "٩ أبريل ٢٠٢٦" }
  ],
  tags: ["بحبك", "مبسوط بوجودك وانا سواك", "يارب كل السنين سوا", "merry christmas", "love you all"],
  letter: [
    "حبيبي،",
    "مقدرتش أختار وردة واحدة، فعملتلك البوكيه كله.",
    "كل ورقة فيه حاجة صغيرة بحبها فيك: ضحكتك الصبح، وطريقتك وانت بتحكي عن يومك، وصوتك لما بتقول اسمي.",
    "السنة دي كلها عايزها معاك… وكل اللي جاي كمان."
  ]
};
```
Nothing in the copy may be invented beyond this block — no names, no places, no photos.

---

## 6. The seven beats

### 6.1 الباب — the gate
Full-bleed burgundy radial (`#7A1D28 → #4A0F16 → #25060B`). Gold string across the top with **7 felt ornaments** hanging on it (CSS circles with inner highlight: red, cream, sage, gold, rose — each on a 1 px gold thread, each swaying ±2° on a 4–6 s loop with different delays).

Centred cream card, 306 × 452, with a snow cap:
- `2027` in Playfair 700, 42 px, `--gold-dark`, letter-spacing 5 px
- `twenty twenty seven` 11 px letterspaced
- a **heart-shaped ornament** 150 × 140: red heart (SVG path), a gold bow on top, and inside it `assets/photos/p1.jpg` clipped to a smaller heart — the photo peeks through the frame
- `happy new year` in Great Vibes 30 px
- `كل اللي بينا السنة دي هنا` in Cairo 13 px
- a white pill input (`type="password"`, `inputmode="numeric"`, maxlength 6) with a gold button `افتح`
- under the pill, 10 px, `#9C8768`: `CONFIG.hint`

Behaviour: correct password → card lifts, snow bursts, the music pill fades in, the page scrolls to beat 2 after 700 ms. Wrong → shake the input 300 ms and show `مش ده… فكر تاني` for 2 s. Also accept `Enter`. **Start audio on this click** (iOS needs the gesture).

### 6.2 الشجرة — decorate the tree
Same burgundy. Heading `زيّني شجرتنا` (Cairo 800, 26 px) + sub `اسحب كل زينة على الشجرة — كل واحدة ذكرى` + a 64 px gold hairline under it. A live counter pill floats under the heading: `٠ من ٧ زينة على الشجرة`, the number in Arabic-Indic digits.

`assets/tree.png` centred, 340 px wide, with a radial mask so its edges melt into the background.

Under the tree: a **horizontal strip of 7 ornaments** (three visible at a time, it scrolls sideways): red bauble, cream bauble, sage bauble, gold star, snowflake, tiny gift, holly sprig. **Drag** any ornament onto the tree (pointer events); the tree has **7 invisible anchor points** spread over the branches (2 upper-left, 2 upper-right, 2 lower, 1 top). Dropping anywhere on the tree counts. On drop: the ornament flies to the nearest free anchor with a 350 ms `--ease-bounce`, a tiny sparkle puff plays, the counter increments, one more fairy light turns on (overlay small glowing dots on the tree). Tap also works (tap ornament → it flies to the next anchor) — never make dragging the only way.

At 7/7: the tree glows, the headline swaps to `خلصت… خلاص بقى شوف`, a burst of ~24 tulip-pink petals flies up out of the tree, and after 900 ms the page auto-scrolls to beat 3. Persist the count.

### 6.3 البوكيه — the bouquet builds itself
Background cross-fades from burgundy to near-black `#0B0806` with a warm beam from the top-left (`radial-gradient(80% 55% at 26% 8%, rgba(196,140,72,.30), transparent 62%)`).

Top row, VT323 12 px, `--gold` at 55%: `pixel bouquet` (left) and `2048 px · 12s` (right).

**The build (this is the signature animation):** on entering the viewport, run a canvas reveal of `assets/bouquet.png` —
1. draw the image to an offscreen canvas at natural size;
2. slice it into 7 × 7 px cells, shuffle the cell list;
3. every frame draw `n` cells where `n` ramps with ease-out over **2800 ms** (start 6 cells/frame, end 90);
4. simultaneously drift ~40 loose 4 px squares (tulip pink / rose) upward with a slow fade;
5. when done, fade the canvas out and show the crisp `<img>` underneath (`image-rendering:pixelated`).

Under the bouquet: `من الشجرة… بوكيه` (Cairo 800, 22 px) and `٢٠٤٨ بكسل بيتجمّعوا وردة وردة` (11 px). At the very bottom, three 9 px VT323 lines of code fading into the dark (a nod to the original render) — write them, do not screenshot them:
```
color = mix(color, rgb(PETAL_BASE), 0.85 * smoothstep(0.22, 0.62, s))
petal = np.cos(u * 14) * 0.12 + np.sin(v * wave) ** 3
bow   = bezier(knot, 0.95, 0.5, s) * mix(PALE, ROSE, 0.4)
```
Then the last line of the beat, after the build finishes: `كل ورقة فيه حاجة بحبها فيك`.

### 6.4 الظرف — pick three stamps, seal it
Background turns **cream** (`#F3E7D2`) with four soft watercolour blobs (pink and sage radial gradients, blurred) — this is the only light beat, and it should feel like a different room.

- top: `letterbox` (10 px, letter-spaced 6 px, `#A98F63`), then `A letter for you` (Playfair italic 27 px, `#3D2A1E`), then `اختار ٣ طوابع من البوكيه وارفعهم على الظرف`
- the envelope: an SVG 322 × 202, cream paper, visible flap triangle and two side folds, **three dashed stamp slots** across the bottom, and a live label `٠ من ٣` that counts up as stamps land
- below it, a tray of **8 flower stamps** (SVG flowers, 5 petals + a gold centre) in tulip pink, sage, gold, lavender, rose, dusty blue — each on a perforated white square
- a gold pill button `اقفل الظرف بالشمع`, disabled until three stamps are placed
- hint under it: `لو غلطت، الطابع يرجع مكانه`

Drag or tap a stamp → it snaps into the next empty slot; counter updates; tapping a placed stamp returns it. A fourth stamp is simply refused (it springs back). At three, the button enables. On click: the flap closes (rotateX), a **wax seal** presses onto it (§7C), the envelope lifts and flies off the top of the screen, the page auto-scrolls to beat 5. Persist which stamps were chosen.

### 6.5 الخطاب — the letter
Velvet again (radial `#6E1A24 → #3E0B12 → #22060A`) with a faint diagonal fabric texture.

A black paper card, 300 px wide, rotated −1.6°, `background:linear-gradient(150deg,#2A2220,#171211)`, with **torn edges** (a `clip-path` polygon with 10 irregular points per side). Inside:
- header row in Cairo 11 px, colour `#9C8A72`, one line at each side: `من: محمد` (right) and `إلى: [ الاسم ]` (left) — the `TO:` value comes from `CONFIG.toName`, and when it is empty the bracketed placeholder is shown so he can fill it in
- the letter body in Amiri italic 14.5 px, line-height 2.2, colour `#F0E4CC`, right aligned, one paragraph per `CONFIG.letter` entry
- signature `always, me` in Great Vibes 22 px, gold, bottom-left
- a 76 px **wax seal** overlapping the bottom-right corner: radial `#A61B2B → #6C0E1C`, inner ring, the letter `م` in gold

The body **writes itself** when the section enters: split each paragraph into words, wrap each in `<span>`, animate `opacity 0→1`, `translateY(6px)→0`, `filter:blur(2px)→0`, 60 ms stagger, total ≈ 2.6 s. The seal presses last, with a 1.08 overshoot.

Under the card, faint: `كمّل لتحت — لسه في حاجات فاكرهالي`.

### 6.6 الذكريات — memories
Velvet with a faint texture. Title `تواريخ مش هنساها`, sub `اطحن على الصورة تظهر الذكرى`.

Two polaroids, rotated −5° and +4°, cream frames 9 px with a 30 px bottom lip, snow-capped:
- polaroid A: `assets/photos/p2.jpg`, handwritten caption `أول شجرة ليّنا`
- polaroid B: covered by a **scratch layer** — a grey metallic rectangle (`#C9C4BC → #8E877E`) with a torn lower edge, the word `scratch me` in Great Vibes 15 px, colour `#EFE3C6`, and a small already-scratched corner showing the photo underneath. Scratching = canvas `destination-out` brush of 22 px radius following the finger; at 55 % cleared, fade the rest away. Caption: `كل سنة وأنت هنا`

Below them, the three **memory cards** from `CONFIG.dates`: cream, snow-capped, title in Cairo 700 12.5 px, date in 11 px `#8A6A50`, and a small red wax dot with a heart on the left edge. They stagger in one by one.

### 6.7 العداد — the close
Burgundy again, snow back on.
- Top: a **clothesline** (two gold threads curving) with three kraft-paper gift tags hanging from it, each with a red ribbon loop and one line of handwriting: the first three `CONFIG.tags`. They sway ±1.5°.
- A **wooden sign**, 6 px lighter top edge, hanging from two gold threads: title `بقانا سوا`, then four cream panels with Arabic-Indic numerals — `يوم / ساعة / دقيقة / ثانية` — ticking live from `CONFIG.togetherSince`. Convert digits with `toArabic(n)` (`٠١٢٣٤٥٦٧٨٩`), always two digits, `tabular-nums`. Under it: `وكل ثانية بعديها بتقرّبنا أكتر`.
- A cream panel with the remaining two tags as strips.
- **The audio pill** (the voice note): cream, 52 px tall, a sage play button, title `اضغط play، عندي حاجة ليك`, subtitle `صوتي · ٠:١١`, and a 7-bar waveform that animates while playing. Uses `audio/voice.mp3`; if the file is missing, hide the whole pill.
- Final: a cream pill `story` that scrolls back to the top.

---

## 7. The three animations that carry the page (build these carefully)

**A · Pixel bouquet build** — §6.3. `requestAnimationFrame`, one canvas, cancel when the section leaves. Must look like scattered pixels finding their places, not a wipe.

**B · Handwriting** — §6.5. Words, not letters: Arabic letters join, so never animate per character.

**C · Wax seal press** — SVG or div: `transform: scale(.4) rotate(-12deg)` → `scale(1.08)` → `scale(1)` over 420 ms with `--ease-bounce`, a 6 px shadow that collapses on impact, and a 2 px ring of darker wax that scales out and fades.

---

## 8. Audio

- One `<audio id="music" loop>` for `music.mp3` at `volume .35`, started on the unlock tap, toggled by the fixed pill.
- One `<audio id="voice">` for `voice.mp3`, played only by the beat-7 pill.
- Never autoplay before a gesture. If `prefers-reduced-motion` is on, do not auto-start music.

---

## 9. Mobile details

- Use `100dvh`, `env(safe-area-inset-bottom)` padding, `-webkit-tap-highlight-color:transparent`, `overscroll-behavior-y:contain`.
- `touch-action:none` only on drag surfaces; everything else scrolls normally.
- Tap targets ≥ 44 px. No hover-only affordances.
- Test the layout at 320, 390 and 430 px wide: nothing may clip, the tree and the envelope must stay centred, the letter card must not overflow.
- Arabic numerals in the counter are Arabic-Indic; keep `font-variant-numeric:tabular-nums` so the digits do not jiggle.

## 10. Accessibility

Real `<button>`s, `aria-label` on every icon-only control, visible gold focus ring, the password input labelled, `aria-live="polite"` on the counters. Every drag has a tap alternative. The scratch layer has a "reveal" button fallback for keyboard users.

## 11. Done means

1. Double-clicking `index.html` offline shows the gate with snow and swaying ornaments.
2. `2027` opens the page; a wrong password shakes.
3. All seven ornaments can be placed by drag **and** by tap; the counter reaches ٧.
4. The bouquet assembles from pixels in under 3 s and stays crisp.
5. Three stamps snap into the envelope and a fourth springs back; the seal presses and the envelope flies off.
6. The letter writes itself word by word; the seal lands last.
7. Both polaroids scratch off; the three date cards appear.
8. The counter ticks live in Arabic-Indic digits from `CONFIG.togetherSince`.
9. The voice pill plays; the music toggle works; nothing autoplays before a tap.
10. No horizontal scroll, no clipped text, no broken image, no console errors, at 320 / 390 / 430 px.

## 12. Do not

- Do not add a nav bar, a menu, a loading screen, a cursor trail, or a "made with" footer.
- Do not invent a name, a face, a place or a date. Everything personal comes from `CONFIG`.
- Do not use emoji as icons (♥ ♪ ▶ are allowed only as text glyphs inside buttons that already have a label).
- Do not use the WhatsApp-chat mockup, the neon terminal screen, the leopard-print paper or the purple "digital love" scene from the reference videos — they were considered and dropped.
- Do not translate the Arabic copy into English.
