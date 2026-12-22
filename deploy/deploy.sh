#!/usr/bin/env bash
# Runs on the VPS after the workflow has copied compose.yaml, deploy/Caddyfile
# and this script into DEPLOY_PATH and logged Docker in to GHCR.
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

# Compose reads BEEWISHES_IMAGE from the environment with higher precedence
# than .env, so each release pins the immutable commit tag.
export BEEWISHES_IMAGE="$IMAGE"
compose=(docker compose --env-file .env -f compose.yaml)

"${compose[@]}" pull
"${compose[@]}" up -d --remove-orphans

app_id="$("${compose[@]}" ps -q app)"
caddy_id="$("${compose[@]}" ps -q caddy)"
if [[ -z "$app_id" || -z "$caddy_id" ]]; then
  echo "[deploy] app or caddy container was not created" >&2
  "${compose[@]}" ps >&2 || true
  exit 1
fi

container_health() {
  docker inspect --format '{{if .State.Health}}{{.State.Health.Status}}{{else}}{{.State.Status}}{{end}}' "$1" 2>/dev/null || true
}

for _ in $(seq 1 30); do
  app_status="$(container_health "$app_id")"
  caddy_status="$(container_health "$caddy_id")"
  if [[ "$app_status" == "healthy" && "$caddy_status" == "healthy" ]]; then
    # Pick up Caddyfile-only changes that did not recreate the container.
    "${compose[@]}" exec -T caddy caddy reload --config /etc/caddy/Caddyfile --adapter caddyfile >/dev/null 2>&1 || true
    echo "[deploy] healthy: $IMAGE"
    exit 0
  fi
  sleep 2
done

echo "[deploy] app/caddy did not become healthy within 60s (app=$app_status caddy=$caddy_status)" >&2
"${compose[@]}" logs --tail=80 app caddy migrate >&2 || true
exit 1
