# Deployment

BeeWishes ships as a single Next.js standalone container behind Caddy, orchestrated by Docker Compose and deployed from GitHub Actions to a VPS. PostgreSQL is an **external database** reached through `DATABASE_URL`; there is no database container in this stack.

```
Internet :80/:443
        |
        v
   +---------+   automatic HTTPS, body-size limit, client-IP forwarding
   |  Caddy  |   (trusts Cloudflare edges or direct visitors)
   +----+----+
        | app:3000 on a private Docker network
   +----v--------------------------+   non-root, read-only rootfs,
   | app (Next.js standalone)      |   cap_drop ALL, healthcheck
   |   +- migrate (one-shot)       |   persistent /app/data volume
   +---------------+---------------+
                   | DATABASE_URL (outbound TLS)
                   v
        external / managed PostgreSQL
```

- `compose.yaml` defines `migrate`, `app` and `caddy`. Only Caddy publishes ports; there is no database container, database port or database volume.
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

Firewall only the public ports. The app (3000) must never be published; the external database is reached only by outbound connections from the app and migration containers:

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
| `DATABASE_URL` | PostgreSQL connection URL from your existing/managed database. It must be reachable from the VPS; prefer TLS (`sslmode=require` or stronger). URL-encode special characters in the password, and wrap the value in single quotes if it contains `$`. |
| `ENCRYPTION_KEY` | 64 hex characters, e.g. `openssl rand -hex 32`. Back it up outside the VPS. |

Important:

- **Never rotate or lose `ENCRYPTION_KEY`.** It wraps all encrypted owner names, gift messages, thank-you notes and access-code hashes. Restoring only the database without this key leaves the data unreadable.
- The production database is external: point `DATABASE_URL` at it before the first deploy. The `migrate` container applies the schema before the app starts.
- If PostgreSQL runs on the VPS host itself, use `host.docker.internal` as the hostname in `DATABASE_URL` (mapped to the host gateway in `compose.yaml`); otherwise use the provider's normal hostname and TLS settings.
- If an earlier deployment of this repo used the bundled `db` container, its data remains in the `beewishes_db_data` Docker volume after you switch. Export it from the old container (`pg_dump`) and import it into the external database before removing that volume, or keep the old volume for rollback.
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
- **DNS:** point only the names you serve (apex, optionally `www`) at the VPS and remove the old Porkbun parking records and unnecessary wildcard `*` record. Keep the app unpublished (there is no local database container to expose).
- **Origin firewall:** while proxying, restrict ports 80/443 to Cloudflare's published IP ranges if your firewall setup allows it; otherwise Caddy's trusted-proxy check still prevents IP spoofing. Restrict SSH to your admin addresses where possible.
- **Edge settings:** Full (strict), Minimum TLS 1.2 (1.3 if no legacy clients), TLS 1.3 on, Automatic HTTPS Rewrites on, Always Use HTTPS + HSTS once origin TLS works, 0-RTT off. Disable Rocket Loader, Auto Minify and Email Address Obfuscation (they can break Next.js hydration). If Bot Fight Mode is enabled, exclude `/api/*` or test that browser API calls are not challenged. Turnstile widget hostnames should be only `beewishes.app` and optionally `www.beewishes.app` — never localhost.

## 3. GitHub repository configuration

Settings → **Environments** → create **`production`** (recommended: add required reviewers so a push to `main` waits for approval before touching the VPS).

Settings → **Secrets and variables → Actions**:

| Type | Name | Value |
| --- | --- | --- |
| Secret | `VPS_HOST` | VPS hostname or IP address (required; a repository/environment variable with the same name also works) |
| Secret | `VPS_PORT` | SSH port (optional, defaults to `22` when unset) |
| Secret | `VPS_USER` | SSH user (optional, defaults to `deploy` when unset) |
| Secret | `VPS_DEPLOY_PATH` | Deployment directory (optional, defaults to `/opt/beewishes` when unset) |
| Secret | `VPS_SSH_KEY` | Full private key generated above (`beewishes_deploy`) |
| Secret | `VPS_KNOWN_HOSTS` | Contents of the verified `known_hosts.txt` |
| Variable | `APP_DOMAIN` | Public hostname, used for the environment URL (not sensitive) |

