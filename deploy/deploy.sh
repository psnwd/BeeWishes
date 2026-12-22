#!/usr/bin/env bash
# Runs on the VPS after the workflow has copied compose.yaml and this script
# into DEPLOY_PATH and uploaded .database_url.tmp (the DATABASE_URL secret, if
# set). nginx on the host keeps serving beewishes.app and proxies to
# 127.0.0.1:3100; this script only rolls the app + migration containers.
#
#   DEPLOY_PATH=/opt/beewishes IMAGE=ghcr.io/<owner>/<repo>:sha-<commit> bash deploy/deploy.sh
set -Eeuo pipefail

DEPLOY_PATH="${DEPLOY_PATH:-/opt/beewishes}"
IMAGE="${IMAGE:-}"

if [[ ! "$IMAGE" =~ ^ghcr\.io/[a-z0-9._/-]+:[A-Za-z0-9._-]+$ ]]; then
  echo "[deploy] IMAGE must be a lowercase ghcr.io reference with an explicit tag" >&2
  exit 2
fi

cd "$DEPLOY_PATH"

if [[ ! -f .env ]]; then
  echo "[deploy] missing $DEPLOY_PATH/.env (copy deploy/production.env.example and fill it in)" >&2
  exit 2
fi
if [[ ! -f compose.yaml ]]; then
  echo "[deploy] missing $DEPLOY_PATH/compose.yaml" >&2
  exit 2
fi

# Optional: sync DATABASE_URL from the GitHub secret (.database_url.tmp) into
# .env without touching any other value. The workflow always removes the
# temporary file afterwards; if it is missing, the existing .env value stays.
if [[ -f .database_url.tmp ]]; then
  new_url="$(tr -d '\r\n' < .database_url.tmp)"
  rm -f .database_url.tmp
  if [[ ! "$new_url" =~ ^postgres(ql)?://[^[:space:]]+$ ]] || [[ "$new_url" == *"'"* ]]; then
    echo "[deploy] uploaded DATABASE_URL is not a valid PostgreSQL URL" >&2
    exit 2
  fi
  # Prove the new URL works from a container before touching the live .env;
  # a stale/bad secret must never take the running app down. (host.docker.internal
  # only resolves inside containers, so 127.0.0.1/db hostnames fail here.)
  if ! docker run --rm --add-host=host.docker.internal:host-gateway --entrypoint psql postgres:17.12-alpine \
    "$new_url" -Atc 'select 1' >/dev/null 2>&1; then
    echo "[deploy] uploaded DATABASE_URL cannot connect to PostgreSQL from a container; keeping existing .env" >&2
    exit 2
  fi
  umask 077
  tmp_env="$(mktemp "$DEPLOY_PATH/.env.XXXXXX")"
  grep -v '^DATABASE_URL=' .env > "$tmp_env" || true
  printf "DATABASE_URL='%s'\n" "$new_url" >> "$tmp_env"
  chmod 600 "$tmp_env"
  mv -f "$tmp_env" .env
  echo "[deploy] updated DATABASE_URL in .env"
fi

if ! grep -qE '^DATABASE_URL=' .env; then
  echo "[deploy] DATABASE_URL is missing from $DEPLOY_PATH/.env" >&2
  exit 2
fi

# Compose reads BEEWISHES_IMAGE from the environment with higher precedence
# than .env, so each release pins the immutable commit tag.
export BEEWISHES_IMAGE="$IMAGE"
compose=(docker compose --env-file .env -f compose.yaml)

"${compose[@]}" pull
"${compose[@]}" up -d --remove-orphans

app_id="$("${compose[@]}" ps -q app)"
if [[ -z "$app_id" ]]; then
  echo "[deploy] app container was not created" >&2
  "${compose[@]}" ps >&2 || true
  exit 1
fi

container_health() {
  docker inspect --format '{{if .State.Health}}{{.State.Health.Status}}{{else}}{{.State.Status}}{{end}}' "$1" 2>/dev/null || true
}

for _ in $(seq 1 30); do
  app_status="$(container_health "$app_id")"
  if [[ "$app_status" == "healthy" ]]; then
    echo "[deploy] healthy: $IMAGE (nginx keeps serving 127.0.0.1:3100)"
    exit 0
  fi
  sleep 2
done

echo "[deploy] app did not become healthy within 60s (status=$app_status)" >&2
"${compose[@]}" logs --tail=80 app migrate >&2 || true
exit 1
