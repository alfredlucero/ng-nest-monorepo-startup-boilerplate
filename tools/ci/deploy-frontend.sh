#!/usr/bin/env bash
# Build the Angular app against a given API and deploy it to Cloudflare Pages.
#
#   tools/ci/deploy-frontend.sh <pages-branch> <api-url> <environment-label>
#
# <pages-branch> "main" is the Pages production branch; anything else
# (e.g. "staging", "pr-42") becomes a preview alias: https://<branch>.<project>.pages.dev
#
# Requires CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID and PAGES_PROJECT.
# Writes `url=<deployment alias URL>` to $GITHUB_OUTPUT in GitHub Actions.
set -euo pipefail

BRANCH="${1:?pages branch required}"
API_URL="${2:?api url required}"
ENV_LABEL="${3:?environment label required}"
: "${PAGES_PROJECT:?PAGES_PROJECT is required}"
COMMIT="${GITHUB_SHA:-$(git rev-parse HEAD)}"

cd "$(dirname "$0")/../.."

# The build bakes the API URL into build-env.ts. Restore the committed local
# defaults afterwards so a manual deploy from a laptop leaves no diff behind.
BUILD_ENV_FILE=apps/frontend/src/environments/build-env.ts
BUILD_ENV_BACKUP=$(mktemp)
cp "$BUILD_ENV_FILE" "$BUILD_ENV_BACKUP"
trap 'cp "$BUILD_ENV_BACKUP" "$BUILD_ENV_FILE"; rm -f "$BUILD_ENV_BACKUP"' EXIT

NG_APP_API_URL="$API_URL" NG_APP_ENVIRONMENT="$ENV_LABEL" \
  node apps/frontend/scripts/write-build-env.mjs
pnpm nx build frontend --configuration=production

pnpm exec wrangler pages deploy dist/apps/frontend/browser \
  --project-name="$PAGES_PROJECT" \
  --branch="$BRANCH" \
  --commit-hash="$COMMIT" \
  --commit-dirty=true

if [[ "$BRANCH" == "main" ]]; then
  url="https://${PAGES_PROJECT}.pages.dev"
else
  # Pages lowercases branch aliases and replaces non-alphanumerics with "-".
  alias=$(echo "$BRANCH" | tr '[:upper:]' '[:lower:]' | sed -E 's/[^a-z0-9]+/-/g')
  url="https://${alias}.${PAGES_PROJECT}.pages.dev"
fi
echo "Frontend ($ENV_LABEL) URL: $url"
if [[ -n "${GITHUB_OUTPUT:-}" ]]; then
  echo "url=$url" >> "$GITHUB_OUTPUT"
fi
