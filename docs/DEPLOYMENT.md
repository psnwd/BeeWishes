# Deployment

BeeWishes ships as a single Next.js standalone container behind Caddy with PostgreSQL, orchestrated by Docker Compose and deployed from GitHub Actions to a VPS.

```
Internet :80/:443
        │
   ┌────▼────┐   edge network (public egress, no DB access)
   │  Caddy  │   automatic HTTPS, body-size limit, forwarding headers
   └────┬────┘
        │ app:3000
   ┌────▼──────────────────────────┐
   │ app (Next.js standalone)      │   non-root, read-only rootfs,
   │   └─ migrate (one-shot)       │   cap_drop ALL, persistent data volume
   └────┬──────────────────────────┘
        │ backend network (internal: true, no internet)
   ┌────▼────┐
   │  db     │   PostgreSQL 17, not published to the host
   └─────────┘
```

- `compose.yaml` defines `migrate`, `app`, `db` and `caddy`. Only Caddy publishes ports.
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

# Generate a deploy keypair on your workstation; put the public key on the VPS.
ssh-keygen -t ed25519 -C "beewishes-deploy" -f ~/.ssh/beewishes_deploy
# Append ~/.ssh/beewishes_deploy.pub to /home/deploy/.ssh/authorized_keys on the VPS.

# Host key for the workflow. Verify the fingerprint out-of-band before trusting it.
ssh-keyscan -H -p 22 YOUR_VPS_HOST > known_hosts.txt
ssh-keygen -lf known_hosts.txt
```

Firewall only the public ports. The app (3000) and PostgreSQL (5432) must never be published:

```bash
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow OpenSSH        # or your custom SSH port
sudo ufw allow 80/tcp         # ACME HTTP-01 + redirect
sudo ufw allow 443/tcp        # HTTPS
sudo ufw allow 443/udp        # HTTP/3 (QUIC)
sudo ufw enable
```

Point DNS `A`/`AAAA` records at the VPS for `APP_DOMAIN` before the first deploy so Caddy can obtain a certificate.

## 2. Production `.env` on the VPS

Copy [`deploy/production.env.example`](../deploy/production.env.example) to `/opt/beewishes/.env`, owned by `deploy` with mode `600`:

```bash
sudo -u deploy install -m 600 /dev/null /opt/beewishes/.env
sudo -u deploy nano /opt/beewishes/.env
```

Fill in:

| Variable | Notes |
| --- | --- |
| `APP_DOMAIN` | Hostname Caddy serves and requests a certificate for, e.g. `beewishes.app`. Must resolve to the VPS. |
| `SITE_URL` | Public origin, e.g. `https://beewishes.app` (no trailing slash). |
| `TURNSTILE_SITE_KEY` / `TURNSTILE_SECRET_KEY` | Cloudflare Turnstile keys. Both are required by Compose. |
| `TURNSTILE_HOSTNAMES` | Comma-separated hostnames returned by siteverify. Production values only — never `localhost` or `127.0.0.1`. |
| `POSTGRES_PASSWORD` | URL-safe secret, e.g. `openssl rand -hex 24`. |
| `ENCRYPTION_KEY` | 64 hex characters, e.g. `openssl rand -hex 32`. Back it up outside the VPS. |

Important:

- **Never rotate or lose `ENCRYPTION_KEY`.** It wraps all encrypted owner names, gift messages, thank-you notes and access-code hashes. Restoring only the database without this key leaves the data unreadable.
- Generate `POSTGRES_PASSWORD` as hex so it is safe inside the composed `DATABASE_URL`.
- The `.env` file is gitignored and is only read on the VPS. It is never passed as a Docker build argument.
- If you are migrating an existing database that used the file fallback, reuse the 64 hex characters from `data/encryption.key` as `ENCRYPTION_KEY` so old rows still decrypt.

## Cloudflare proxy setup

`beewishes.app` currently uses Cloudflare's nameservers with the orange-cloud proxy enabled. The Compose/Caddy setup supports this directly:

