#!/usr/bin/env bash
# Deploy the NestJS Worker to a wrangler environment.
#
#   tools/ci/deploy-backend.sh <preview|staging|production> [worker-name-override]
#
# Requires CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID. Writes `url=<workers.dev URL>`
# to $GITHUB_OUTPUT when running in GitHub Actions.
set -euo pipefail

ENVIRONMENT="${1:?environment required (preview|staging|production)}"
NAME_OVERRIDE="${2:-}"
VERSION="${GITHUB_SHA:-$(git rev-parse HEAD)}"

args=(deploy --env "$ENVIRONMENT" --var "APP_VERSION:${VERSION:0:12}")
if [[ -n "$NAME_OVERRIDE" ]]; then
  args+=(--name "$NAME_OVERRIDE")
fi

cd "$(dirname "$0")/../../apps/backend"
log=$(mktemp)
pnpm exec wrangler "${args[@]}" 2>&1 | tee "$log"

url=$(grep -oE 'https://[A-Za-z0-9.-]+\.workers\.dev' "$log" | head -1 || true)
if [[ -z "$url" ]]; then
  echo "::warning::Deployed, but could not find a workers.dev URL in wrangler output."
fi
echo "Backend ($ENVIRONMENT) URL: ${url:-unknown}"
if [[ -n "${GITHUB_OUTPUT:-}" ]]; then
  echo "url=$url" >> "$GITHUB_OUTPUT"
fi
