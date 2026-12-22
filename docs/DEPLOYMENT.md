# Deployment

BeeWishes ships as a single Next.js standalone container behind the host's **nginx** reverse proxy, orchestrated by Docker Compose and deployed from GitHub Actions to a VPS. PostgreSQL is an **external database** reached through `DATABASE_URL`; there is no database container in this stack.

```
Internet :80/:443 (Cloudflare proxied)
        |
        v
   +---------+   TLS (Let's Encrypt), body-size limit, Cloudflare real-IP
   |  nginx  |   host service, shared with other sites on the VPS
   +----+----+
        | proxy_pass http://127.0.0.1:3100
   +----v--------------------------+   non-root, read-only rootfs,
   | app (Next.js standalone)      |   cap_drop ALL, healthcheck
   |   +- migrate (one-shot)       |   persistent /app/data volume
   +---------------+---------------+
                   | DATABASE_URL (host.docker.internal:5432)
                   v
        existing PostgreSQL engine on the host
```

- `compose.yaml` defines only `migrate` and `app`; the app publishes `127.0.0.1:3100` (loopback) and nginx is the only public ingress. No database container, database port or database volume is created by this stack.
- `Dockerfile` builds a digest-pinned, multi-stage image. The runner contains only the standalone server, static assets, Drizzle migrations and the migration script. It runs as UID/GID 1001 (`nextjs`).
- `.dockerignore` and the Dockerfile's own cleanup steps keep `.env*`, `data/`, `.music/` and other local state out of the image.
- CI builds `ghcr.io/<owner>/<repo>:sha-<commit>` on pushes to `main`, then the deploy job SSHes to the VPS with a pinned host key and an ephemeral GHCR token.

## 1. VPS preparation

Use a current Ubuntu/Debian VPS with Docker Engine and the Compose plugin installed from Docker's official repository. Then:

```bash
# Dedicated deploy user (Docker access is effectively root-equivalent, so
# protect this account's SSH key and do not reuse it elsewhere).
sudo adduser --disabled-password --gecos "" deploy
sudo usermod -aG docker deploy
sudo install -d -o deploy -g deploy -m 755 /opt/beewishes /opt/beewishes/deploy

# Generate a deploy keypair on your workstation (empty passphrase: CI cannot
# unlock an encrypted key; keep the private key only in GitHub secrets).
ssh-keygen -t ed25519 -C "beewishes-deploy" -f ~/.ssh/beewishes_deploy -N ""
# Append ~/.ssh/beewishes_deploy.pub to /home/deploy/.ssh/authorized_keys on the VPS.

# Host key for the workflow. Verify the fingerprint out-of-band before trusting it.
ssh-keyscan -H -p 22 YOUR_VPS_HOST > known_hosts.txt
ssh-keygen -lf known_hosts.txt
```

`/opt/beewishes` (and the `.env` inside it) must be owned by `deploy` so the deploy job can copy `compose.yaml`/`deploy/deploy.sh` and update `DATABASE_URL`:

```bash
sudo chown -R deploy:deploy /opt/beewishes
```

### nginx + TLS

