# Cloudflare Security Check — beewishes.app

**Checked:** 2026-12-22 ~07:00 UTC (outside-in: public DNS, RDAP, TLS handshakes, HTTP probes, Cloudflare edge endpoints, local Turnstile config).
**Scope:** `beewishes.app`, `www.beewishes.app`, wildcard subdomains, public TLS/HTTP surface, DNS records, registrar data, local server-side Turnstile setup.
**Limitation:** no Cloudflare API token or dashboard access was available, so account-only settings (WAF managed rules, Bot Fight Mode, rate-limiting rules, SSL mode toggle, Always Use HTTPS toggle, HSTS toggle, 0-RTT, Rocket Loader/Auto Minify, API token scopes, audit log) could not be read or changed. Items inferred from outside behaviour are marked as inferred.

## Summary

| # | Finding | Severity | Status |
| --- | --- | --- | --- |
| 1 | HTTPS returns **525** for apex, `www` and every subdomain; HTTP serves the **Porkbun "Coming Soon" parked page**. DNS is still pointed at the parking origin, not the VPS. | Critical (availability) | Open — needs DNS/origin switch |
| 2 | Cloudflare edge accepts deprecated **TLS 1.0 / TLS 1.1** (negotiated `ECDHE-ECDSA-AES128-SHA` with OpenSSL legacy settings). | High | Open — set Minimum TLS Version to 1.2 |
| 3 | Wildcard `*.beewishes.app` is proxied; arbitrary subdomains resolve and proxy to the same origin. | Medium | Open — remove if unused |
| 4 | **DNSSEC is not enabled** (`DS` absent, `AD=false` for the zone). | Medium | Open — enable in Cloudflare + DS at Porkbun |
| 5 | Plain HTTP is not redirected at the edge; it returns the parked page with `200`. `.app` TLD HSTS preload protects browsers, but non-browser clients and HSTS-at-edge are not covered. | Medium/Low | Open — enable Always Use HTTPS + HSTS once origin works |
| 6 | No **CAA** record — any CA may issue certificates for the domain. | Low | Open |
| 7 | No **SPF / DMARC** TXT records (and no MX). Spoofed mail from the domain is not explicitly rejected. | Low | Open (if email is not planned, publish restrictive records) |
| 8 | Turnstile server config looks valid locally, but the live site cannot be tested while origin returns 525. | Info / unverified live | Verify after deploy |
| 9 | Edge certificate (Let's Encrypt, apex + `*.beewishes.app`), TLS 1.3, HTTP/3 advertisement, and registrar transfer/delete locks look good. | Pass | — |

## Evidence

### 1. Live origin is Porkbun parking; HTTPS fails with 525

- `https://beewishes.app/`, `https://www.beewishes.app/`, `https://beewishes.app/api/health`, `/robots.txt`, `/.env`, `/.git/config`, etc. all return Cloudflare **525 SSL handshake failed**.
- `http://beewishes.app/` returns `200` with:
  - title `beewishes.app — Coming Soon`
  - `Parked at Porkbun`
  - origin hints `X-Service: pixie-default`, `AWSALB` cookies
- `https://random-xyz-123.beewishes.app/` also returns 525; `http://random-xyz-123.beewishes.app/` redirects to `http://beewishes.app/`.
- DNS A/AAAA for apex, `www` and wildcard are Cloudflare anycast addresses (`104.21.2.231`, `172.67.129.201`, `2606:4700:...`), so the orange-cloud proxy is active, but the configured origin still serves the registrar parking page.

**Impact:** the BeeWishes app is not reachable over HTTPS; all app-level security headers, HSTS and Turnstile flows cannot be verified live.

### 2. Deprecated TLS versions accepted at the edge

Using OpenSSL with legacy cipher security level explicitly lowered (`ALL:@SECLEVEL=0`):

```
-tls1   => Protocol version: TLSv1   ; Ciphersuite: ECDHE-ECDSA-AES128-SHA
-tls1_1 => Protocol version: TLSv1.1 ; Ciphersuite: ECDHE-ECDSA-AES128-SHA
-tls1_2 => Protocol version: TLSv1.2 ; Ciphersuite: ECDHE-ECDSA-CHACHA20-POLY1305
-tls1_3 => Protocol version: TLSv1.3 ; Ciphersuite: TLS_AES_256_GCM_SHA384
```

Normal modern clients negotiate TLS 1.3, but the edge accepting TLS 1.0/1.1 with CBC/SHA-1 suites means the zone's **Minimum TLS Version** is not 1.2+. Cloudflare's dashboard setting overrides the account default; set it to TLS 1.2 (or 1.3).

### 3. Wildcard DNS

- `*.beewishes.app` A records exist and resolve to Cloudflare anycast IPs.
- `mail`, `ftp`, `direct`, `origin`, `dev`, `staging`, `api`, `cdn`, `vpn`, `admin`, `db`, `git`, `status`, random labels, etc. all return Cloudflare proxy addresses even where no service exists.
- No evidence of an actual service on those names today (they all land on the same 525/parking origin), but the wildcard widens the proxied surface and complicates HSTS/Turnstile/cookie scoping. Remove it unless a concrete need exists.

### 4. DNSSEC, CAA, mail authentication

Cloudflare DoH / Google DoH (`do=1`) results:

- `beewishes.app DS` → no answer; `A` query `AD=false`; `DNSKEY` → no answer. **DNSSEC not enabled.**
- `beewishes.app CAA` and `www.beewishes.app CAA` → no answer.
- `TXT`, `MX` and `_dmarc.beewishes.app TXT` → no answer.
- Nameservers: `love.ns.cloudflare.com`, `wilson.ns.cloudflare.com`.

### 5. HTTP / HSTS

- `http://beewishes.app/` returns `200` with the parked page, no redirect to HTTPS.
- `https://beewishes.app/` 525 response has no `Strict-Transport-Security` header (expected while no valid origin response).
- `hstspreload.org` API reports `preloaded` with `preloadedDomain: "app"` — this is the `.app` TLD preload, **not** a beewishes.app-specific submission. Browsers still upgrade to HTTPS due to the TLD, which is why HTTP appears broken rather than readable in browsers, but the edge should still enforce HTTPS explicitly.

### 6. Edge certificate, protocol and registrar

- Edge certificate: Let's Encrypt, subject `beewishes.app`, SAN `DNS:beewishes.app, DNS:*.beewishes.app`, valid `2026-12-22 04:49` → `2027-03-22 04:49` UTC; authorized chain, TLS 1.3 (`TLS_AES_256_GCM_SHA384`). HTTP/3 advertised via `alt-svc: h3=":443"`.
- RDAP: registered `2026-12-22`, expires `2027-12-22`, registrar Porkbun LLC, statuses include `client delete prohibited` and `client transfer prohibited`. Set auto-renew and registrar 2FA; one-year registration on a newly launched domain is easy to forget.
- No Cloudflare API token/credentials were present in the environment; `cloudflared` is installed locally but has no `~/.cloudflared` account config. No changes were made to the Cloudflare account.

### 7. Turnstile (local configuration only)

- Local app config endpoint reports `turnstileEnabled: true` with a real-format site key (not a Cloudflare test key).
- Server-side `siteverify` accepted the configured secret and rejected a dummy token with `invalid-input-response` rather than an invalid-secret error.
- Local `TURNSTILE_HOSTNAMES` intentionally includes `localhost`, `127.0.0.1`, `beewishes.app`, `www.beewishes.app`, `tindra.app`, `www.tindra.app`. **Production must use a separate `.env` containing only production hostnames** (as in `deploy/production.env.example`).
- Live widget rendering and a full token verification could not be tested because `https://beewishes.app` is returning 525. The Cloudflare dashboard widget hostname list cannot be read without API/dashboard access.

## Recommended Cloudflare configuration

### SSL/TLS (edge certificates)

- [ ] **SSL/TLS encryption mode:** Full (strict) — set now; 525 responses indicate the origin is currently failing the TLS handshake.
- [ ] **Minimum TLS Version:** TLS 1.2 (or TLS 1.3 if you do not need older clients).
- [ ] **TLS 1.3:** On.
- [ ] **Automatic HTTPS Rewrites:** On.
- [ ] **Always Use HTTPS:** On once the origin is serving a valid certificate. During first certbot (HTTP-01) issuance, keep it off or use Cloudflare Origin CA.
- [ ] **HSTS:** Enable after HTTPS works end-to-end: `max-age=31536000; includeSubDomains`; add `preload` only after confirming every subdomain serves valid HTTPS.
- [ ] **Opportunistic Encryption:** On. **0-RTT:** Off (tree/gift mutations are non-idempotent and 0-RTT is replayable).
- [ ] **Origin certificate:** use either the Let's Encrypt certificate issued by certbot (documented in `docs/DEPLOYMENT.md`) or a Cloudflare Origin CA certificate for `beewishes.app` / `*.beewishes.app` installed at `/etc/ssl/beewishes/beewishes.pem|key`; keep Full (strict).

### DNS

- [ ] Replace the Porkbun parking A/AAAA records for apex and `www` with the VPS address; keep the proxy on.
- [ ] Delete the wildcard `*` record unless it is explicitly needed for another origin.
- [ ] Enable **DNSSEC** in Cloudflare and add the DS record at Porkbun.
- [ ] Add a CAA record once you confirm the CAs Cloudflare uses for your zone (at minimum `letsencrypt.org`; include Cloudflare's other Universal SSL CAs such as `pki.goog`/`ssl.com` if they are in use), so random CAs cannot issue for the name.
- [ ] Email for the contact address `contact@beewishes.app`: either set up a mailbox/forwarding (plus SPF/DKIM/DMARC) for it, or, if the domain will not send or receive mail, publish restrictive records: `TXT @ "v=spf1 -all"`, `_dmarc "v=DMARC1; p=reject; rua=mailto:contact@beewishes.app"` and a null MX (`MX @ "."`). If you use DMARC reporting only while monitoring, keep `p=none` with `rua=mailto:contact@beewishes.app`.
- [ ] Refresh the Cloudflare IP ranges in `deploy/nginx-beewishes.conf` if Cloudflare changes `https://www.cloudflare.com/ips-v4` / `ips-v6`.

### Performance / compatibility / WAF (account dashboard)

- [ ] **Disable Rocket Loader, Auto Minify and Email Address Obfuscation** — they can break Next.js hydration and script CSP.
- [ ] **Brotli:** On. Do not cache `/api/*`; keep HTML dynamic (the app is user/tree specific).
- [ ] **Bot Fight Mode:** If enabled, add a skip rule for `/api/*` (browser tRPC calls can otherwise be challenged) and test tree creation/gift sending. Super Bot Fight Mode/managed challenges may also affect link previews or health checks.
- [ ] Review WAF managed rules and add a Cloudflare rate-limit rule for `/api/trpc/tree.create` and `/api/trpc/gift.create` in addition to the in-app limits.
- [ ] If you use Cloudflare API tokens: scope them to the minimum zone permissions needed (DNS edit only where required, no global API key), rotate them, and keep them out of the repo/VPS `.env` unless required at runtime.
- [ ] Enable Cloudflare account 2FA, audit-log review and email notifications for certificate/DNS changes; enable registrar 2FA and auto-renew at Porkbun.

## Repo changes made for Cloudflare

- `deploy/nginx-beewishes.conf` now trusts Cloudflare's published edge IP ranges and derives the real client IP from `CF-Connecting-IP` only when the peer is a Cloudflare edge address. `X-Real-IP` passed to the app is set from `$remote_addr` (overwritten by the real-IP module for Cloudflare peers), preserving per-visitor rate limits and Turnstile `remoteip` when proxied. Direct non-Cloudflare clients cannot spoof the header.
- TLS certificates live on the VPS in `/etc/ssl/beewishes/` (certbot or Cloudflare Origin CA); they are never copied by CI or baked into images.
- The deploy workflow copies `compose.yaml` and `deploy/deploy.sh` only; nginx and the certificates stay under host administration.