- **Real client IPs:** `deploy/Caddyfile` trusts Cloudflare's published edge ranges (checked 2026-12-22) and reads `CF-Connecting-IP` only when the TCP peer is one of those ranges. This keeps per-visitor rate limits and Turnstile `remoteip` accurate without letting direct clients spoof the header. If Cloudflare changes its ranges (`https://www.cloudflare.com/ips-v4` and `/ips-v6`), update the list in `deploy/Caddyfile`.
- **Origin TLS — choose one:**
  1. **Cloudflare Origin CA (recommended).** No ACME dependency. In Cloudflare, go to SSL/TLS → Origin Server → Create Certificate for `beewishes.app` (and `*.beewishes.app`), then on the VPS:
     ```bash
     sudo install -d -m 700 -o root -g root /opt/beewishes/certs
     sudo install -m 600 -o root -g root origin.pem /opt/beewishes/certs/origin.pem
     sudo install -m 600 -o root -g root origin.key /opt/beewishes/certs/origin.key
     sudo -u deploy tee /opt/beewishes/deploy/origin-ca/tls.caddy >/dev/null <<'EOF'
     tls /etc/caddy/certs/origin.pem /etc/caddy/certs/origin.key
     EOF
     ```
     Set Cloudflare SSL/TLS encryption mode to **Full (strict)**. Caddy picks up the extra `tls` directive through `deploy/origin-ca/*.caddy`; the deploy workflow never overwrites that directory, and `certs/` plus `deploy/origin-ca/` are gitignored and excluded from Docker builds. Caddy runs as root inside its container so it can read the root-owned `600` key files.
  2. **Let Caddy obtain a public certificate.** Point the proxied DNS records at the VPS while **Always Use HTTPS is off**, so the HTTP-01 challenge reaches Caddy through Cloudflare on port 80. Once Caddy has issued its certificate (watch `docker compose --env-file .env -f compose.yaml logs caddy`), turn Always Use HTTPS back on. If validation fails, use Origin CA instead.
- **DNS:** point only the names you serve (apex, optionally `www`) at the VPS and remove the old Porkbun parking records and unnecessary wildcard `*` record. Keep Postgres and the app unpublished.
- **Origin firewall:** while proxying, restrict ports 80/443 to Cloudflare's published IP ranges if your firewall setup allows it; otherwise Caddy's trusted-proxy check still prevents IP spoofing. Restrict SSH to your admin addresses where possible.
- **Edge settings:** Full (strict), Minimum TLS 1.2 (1.3 if no legacy clients), TLS 1.3 on, Automatic HTTPS Rewrites on, Always Use HTTPS + HSTS once origin TLS works, 0-RTT off. Disable Rocket Loader, Auto Minify and Email Address Obfuscation (they can break Next.js hydration). If Bot Fight Mode is enabled, exclude `/api/*` or test that browser API calls are not challenged. Turnstile widget hostnames should be only `beewishes.app` and optionally `www.beewishes.app` — never localhost.

## 3. GitHub repository configuration

Settings → **Environments** → create **`production`** (recommended: add required reviewers so a push to `main` waits for approval before touching the VPS).

Settings → **Secrets and variables → Actions**:

| Type | Name | Value |
| --- | --- | --- |
| Variable | `VPS_HOST` | VPS hostname or IP address |
| Variable | `VPS_PORT` | SSH port (defaults to `22`) |
| Variable | `VPS_USER` | `deploy` (defaults to `deploy`) |
| Variable | `VPS_DEPLOY_PATH` | `/opt/beewishes` (defaults to `/opt/beewishes`) |
| Variable | `APP_DOMAIN` | Public hostname, used for the environment URL |
| Secret | `VPS_SSH_KEY` | Full private key generated above (`beewishes_deploy`) |
| Secret | `VPS_KNOWN_HOSTS` | Contents of the verified `known_hosts.txt` |

