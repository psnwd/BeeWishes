![BeeWishes — a shared 3D Christmas tree](public/og-image.png)

# BeeWishes

**A shared 3D Christmas tree that your friends fill with gifts and letters.**

Pick a tree, share one link, and let everyone leave a wrapped present with a message underneath it. The tree stays locked until **December 25**, when the owner unwraps every letter.

## ✨ What it does

- **Make it yours** — four tree shapes, foliage colours, warm or colourful lights, glass ornaments, garlands, five toppers, a plinth and an optional pet companion, all previewed live in 3D.
- **Share with one link** — every tree gets a 6-character tree code and an 8-character access code. Copy the link, use the share sheet, or download a QR card or story image.
- **Leave a gift** — choose a box, wrapping, colour and ribbon, then write a letter. Gifts can be signed or anonymous, and undone within 24 hours.
- **Open on December 25** — guests only ever see wrapped boxes. The owner can open letters one by one, or unwrap them all in a guided story mode.
- **Background music** — pick up to 3 songs for your tree from a searchable library, with a soft loop, smooth fades and a little animated sound box that follows the beat.
- **Speaks your language** — English, Español, Português, Français, Deutsch, Italiano, 日本語, 中文, 한국어, हिन्दी, Русский, Türkçe, Tiếng Việt and Bahasa Indonesia.
- **Works everywhere** — responsive from small phones to wide desktops, keyboard friendly and respects reduced-motion preferences.

## 🛠 Built with

- **Next.js 16** (App Router) · React 19 · TypeScript
- **Three.js** + React Three Fiber for the 3D scene
- **tRPC v11** + Drizzle ORM + PostgreSQL for the API and data
- **UploadThing** for the music library · Web Audio for playback and the sound box
- Hand-written CSS and self-hosted fonts (Red Hat Display, Be Vietnam Pro, Edu VIC WA NT Hand)

## 🚀 Getting started

You need **Node 20+**, **pnpm** and a **PostgreSQL** database.

```bash
pnpm install
cp .env.example .env   # set DATABASE_URL (see the table below)
pnpm db:push           # create the trees, gifts and music_tracks tables
pnpm dev               # open http://localhost:3000
```

That's it — open the app, make a tree and share its link.

### Environment variables

| Variable | What it is for |
| --- | --- |
| `DATABASE_URL` | **Required.** PostgreSQL connection string. |
| `ENCRYPTION_KEY` | Secret used to encrypt names and letters at rest (64-char hex). If empty, a key is generated in `data/encryption.key`. |
| `TURNSTILE_SITE_KEY` / `TURNSTILE_SECRET_KEY` | Optional Cloudflare Turnstile keys. Human verification turns on when both are set. |
| `UPLOADTHING_TOKEN` | Needed for `pnpm music:upload` (background music) and `pnpm assets:upload` (tree model + loader WASM on the UploadThing CDN). |
| `SITE_URL` | Public origin used in links, QR cards, sitemap and social previews. |
| `PG_POOL_MAX` | Optional database connection pool size (default `10`). |

### Adding music

Drop audio files (`.mp3`, `.m4a`, `.aac`, `.ogg`, `.wav`, `.flac`) into `.music/` and run:

```bash
pnpm music:upload                 # upload new songs
pnpm music:upload -- --dry-run    # preview without uploading
```

Uploads are deduplicated by file hash — running it again skips songs that are already in the database. Songs show up in the tree maker's music picker, where they can be searched and previewed; each tree can play up to 3.

## 🗂 Project structure

| Path | What lives there |
| --- | --- |
| `src/app/` | Next.js pages, metadata and the tRPC route |
| `src/views/` | Home, tree page, guide and code screens |
| `src/components/` | Panels, modals, music picker, loaders and small UI pieces |
| `src/three/` | 3D scene: tree, decorations, gifts, pets, sound box |
| `src/lib/` | API client, translations, music cache & search, sound and audio analyser |
| `src/server/` | tRPC routers, Drizzle schema, data access and encryption |
| `scripts/` | `upload-music.mjs`, `upload-static.mjs`, `build-loader-lottie.mjs`, database & server helpers |
| `shared/` | SEO copy and shared helpers |
| `public/` | Icons, fonts, the spruce model and the loader animation |
| `docs/` | Deployment and security checklists |
| `brand/` | Logo files and brand guidelines |

## 📄 License

BeeWishes is released under the **GNU LGPL v2.1**. See [LICENSE](LICENSE) for the full text.

Questions or feedback: [contact@beewishes.app](mailto:contact@beewishes.app).
