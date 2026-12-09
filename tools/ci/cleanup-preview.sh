#!/usr/bin/env bash
# Remove the ephemeral preview resources for a closed pull request:
#   - deletes the preview Worker  <WORKER_BASE_NAME>-pr-<N>
#   - deletes the Pages deployments made on branch  pr-<N>
#
#   tools/ci/cleanup-preview.sh <pr-number>
#
# Requires CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID, WORKER_BASE_NAME, PAGES_PROJECT.
set -euo pipefail

PR="${1:?pr number required}"
: "${WORKER_BASE_NAME:?}" "${PAGES_PROJECT:?}" "${CLOUDFLARE_API_TOKEN:?}" "${CLOUDFLARE_ACCOUNT_ID:?}"
WORKER="${WORKER_BASE_NAME}-pr-${PR}"
BRANCH="pr-${PR}"
API="https://api.cloudflare.com/client/v4/accounts/${CLOUDFLARE_ACCOUNT_ID}/pages/projects/${PAGES_PROJECT}/deployments"
AUTH=(-H "Authorization: Bearer ${CLOUDFLARE_API_TOKEN}")

cd "$(dirname "$0")/../../apps/backend"
echo "Deleting Worker ${WORKER} (if it exists)..."
pnpm exec wrangler delete --name "$WORKER" --force || echo "Worker ${WORKER} not found; skipping."

echo "Deleting Pages deployments for branch ${BRANCH}..."
page=1
ids=()
while :; do
  resp=$(curl -fsS "${AUTH[@]}" "${API}?env=preview&page=${page}&per_page=25")
  mapfile -t batch < <(echo "$resp" | jq -r --arg b "$BRANCH" \
    '.result[] | select(.deployment_trigger.metadata.branch == $b) | .id')
  ids+=("${batch[@]}")
  count=$(echo "$resp" | jq '.result | length')
  [[ "$count" -lt 25 ]] && break
  page=$((page + 1))
done

for id in "${ids[@]}"; do
  [[ -z "$id" ]] && continue
  echo "  - $id"
  curl -fsS -X DELETE "${AUTH[@]}" "${API}/${id}?force=true" > /dev/null \
    || echo "    could not delete $id (continuing)"
done
echo "Cleanup for PR #${PR} done (${#ids[@]} Pages deployment(s))."