Store all VPS secrets on the `production` environment (recommended, so only the deploy job can read them) or repository-wide if you prefer. `VPS_PORT`, `VPS_USER` and `VPS_DEPLOY_PATH` are optional - leave them unset to use the defaults shown above. The workflow also accepts repository/environment **variables** with the same names as a fallback. The workflow uses `StrictHostKeyChecking=yes` with the verified known-hosts file - it never disables host-key verification.

If the deploy job stops at **Configure SSH**, the step log names the missing setting. Add it under Settings → Environments → `production` → Environment secrets (or Settings → Secrets and variables → Actions) and re-run the workflow. Application secrets (`DATABASE_URL`, `ENCRYPTION_KEY`, Turnstile keys) do **not** belong in GitHub — they live only in `/opt/beewishes/.env` on the VPS.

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

Back up three things: the external PostgreSQL database, the app data volume (`app_data`) and `ENCRYPTION_KEY` (kept separately, e.g. in a password manager).

- **Database:** use your provider's automated backups/snapshots, or run `pg_dump` against the production `DATABASE_URL` from a machine with PostgreSQL 17 client tools:

  ```bash
  pg_dump "$PRODUCTION_DATABASE_URL" -Fc -f ~/beewishes-backups/db-$(date -u +%Y%m%dT%H%M%SZ).dump
  ```

  Restore with `pg_restore --clean --if-exists -d "$PRODUCTION_DATABASE_URL" <dump>`; migrations are already tracked in the database, and `migrate` runs automatically on the next deploy.

- **App data volume:** only needed for local fallback/state; back it up from the VPS:

  ```bash
  cd /opt/beewishes
  mkdir -p ~/beewishes-backups
  docker run --rm -v beewishes_app_data:/data -v ~/beewishes-backups:/backup alpine \
    tar czf /backup/app-data-$(date -u +%Y%m%dT%H%M%SZ).tgz -C /data .
  ```

Copy backups off the VPS and test a restore before you need it. `ENCRYPTION_KEY` must be the same key that was used when the dump was created.

### Uploading music

`UPLOADTHING_TOKEN` is only needed by the `pnpm music:upload` CLI, not by the running app, so it is intentionally not passed into the app container. Run it from a trusted development machine against the external production database:

```bash
DATABASE_URL='postgresql://user:password@db-host:5432/beewishes?sslmode=require' \
UPLOADTHING_TOKEN='...' pnpm music:upload -- --dry-run
```

Remove `--dry-run` once the preview looks right. The upload writes only to PostgreSQL and UploadThing; it does not need files on the VPS.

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
- **App unhealthy** - check `docker compose --env-file .env -f compose.yaml logs app migrate`. Common causes: `DATABASE_URL` unreachable from the container, wrong credentials or SSL mode, migration failure, or missing `ENCRYPTION_KEY`.
- **Deploy stops at Configure SSH** - add the missing `VPS_HOST` / `VPS_SSH_KEY` / `VPS_KNOWN_HOSTS` secret (Section 3) and re-run the workflow. Application env vars are not read by GitHub Actions; they are read by Compose from `/opt/beewishes/.env` on the VPS.
- **Caddy fails to get a certificate** — DNS does not point at the VPS, ports 80/443 are blocked, or another service is bound to 80/443. Check `docker compose --env-file .env -f compose.yaml logs caddy`.
- **GHCR pull denied** — the `publish` job did not push (check job logs/permissions) or the package visibility/token is wrong. The workflow logs in with `packages: read` for the job and logs out after deploying.
- **SSH host key verification failed** — regenerate `VPS_KNOWN_HOSTS` from the real VPS and update the secret; do not disable verification.
- **Rate limiting** is per app process in memory. The Compose setup runs one app replica; if you scale out, move rate limiting to a shared store (e.g. Redis) first.