Store the secrets on the `production` environment (or repository-wide if you prefer). The workflow uses `StrictHostKeyChecking=yes` with this file — it never disables host-key verification.

The first successful image job creates the `beewishes` package in GHCR and links it to the repository. During deployment the workflow logs in to GHCR on the VPS with the job's short-lived `GITHUB_TOKEN` (scoped to `packages: read`) and logs out afterwards. If you want to pull the image manually from the VPS, either make the package public (it contains no secrets) or log in with a read-only token that has `read:packages`.

## 4. Deploying

Push to `main` or run the **CI/CD** workflow manually (`workflow_dispatch`) on `main`:

1. `verify` installs with the frozen lockfile, applies migrations twice against a disposable PostgreSQL service, typechecks and builds.
2. On pull requests, `image` proves the Docker build works without pushing and without any write permissions. On `main` (and manual runs on `main`), `publish` builds the Docker image, pushes `sha-<commit>` (and `latest`) to GHCR, and attaches provenance/SBOM metadata.
3. `deploy` (behind the `production` environment) copies `compose.yaml`, `deploy/Caddyfile` and `deploy/deploy.sh` to the VPS, logs in to GHCR, then `deploy/deploy.sh`:
   - pulls the immutable `sha-<commit>` image;
   - runs `docker compose up -d --remove-orphans` — the one-shot `migrate` container finishes before `app` starts, and `app` must become healthy before `caddy` starts;
   - waits for both `app` and `caddy` health checks, reloads Caddy, then logs out of GHCR.

No manual build happens on the VPS. The only files the workflow writes there are the compose file, Caddyfile and deploy script; secrets stay in `/opt/beewishes/.env`.

### Rollback

Images are tagged by commit SHA. To roll back, log in to GHCR on the VPS (if the package is private) and run the deploy script with an older tag:

```bash
cd /opt/beewishes
docker login ghcr.io -u YOUR_GITHUB_USER --password-stdin
DEPLOY_PATH=/opt/beewishes IMAGE=ghcr.io/psnwd/beewishes:sha-<old-commit-sha> bash deploy/deploy.sh
docker logout ghcr.io
```

Rollback does not revert database migrations. Keep new migrations additive/backward-compatible for at least one release (the migration runner refuses to continue if an already-applied file was edited).

## 5. Local Docker smoke test

The same stack can be built locally with a separate env file. Create `.env.compose` (gitignored by the `.env.*` rule), based on `deploy/production.env.example`, with `APP_DOMAIN=localhost`, Cloudflare's test Turnstile keys and `TURNSTILE_HOSTNAMES=localhost`, then:

```bash
docker build -t beewishes:local .
docker compose --env-file .env.compose up -d
curl -fsSk https://localhost/api/health  # -k only for Caddy's local self-signed CA
docker compose --env-file .env.compose logs -f app
docker compose --env-file .env.compose down
```

Do not reuse the local `.env` from `pnpm dev` for Compose — it has different database host settings and may contain development-only Turnstile hostnames.

## 6. Operations

Run Compose commands from `/opt/beewishes` with `--env-file .env`:

```bash
# Status and logs
docker compose --env-file .env -f compose.yaml ps
docker compose --env-file .env -f compose.yaml logs -f app caddy
docker compose --env-file .env -f compose.yaml logs --tail=100 migrate

# Health (should return {"ok":true}; no counts or secrets are exposed)
curl -fsS https://beewishes.app/api/health

# Edit .env, then recreate affected containers
docker compose --env-file .env -f compose.yaml up -d
```

### Backups

Back up PostgreSQL, the app data volume and your `ENCRYPTION_KEY` (kept separately, e.g. in a password manager) on a schedule:

