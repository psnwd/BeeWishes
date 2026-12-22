# Security Policy

BeeWishes is a public repository, and the live site holds private messages that people write to each other. Please help keep both the code and the deployed service safe.

## Reporting a vulnerability

Do **not** open a public issue for security problems.

Use GitHub's private vulnerability reporting:

<https://github.com/psnwd/BeeWishes/security/advisories/new>

You can also email **contact@beewishes.app** (please avoid posting details publicly).

These contact details are also published in machine-readable form at <https://beewishes.app/.well-known/security.txt> (RFC 9116).

Please include:

- a description of the issue and its impact;
- steps to reproduce or a proof of concept;
- the affected URL, commit or component;
- any suggested fix, if you have one.

This is a volunteer-run project, so responses are best-effort. Please give us a reasonable window to fix the issue before publishing details.

### Testing rules

- Only test against your own trees and accounts, or a local copy of the app.
- Do not access, modify or download other people's gifts, messages or access codes.
- Do not run denial-of-service, spam, brute-force or automated scanning against the production site.
- Do not use real user data in reports.

## Secrets and the public repository

Never commit:

- `.env` or any other environment file (`deploy/*.env` included);
- `data/` (including `data/encryption.key`) or database dumps/backups;
- `.music/` or other private media;
- SSH private keys, API tokens, service-account files or certificates.

Only the checked-in `.example` templates belong in git. The deployment `.env` lives on the VPS and is read at runtime; Docker builds never receive production secrets.

If a secret is committed or pushed by mistake:

1. Rotate it immediately (database password, `ENCRYPTION_KEY`, Turnstile secret, UploadThing token, SSH key, GitHub token).
2. Remove it from the repository and, because the repo is public, assume it was already scraped. Deleting the commit is not sufficient; purge history with `git filter-repo` and force-push with maintainer coordination.
3. Rotate dependent credentials if the same value was reused elsewhere.

Losing or changing `ENCRYPTION_KEY` makes existing encrypted data unreadable. Back it up separately from database backups.

## Production security baseline

The deployment in this repository includes:

- non-root app container with a read-only root filesystem, all Linux capabilities dropped and `no-new-privileges`;
- external PostgreSQL reached via `DATABASE_URL`; the Compose stack ships no database container or published database port;
- nginx public ingress on the host with TLS, HSTS, request-body limit and Cloudflare-aware client-IP forwarding headers; the app container is published on loopback (`127.0.0.1:3100`) only;
- Turnstile required for tree creation and gift sending in the production Compose stack;
- CSP, `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy` and no `X-Powered-By`;
- AES-256-GCM field encryption with HKDF-derived keys for owner names, messages and tokens;
- GitHub Actions pinned to commit SHAs, least-privilege job permissions, frozen lockfiles, SSH host-key verification and short-lived GHCR credentials;
- CodeQL, dependency review, Dependabot and frozen-lockfile CI checks.

Repository maintainers should also enable secret scanning with push protection, Dependabot alerts/security updates, branch protection for `main`, required reviewers on the `production` environment, and least-privilege default `GITHUB_TOKEN` settings. See [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md#8-public-repository-security-checklist).

## Supported versions

Only the current `main` branch and the latest deployed release are supported. Fixes are not backported to older commits.
