![BeeWishes preview](public/og-image.png)

# BeeWishes

BeeWishes is a free, browser-based Christmas social gifting application that lets people create customizable 3D Christmas trees, invite friends to leave wrapped gifts and personal messages, and open those messages on Christmas Day. Guests only see the wrapped boxes until the tree owner opens them.

## What you can do

- Build a tree in 3D with four shapes, foliage colours, warm or colourful lights, glass ornaments, garlands, five toppers, a plinth, and an optional pet companion. Every change previews live.
- Share a tree with one link. Each tree gets a 6-character tree code and an 8-character access code, plus a QR card and a story image for sharing.
- Add a gift with a chosen box, wrapping, colour, and ribbon, then attach a letter. Gifts can be signed or anonymous and removed within 24 hours.
- Open gifts as the owner on December 25, one at a time or all at once in story mode.
- Pick up to three background songs per tree from a searchable library. Playback loops with smooth fades, and an animated sound box follows the beat.
- Use the site in English, Español, Português, Français, Deutsch, Italiano, 日本語, 中文, 한국어, हिन्दी, Русский, Türkçe, Tiếng Việt, or Bahasa Indonesia.
- Navigate by keyboard, resize from phone to desktop, and use the site with reduced-motion preferences enabled.

## Built with

- Next.js 16 (App Router), React 19, TypeScript
- Three.js and React Three Fiber
- tRPC v11, Drizzle ORM, PostgreSQL
- UploadThing for music and static assets, Web Audio API for playback and the sound box
- Hand-written CSS and self-hosted fonts: Red Hat Display, Be Vietnam Pro, Edu VIC WA NT Hand

## Getting started

You need Node.js 20+, pnpm 10+, and PostgreSQL.

```bash
pnpm install
cp .env.example .env
pnpm db:push
pnpm dev
```

Set `DATABASE_URL` in `.env` first, then open http://localhost:3000. For local development, leave the other variables empty if you do not need them. If `ENCRYPTION_KEY` is unset, the server creates `data/encryption.key`.

### Environment variables

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string. Required. |
| `ENCRYPTION_KEY` | Encrypts owner names, gift messages, thank-you notes, and access-code hashes. Use a 64-character hex string from `openssl rand -hex 32` or a long random passphrase. Production needs a fixed key, backed up separately from the database. If unset, the server generates `data/encryption.key`. |
| `TURNSTILE_SITE_KEY` / `TURNSTILE_SECRET_KEY` | Cloudflare Turnstile keys for tree creation and gift sending. Verification turns on when both are set. |
| `TURNSTILE_HOSTNAMES` | Comma-separated hostnames accepted from Turnstile verification. Required when Turnstile is enabled; in production, list only production hostnames. |
| `SITE_URL` | Public origin used in links, QR cards, `sitemap.xml`, `robots.txt`, and social previews. No trailing slash. |
| `UPLOADTHING_TOKEN` | Needed by `pnpm music:upload` and `pnpm assets:upload`. The running app does not use it. |
| `PG_POOL_MAX` | PostgreSQL connection pool size per process. Defaults to `10`. |
| `ROBOTS_AI_TRAIN` | Set to `no` to opt out of AI model training in `robots.txt` while still allowing AI search crawlers. Defaults to `yes`. |
| `PORT` | Port for `pnpm dev` and `pnpm start`. Defaults to `3000`. |

## Adding music

Put audio files in `.music/` and run:

```bash
pnpm music:upload
pnpm music:upload -- --dry-run
```

Supported formats are `.mp3`, `.m4a`, `.aac`, `.ogg`, `.wav`, and `.flac`. Uploads are deduplicated by SHA-256, so running the command again skips songs already in the database. New songs appear in the tree maker's music picker, where they can be searched and previewed.

## Scripts

| Command | What it does |
| --- | --- |
| `pnpm dev` | Start the development server |
| `pnpm build` | Build for production |
| `pnpm preview` | Build and run the standalone server |
| `pnpm typecheck` | Run the TypeScript compiler without emitting files |
| `pnpm db:push` | Push the Drizzle schema to the database |
| `pnpm db:generate` | Generate a Drizzle migration |
| `pnpm db:migrate` | Apply pending migrations |
| `pnpm db:studio` | Open Drizzle Studio |
| `pnpm music:upload` | Upload new songs from `.music/` |
| `pnpm assets:upload` | Upload the tree model and loader WASM to the CDN |
| `pnpm lottie:build` | Rebuild the loader animation |

## Project structure

| Path | Contents |
| --- | --- |
| `src/app/` | Next.js pages, metadata, and the tRPC route |
| `src/views/` | Home, tree, guide, and code screens |
| `src/components/` | Panels, modals, music picker, loaders, and small UI pieces |
| `src/three/` | 3D scene: tree, decorations, gifts, pets, sound box |
| `src/lib/` | API client, translations, music cache and search, sound, audio analyser |
| `src/server/` | tRPC routers, Drizzle schema, data access, encryption |
| `scripts/` | Upload scripts, loader build, database and server helpers |
| `shared/` | SEO copy and shared helpers |
| `public/` | Icons, fonts, tree model, and loader animation |
| `docs/` | Deployment and security checklists |
| `brand/` | Logo files and brand guidelines |

## Deployment

[DEPLOYMENT.md](docs/DEPLOYMENT.md) covers the standalone Docker image, Compose stack, nginx, Cloudflare, and GitHub Actions pipeline. Security notes live in [SECURITY.md](SECURITY.md) and [CLOUDFLARE-SECURITY-CHECK.md](docs/CLOUDFLARE-SECURITY-CHECK.md).

## License

BeeWishes is released under the GNU LGPL v2.1. See [LICENSE](LICENSE) for the full text.

Questions or feedback: [contact@beewishes.app](mailto:contact@beewishes.app).