```bash
cd /opt/beewishes
mkdir -p ~/beewishes-backups
docker compose --env-file .env -f compose.yaml exec -T db \
  pg_dump -U beewishes -d beewishes -Fc > ~/beewishes-backups/db-$(date -u +%Y%m%dT%H%M%SZ).dump
docker run --rm -v beewishes_app_data:/data -v ~/beewishes-backups:/backup alpine \
  tar czf /backup/app-data-$(date -u +%Y%m%dT%H%M%SZ).tgz -C /data .
```

Copy backups off the VPS. To restore, start only `db`, load the dump with `pg_restore --clean --if-exists`, then start the full stack (migrations run automatically). `ENCRYPTION_KEY` must be the same key that was used when the dump was created.

### Uploading music

`UPLOADTHING_TOKEN` is only needed by the `pnpm music:upload` CLI, not by the running app, so it is intentionally not passed into the app container. Run it from a trusted development machine against the production database. Port 5432 is not published, so tunnel through the VPS to the `db` container's internal address:

```bash
# On the VPS (or via ssh): print the db container's internal IP.
DB_IP=$(docker compose --env-file .env -f compose.yaml ps -q db | xargs docker inspect -f '{{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}')

# On your machine: forward localhost:5433 to that address through SSH.
ssh -N -L 5433:"$DB_IP":5432 deploy@YOUR_VPS_HOST

# In another terminal, from the repo:
DATABASE_URL='postgresql://beewishes:<POSTGRES_PASSWORD>@127.0.0.1:5433/beewishes' \
UPLOADTHING_TOKEN='...' pnpm music:upload -- --dry-run
```

Remove `--dry-run` once the preview looks right, and close the SSH tunnel when finished. The upload writes only to PostgreSQL and UploadThing; it does not need files on the VPS.

## 7. Public-repository security checklist

The repository is public, so also enable these in GitHub (Settings → Code security / Branches / Actions):

- **Private vulnerability reporting** (Settings → Code security) so the advisory link in `SECURITY.md` works.
- **Secret scanning** and **Push protection** (blocks accidental credential pushes).
- **Dependabot alerts** and **Dependabot security updates** (version updates are configured in `.github/dependabot.yml`).
- **CodeQL**: the `CodeQL` workflow runs on PRs, `main` and weekly. If default CodeQL setup is also enabled, keep only one of the two.
- **Branch protection** for `main`: require pull requests and reviews, require status checks (`verify`, `CodeQL`), block force pushes and deletions, require conversation resolution.
- **Actions hardening**: default `GITHUB_TOKEN` permissions read-only (the workflows already declare per-job permissions), require approval for first-time contributors, and consider limiting Actions to GitHub-authored and the allowlisted actions in the workflows (all pinned to full commit SHAs).
- Never commit `.env*`, `data/`, `.music/`, dumps, private keys or generated encryption keys. If a secret is exposed, rotate it first (database password, Turnstile secret, UploadThing token, SSH key), then clean history; deleting the commit is not enough.
- Keep the `ENCRYPTION_KEY` backup separate from database backups.

## 8. Troubleshooting

- **`Set X in .env` / compose fails to start** — a required variable in `/opt/beewishes/.env` is missing or empty. The Compose error names the variable.
- **App unhealthy** — check `docker compose --env-file .env -f compose.yaml logs app migrate`. Common causes: wrong `POSTGRES_PASSWORD` after the volume was initialized (Postgres ignores a later env change), migration failure, or missing `ENCRYPTION_KEY`.
- **Caddy fails to get a certificate** — DNS does not point at the VPS, ports 80/443 are blocked, or another service is bound to 80/443. Check `docker compose --env-file .env -f compose.yaml logs caddy`.
- **GHCR pull denied** — the `publish` job did not push (check job logs/permissions) or the package visibility/token is wrong. The workflow logs in with `packages: read` for the job and logs out after deploying.
- **SSH host key verification failed** — regenerate `VPS_KNOWN_HOSTS` from the real VPS and update the secret; do not disable verification.
- **Rate limiting** is per app process in memory. The Compose setup runs one app replica; if you scale out, move rate limiting to a shared store (e.g. Redis) first.