Install the site from [`deploy/nginx-beewishes.conf`](../deploy/nginx-beewishes.conf) (it proxies to `127.0.0.1:3100`, trusts Cloudflare's published edge ranges for real client IPs and sets HSTS/forwarding headers):

```bash
sudo cp deploy/nginx-beewishes.conf /etc/nginx/sites-available/beewishes
sudo ln -sf /etc/nginx/sites-available/beewishes /etc/nginx/sites-enabled/beewishes
sudo nginx -t && sudo systemctl reload nginx
```

TLS certificates live in `/etc/ssl/beewishes/` and are issued with certbot (webroot `/var/www/certbot`, HTTP-01). Point DNS `A`/`AAAA` records for the domain at the VPS first (with Cloudflare "Always Use HTTPS" off long enough for the challenge), then run:

```bash
sudo certbot certonly --webroot -w /var/www/certbot \
  -d beewishes.app -d www.beewishes.app \
  --non-interactive --agree-tos --register-unsafely-without-email \
  --deploy-hook /usr/local/sbin/beewishes-deploy-cert.sh
```

The deploy hook copies the renewed `fullchain.pem`/`privkey.pem` to `/etc/ssl/beewishes/beewishes.pem|key` and reloads nginx. If you prefer a Cloudflare Origin CA certificate instead, install it at the same paths (`600 root:root`) and set Cloudflare SSL/TLS to **Full (strict)**.

Firewall only the public ports. The app (3100) must never be published beyond loopback; the existing PostgreSQL engine is on the host and containers reach it through `host.docker.internal`:

```bash
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow OpenSSH        # or your custom SSH port
sudo ufw allow 80/tcp         # ACME HTTP-01 + redirect
sudo ufw allow 443/tcp        # HTTPS
# Containers on Docker networks must be able to reach the host-published
# PostgreSQL port (host.docker.internal = host gateway). Private ranges only.
sudo ufw allow from 172.16.0.0/12 to any port 5432 proto tcp comment 'docker containers -> host postgres'
sudo ufw allow from 192.168.0.0/16 to any port 5432 proto tcp comment 'docker containers -> host postgres'
sudo ufw enable
```

If PostgreSQL runs on a different host or is a managed service, skip the ufw rule and use that host's TLS connection URL in `DATABASE_URL`.

## 2. Existing database

This stack does **not** create a database. Point `DATABASE_URL` at the existing, already-initialised PostgreSQL database (on the shared VPS engine, database `xmas_site` in the host's `essencer` Postgres container). Create a dedicated login role for the app and make it the owner of the existing tables so future migrations can alter them:

```sql
-- as a superuser on the existing engine (e.g. `docker exec -u postgres essencer psql`)
CREATE ROLE beewishes LOGIN PASSWORD '<strong-password>';
ALTER DATABASE xmas_site OWNER TO beewishes;
-- then, connected to xmas_site:
GRANT CONNECT, CREATE, TEMPORARY ON DATABASE xmas_site TO beewishes;
GRANT USAGE, CREATE ON SCHEMA public TO beewishes;
ALTER TABLE public.trees OWNER TO beewishes;
ALTER TABLE public.gifts OWNER TO beewishes;
ALTER TABLE public.music_tracks OWNER TO beewishes;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO beewishes;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO beewishes;
```

Use `host.docker.internal` as the hostname in `DATABASE_URL` when PostgreSQL is published on the same VPS (the compose services map `host.docker.internal` to `host-gateway`):

```
DATABASE_URL=postgresql://beewishes:<password>@host.docker.internal:5432/xmas_site
```

`scripts/migrate.mjs` is idempotent on an existing schema (`CREATE TABLE IF NOT EXISTS` / guarded constraints) and records the single migration in `beewishes_migrations`; the `migrate` container runs before `app` on every deploy. Back up the database before the first switch.

## 3. Production `.env` on the VPS

Copy [`deploy/production.env.example`](../deploy/production.env.example) to `/opt/beewishes/.env`, owned by `deploy` with mode `600`:

```bash
sudo -u deploy install -m 600 /dev/null /opt/beewishes/.env
sudo -u deploy nano /opt/beewishes/.env
```

Fill in:

| Variable | Notes |
| --- | --- |
| `SITE_URL` | Public origin, e.g. `https://beewishes.app` (no trailing slash). |
| `TURNSTILE_SITE_KEY` / `TURNSTILE_SECRET_KEY` | Cloudflare Turnstile keys. Both are required by Compose. |
| `TURNSTILE_HOSTNAMES` | Comma-separated hostnames returned by siteverify. Production values only - never `localhost` or `127.0.0.1`. |
| `DATABASE_URL` | URL of the existing PostgreSQL database (see Section 2). Can be kept in the GitHub secret of the same name instead: the deploy workflow uploads it and `deploy.sh` writes it into `.env` on every release. |
| `ENCRYPTION_KEY` | 64 hex characters, e.g. `openssl rand -hex 32`. Back it up outside the VPS. |
| `PG_POOL_MAX` | Optional PostgreSQL pool size per app process (default `10`). |

Important:

- **Never rotate or lose `ENCRYPTION_KEY`.** It wraps all encrypted owner names, gift messages, thank-you notes and access-code hashes. Restoring only the database without this key leaves the data unreadable.
- The `.env` file is gitignored and is only read on the VPS. It is never passed as a Docker build argument. Only `DATABASE_URL` is refreshed from the `DATABASE_URL` GitHub secret; every other line is preserved by `deploy.sh`.
- If an earlier deployment created a duplicate database container/volume and the data was already in the existing database, export the duplicate once (`pg_dump`) before removing it, and keep the existing database untouched. Never remove the old engine's volume.

## Cloudflare proxy setup

`beewishes.app` uses Cloudflare's nameservers with the orange-cloud proxy enabled. The nginx site supports this directly:

- **Real client IPs:** `deploy/nginx-beewishes.conf` trusts Cloudflare's published edge ranges and reads `CF-Connecting-IP` only when the TCP peer is one of those ranges. This keeps per-visitor rate limits and Turnstile `remoteip` accurate without letting direct clients spoof the header. If Cloudflare changes its ranges (`https://www.cloudflare.com/ips-v4` and `/ips-v6`), update the list in the nginx site.
- **DNS:** point only the names you serve (apex, optionally `www`) at the VPS. Keep the app loopback-only.
- **Origin firewall:** restrict ports 80/443 to Cloudflare's published IP ranges if your firewall setup allows it. Restrict SSH to your admin addresses where possible.
- **Edge settings:** Full (strict), Minimum TLS 1.2 (1.3 if no legacy clients), TLS 1.3 on, Automatic HTTPS Rewrites on, Always Use HTTPS + HSTS once origin TLS works, 0-RTT off. Disable Rocket Loader, Auto Minify and Email Address Obfuscation (they can break Next.js hydration). If Bot Fight Mode is enabled, exclude `/api/*` or test that browser API calls are not challenged. Turnstile widget hostnames should be only `beewishes.app` and optionally `www.beewishes.app` - never localhost.

## 4. GitHub repository configuration

Settings > **Environments** > create **`production`** (recommended: add required reviewers so a push to `main` waits for approval before touching the VPS).

Settings > **Secrets and variables > Actions**:

| Type | Name | Value |
| --- | --- | --- |
| Secret | `VPS_HOST` | VPS hostname or IP address (required; a repository/environment variable with the same name also works) |
| Secret | `VPS_PORT` | SSH port (optional, defaults to `22` when unset) |
| Secret | `VPS_USER` | SSH user (optional, defaults to `deploy` when unset) |
| Secret | `VPS_DEPLOY_PATH` | Deployment directory (optional, defaults to `/opt/beewishes` when unset) |
| Secret | `VPS_SSH_KEY` | Full private key generated above (`beewishes_deploy`, unencrypted) |
| Secret | `DATABASE_URL` | PostgreSQL URL of the existing database; synced into `/opt/beewishes/.env` on each deploy (optional - if unset the existing `.env` value is kept; an unreachable URL is rejected before `.env` is touched) |
| Variable | `APP_DOMAIN` | Public hostname, used for the environment URL (not sensitive) |

Store all secrets on the `production` environment (recommended, so only the deploy job can read them) or repository-wide if you prefer. `VPS_PORT`, `VPS_USER` and `VPS_DEPLOY_PATH` are optional - leave them unset to use the defaults shown above. An old `VPS_KNOWN_HOSTS` secret is no longer used and can be deleted.

SSH host keys are **pinned in [`deploy/known_hosts`](../deploy/known_hosts)** (host public keys are not secrets). The workflow checks `VPS_HOST` against that file and connects with `StrictHostKeyChecking=yes` - host-key verification is never disabled. If the VPS is rebuilt or its host keys rotate, rescan and commit the new file (verify the fingerprints out-of-band first):

```bash
ssh-keyscan -H -p 22 YOUR_VPS_HOST | grep -v '^#' > /tmp/known_hosts
ssh-keygen -lf /tmp/known_hosts   # compare with the fingerprints in deploy/known_hosts
```

If the deploy job stops at **Configure SSH**, the step log names the missing setting. Application secrets other than `DATABASE_URL` (`ENCRYPTION_KEY`, Turnstile keys) live only in `/opt/beewishes/.env` on the VPS.

The first successful image job creates the `beewishes` package in GHCR and links it to the repository. During deployment the workflow logs in to GHCR on the VPS with the job's short-lived `GITHUB_TOKEN` (scoped to `packages: read`) and logs out afterwards. If you want to pull the image manually from the VPS, either make the package public (it contains no secrets) or log in with a read-only token that has `read:packages`.

## 5. Deploying

Push to `main` or run the **CI/CD** workflow manually (`workflow_dispatch`) on `main`:

1. `verify` installs with the frozen lockfile, applies migrations twice against a disposable PostgreSQL service, typechecks and builds.
2. On pull requests, `image` proves the Docker build works without pushing and without any write permissions. On `main` (and manual runs on `main`), `publish` builds the Docker image, pushes `sha-<commit>` (and `latest`) to GHCR, and attaches provenance/SBOM metadata.
3. `deploy` (behind the `production` environment) copies `compose.yaml` and `deploy/deploy.sh` to the VPS, uploads `DATABASE_URL` from the secret (if set), logs in to GHCR, then `deploy/deploy.sh`:
   - updates `DATABASE_URL` in `/opt/beewishes/.env` (keeping every other line);
   - pulls the immutable `sha-<commit>` image;
   - runs `docker compose up -d --remove-orphans` - the one-shot `migrate` container runs against the existing database and must succeed before `app` starts;
   - waits for the `app` health check (`/api/health`), then exits; nginx keeps proxying `127.0.0.1:3100` untouched.

No manual build happens on the VPS. The only files the workflow writes there are the compose file, the deploy script and the `DATABASE_URL` line in `.env`.

### Rollback

Images are tagged by commit SHA. To roll back, log in to GHCR on the VPS (if the package is private) and run the deploy script with an older tag:

```bash
cd /opt/beewishes
docker login ghcr.io -u YOUR_GITHUB_USER --password-stdin
DEPLOY_PATH=/opt/beewishes IMAGE=ghcr.io/psnwd/beewishes:sha-<old-commit-sha> bash deploy/deploy.sh
docker logout ghcr.io
```

Rollback does not revert database migrations. Keep new migrations additive/backward-compatible for at least one release (the migration runner refuses to continue if an already-applied file was edited).

## 6. Local Docker smoke test

The same stack can be built locally with a separate env file. Create `.env.compose` (gitignored by the `.env.*` rule), based on `deploy/production.env.example`, pointing `DATABASE_URL` at a local PostgreSQL database and using Cloudflare's test Turnstile keys / `TURNSTILE_HOSTNAMES=localhost`, then:

```bash
docker build -t beewishes:local .
docker compose --env-file .env.compose up -d
curl -fsS http://127.0.0.1:3100/api/health
docker compose --env-file .env.compose logs -f app
docker compose --env-file .env.compose down
```

Do not reuse the local `.env` from `pnpm dev` for Compose - it has different database host settings and may contain development-only Turnstile hostnames.

## 7. Operations

Run Compose commands from `/opt/beewishes` with `--env-file .env`:

```bash
# Status and logs
docker compose --env-file .env -f compose.yaml ps
docker compose --env-file .env -f compose.yaml logs -f app
docker compose --env-file .env -f compose.yaml logs --tail=100 migrate

# Health (should return {"ok":true}; no counts or secrets are exposed)
curl -fsS https://beewishes.app/api/health
curl -fsS -H 'Host: beewishes.app' http://127.0.0.1/api/health   # via nginx, no DNS

# Edit .env, then recreate affected containers
docker compose --env-file .env -f compose.yaml up -d

# nginx
sudo nginx -t && sudo systemctl reload nginx
```

### Backups

Back up three things: the external PostgreSQL database, the app data volume (`app_data`) and `ENCRYPTION_KEY` (kept separately, e.g. in a password manager).

- **Database:** use the database provider's automated backups/snapshots, or dump the existing database from the VPS:

  ```bash
  docker exec -u postgres essencer pg_dump -d xmas_site --no-owner \
    > /opt/beewishes/backups/xmas_site-$(date -u +%Y%m%dT%H%M%SZ).sql
  chmod 600 /opt/beewishes/backups/xmas_site-*.sql
  ```

  Restore into a fresh/empty database with `psql`; migrations are already tracked in the database, and `migrate` runs automatically on the next deploy.

- **App data volume:** only needed for local fallback/state; back it up from the VPS:

  ```bash
  cd /opt/beewishes
  mkdir -p backups
  docker run --rm -v beewishes_app_data:/data -v "$PWD/backups:/backup" alpine \
    tar czf /backup/app-data-$(date -u +%Y%m%dT%H%M%SZ).tgz -C /data .
  ```

Copy backups off the VPS and test a restore before you need it. `ENCRYPTION_KEY` must be the same key that was used when the dump was created.

### Heavy static assets (UploadThing CDN)

The two large binaries - the tree model (`christmas-tree.glb`, ~416 KB) and the dotLottie WASM runtime (~1.2 MB) - are served from UploadThing's CDN (`https://lmmxwstt3k.ufs.sh`, `Access-Control-Allow-Origin: *`, Brotli for the WASM) so origin egress for them is zero. The URLs live in `src/lib/cdnAssets.json` (read by `src/lib/cdnAssets.ts`):

```bash
pnpm assets:upload                 # upload changed files, write the manifest
pnpm assets:upload -- --force      # re-upload both
```

- CSP `connect-src` in `next.config.js` allows `https://utfs.io https://*.ufs.sh`; `script-src` already has `'wasm-unsafe-eval'`.
- `public/sw.js` caches the CDN responses (cache-first) so the tree and loader still work offline.
- The copies in `public/models/` and `public/lottie/` stay as local fallback (used when a manifest entry is missing or `NEXT_PUBLIC_TREE_MODEL_URL` / `NEXT_PUBLIC_LOTTIE_WASM_URL` overrides it). The tiny `.lottie` archive stays same-origin.
- `UPLOADTHING_TOKEN` is only needed by the `pnpm assets:upload` and `pnpm music:upload` CLIs, never by the running app.

### Uploading music

`UPLOADTHING_TOKEN` is only needed by the `pnpm music:upload` CLI, not by the running app, so it is intentionally not passed into the app container. Run it from a trusted development machine against the production database:

```bash
DATABASE_URL='postgresql://...' \
UPLOADTHING_TOKEN='...' pnpm music:upload -- --dry-run
```

Remove `--dry-run` once the preview looks right. The upload writes only to PostgreSQL and UploadThing; it does not need files on the VPS.

## 8. Public-repository security checklist

The repository is public, so also enable these in GitHub (Settings > Code security / Branches / Actions):

- **Private vulnerability reporting** (Settings > Code security) so the advisory link in `SECURITY.md` works.
- **Secret scanning** and **Push protection** (blocks accidental credential pushes).
- **Dependabot alerts** and **Dependabot security updates** (version updates are configured in `.github/dependabot.yml`).
- **CodeQL**: the `CodeQL` workflow runs on PRs, `main` and weekly. If default CodeQL setup is also enabled, keep only one of the two.
- **Branch protection** for `main`: require pull requests and reviews, require status checks (`verify`, `CodeQL`), block force pushes and deletions, require conversation resolution.
- **Actions hardening**: default `GITHUB_TOKEN` permissions read-only (the workflows already declare per-job permissions), require approval for first-time contributors, and consider limiting Actions to GitHub-authored and the allowlisted actions in the workflows (all pinned to full commit SHAs).
- Never commit `.env*`, `data/`, `.music/`, dumps, private keys or generated encryption keys. If a secret is exposed, rotate it first (database password, Turnstile secret, UploadThing token, SSH key), then clean history; deleting the commit is not enough.
- Keep the `ENCRYPTION_KEY` backup separate from database backups.

## 9. Troubleshooting

- **`Set X in .env` / compose fails to start** - a required variable in `/opt/beewishes/.env` is missing or empty. The Compose error names the variable.
- **App unhealthy** - check `docker compose --env-file .env -f compose.yaml logs app migrate`. Common causes: `DATABASE_URL` unreachable from the container (`host.docker.internal` -> host firewall must allow Docker networks to port 5432), wrong credentials, migration failure, or missing `ENCRYPTION_KEY`.
- **502 from nginx** - the app container is not listening on `127.0.0.1:3100` (check `docker compose ps`, health and `ss -ltnp | grep 3100`), or nginx was configured for a different upstream.
- **Deploy stops at Configure SSH / Copy compose files** - the step's error annotation names the cause: an unusable `VPS_SSH_KEY` (re-paste the unencrypted private key), a `VPS_HOST`/port mismatch with `deploy/known_hosts`, or an SSH probe failure (public key missing from `/home/deploy/.ssh/authorized_keys`). Make sure `/opt/beewishes` and its `.env` are owned by `deploy`.
- **Deploy fails at "Pull, migrate and restart services" with "uploaded DATABASE_URL cannot connect"** - the `DATABASE_URL` secret is not reachable from inside a container (use `host.docker.internal`, not `127.0.0.1`). `.env` and the running app were left untouched; fix the secret and re-run.
- **TLS certificate fails** - DNS must point at the VPS and port 80 must reach nginx's `/.well-known/acme-challenge/` webroot; temporarily disable Cloudflare "Always Use HTTPS" for the HTTP-01 challenge. Check `sudo certbot certificates` and `sudo nginx -t`.
- **GHCR pull denied** - the `publish` job did not push (check job logs/permissions) or the package visibility/token is wrong. The workflow logs in with `packages: read` for the job and logs out after deploying.
- **SSH host key verification failed** - the VPS host key changed or `VPS_HOST` is not in `deploy/known_hosts`; rescan, verify fingerprints out-of-band and update `deploy/known_hosts`; never disable verification.
- **Rate limiting** is per app process in memory. The Compose setup runs one app replica; if you scale out, move rate limiting to a shared store (e.g. Redis) first.
