# BeeWishes — Logo Guidelines (compact)

## 1. The logo

**Idea:** A honeycomb hexagon holding a four-point wish star — the hive of friends and the wish they leave. The star is a real cut-out in one-colour versions; the full-colour version sets it in Brass.

**Versions:** primary horizontal lockup · stacked lockup · symbol only · wordmark only · horizontal with tagline.

**Where the files live:** `brand/logo/final/`

- `svg/` — production vector masters (no live text, no strokes, no filters, no raster images)
- `png/` — transparent raster exports for decks, social and documents
- `web/` — favicon, app icon, maskable icon, manifest and `<head>` snippet
- `board.png` / `presentation.html` — one-page kit overview and presentation board

## 2. Clear space

Keep a clear zone of **1 × star radius** around the mark on all sides. The star radius is the distance from the symbol centre to a star tip — **one quarter of the symbol's width** (64 units on the 256 grid; 47 px in the horizontal master). The zone scales with the artwork; never use a fixed distance.

## 3. Minimum size

| Version | Screen | Print |
| --- | --- | --- |
| Horizontal lockup | 160 px wide | 35 mm wide |
| Stacked lockup | 180 px wide | 30 mm wide |
| Horizontal with tagline | 420 px wide | 85 mm wide |
| Wordmark only | 160 px wide | 35 mm wide |
| Symbol (master) | 48 px | 8 mm |
| Symbol (small cut / favicon) | 16 px | not recommended — use the master |

Use `bee-wishes-symbol-small.svg` (or the favicon tile) at 32 px and below; it opens the star slightly for clearer pixels.

## 4. Colour

| Name | HEX | RGB | CMYK | Pantone (approx.) | Use |
| --- | --- | --- | --- | --- | --- |
| Pine | `#2F7455` | 47 116 85 | 59 0 27 55 | ≈ 3415 C | Symbol hexagon, primary brand colour, actions |
| Brass | `#C39A4F` | 195 154 79 | 0 21 59 24 | ≈ 729 C | Wish star accent, highlights |
| Ink | `#1B1B23` | 27 27 35 | 23 23 0 86 | ≈ Black 6 C | Wordmark, body copy, dark surfaces |
| Paper | `#F5F1E8` | 245 241 232 | 0 2 5 4 | ≈ 9224 C / warm uncoated stock | Backgrounds |

Pantone values are visual approximations — verify against a physical guide before print production.

**Approved logo/background pairs**

- Full colour (Pine + Brass + Ink) on Paper `#F5F1E8` or white.
- Mono Pine cut-out on Paper or white.
- Mono Ink cut-out on Paper or white.
- White cut-out + white wordmark on Ink `#1B1B23` or Pine `#2F7455`.
- On photos or busy backgrounds, use the white lockup on a calm area or place the mark on a Paper tile.

**Note:** Brass on Pine is a decorative contrast (≈ 2.15 : 1), not text. For small or one-colour reproduction use a mono, black or white version — the star remains a real cut-out.

## 5. Typography

- **Wordmark:** Red Hat Display ExtraBold (800), outlined in every SVG. The dot of the `i` is replaced by the four-point wish star.
- **Tagline and supporting text:** Be Vietnam Pro 500/600 for the tagline; Be Vietnam Pro 400–700 for UI and body.
- **Licences:** both families are self-hosted via Fontsource under the SIL Open Font License 1.1 (commercial and logo use permitted). The logo files are outlines, so no font is needed to display them.
- Never retype the wordmark in a font — use the supplied SVG.

## 6. Don'ts

- Don't stretch, squash, rotate or outline the logo.
- Don't recolour outside the four brand colours.
- Don't add shadows, glows, gradients, bevels or extra stars.
- Don't rearrange, resize or re-space the parts of a lockup.
- Don't replace the cut-out star with a solid shape in one-colour versions.
- Don't place the full-colour mark directly on photos or busy patterns.
- Don't recreate the wordmark or star tittle by typing it.

## 7. Which file to use

| Need | File |
| --- | --- |
| Website header, email, documents | `svg/horizontal/bee-wishes-horizontal-color.svg` |
| Dark surface or photo overlay | `svg/horizontal/bee-wishes-horizontal-white.svg` |
| App icon, social avatar, sticker | `svg/symbol/bee-wishes-symbol-color.svg` or `bee-wishes-avatar.svg` |
| Browser favicon / PWA icons | `web/favicon.ico`, `web/favicon.svg`, `web/icon-*.png` |
| Stamp, engraving, one-ink print | `svg/horizontal/bee-wishes-horizontal-mono-pine.svg` or `bee-wishes-symbol-mono-ink.svg` |
| Tagline lockup (large only) | `svg/horizontal/bee-wishes-horizontal-tagline.svg` |
| Stacked square formats | `svg/stacked/bee-wishes-stacked-color.svg` |

## 8. Contact

Questions about usage: BlackCAT · `contact@beewishes.app`. Master files: `brand/logo/final/`.
