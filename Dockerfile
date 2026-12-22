# syntax=docker/dockerfile:1

# Pin the Node image by digest so every build uses reviewed base layers.
# Dependabot's docker ecosystem can bump the tag and digest together.
ARG NODE_IMAGE=node:24.24-bookworm-slim@sha256:57701ab7c5e907b8a28c043c4ae5dad66156fc2016bc05602f07d688cf2c0202

# hadolint ignore=DL3006
FROM ${NODE_IMAGE} AS base
ENV PNPM_HOME=/pnpm \
    PATH=/pnpm:$PATH
RUN npm install -g pnpm@10.15.0 --no-fund --no-audit
WORKDIR /app

# ---------------------------------------------------------------------------
# Dependencies (cached unless the lockfile changes)
# ---------------------------------------------------------------------------
FROM base AS deps
COPY package.json pnpm-lock.yaml ./
RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
    pnpm install --frozen-lockfile
# Stage a dereferenced copy of the `postgres` package (zero dependencies) so
# scripts/migrate.mjs can resolve it in the runner without copying all of
# node_modules or relying on standalone's internal dependency layout.
RUN mkdir -p /opt/migrate-deps/node_modules \
    && cp -RL /app/node_modules/postgres /opt/migrate-deps/node_modules/postgres

# ---------------------------------------------------------------------------
# Build (no real secrets or .env files are present in this stage)
# ---------------------------------------------------------------------------
FROM base AS builder
ENV NEXT_TELEMETRY_DISABLED=1 \
    SKIP_ENV_VALIDATION=1 \
    DATABASE_URL=postgresql://build:build@127.0.0.1:5432/beewishes

COPY --from=deps /app/node_modules ./node_modules
COPY . .
# .dockerignore keeps local env/data files out of the context. These checks
# and clean-up steps are a second line of defence so secrets can never be
# baked into the runner image.
RUN test ! -e .env \
    && test ! -e .env.local \
    && test ! -e .env.production \
    && pnpm build \
    && rm -rf .next/standalone/data .next/standalone/.env .next/standalone/.env.*

# ---------------------------------------------------------------------------
# Production runtime (minimal, non-root)
# ---------------------------------------------------------------------------
# hadolint ignore=DL3006
FROM ${NODE_IMAGE} AS runner
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0

# fontconfig + Liberation fonts keep server-rendered Open Graph cards legible.
# hadolint ignore=DL3008
RUN apt-get update \
    && apt-get install -y --no-install-recommends fontconfig fonts-liberation \
    && rm -rf /var/lib/apt/lists/* \
    && groupadd --system --gid 1001 nodejs \
    && useradd --system --uid 1001 --gid nodejs --home-dir /app --shell /usr/sbin/nologin nextjs \
    && install -d -o nextjs -g nodejs -m 700 /app/data

WORKDIR /app

COPY --from=builder --chown=nextjs:nodejs /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/drizzle ./drizzle
COPY --from=builder --chown=nextjs:nodejs /app/scripts/migrate.mjs ./scripts/migrate.mjs
# scripts/migrate.mjs resolves `postgres` from scripts/node_modules first,
# independent of the standalone server's hashed `.next/node_modules` layout.
COPY --from=deps --chown=nextjs:nodejs /opt/migrate-deps/node_modules/postgres ./scripts/node_modules/postgres

# Mount points used with the compose read-only root filesystem.
RUN install -d -o nextjs -g nodejs -m 755 /app/.next/cache

USER nextjs
EXPOSE 3000

HEALTHCHECK --interval=15s --timeout=5s --start-period=20s --retries=4 \
    CMD ["node", "-e", "fetch('http://127.0.0.1:' + (process.env.PORT || '3000') + '/api/health', { signal: AbortSignal.timeout(4000) }).then((res) => process.exit(res.ok ? 0 : 1)).catch(() => process.exit(1))"]

CMD ["node", "server.js"]
