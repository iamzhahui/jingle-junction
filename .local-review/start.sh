#!/bin/bash
cd "$(dirname "$0")/.." || exit 1
set -e
# Initialize just this workspace's local D1 store, never the published site.
mkdir -p .local-review/data
cat > .local-review/data/local.json <<'JSON'
{"name":"snow-town","compatibility_date":"2026-06-01","d1_databases":[{"binding":"DB","database_name":"site-creator-d1","database_id":"00000000-0000-4000-8000-000000000000"}]}
JSON
cat drizzle/0000_pale_tony_stark.sql | sed 's/CREATE TABLE /CREATE TABLE IF NOT EXISTS /;s/CREATE UNIQUE INDEX /CREATE UNIQUE INDEX IF NOT EXISTS /' > .local-review/data/wheel.sql
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config .local-review/data/local.json --persist-to "$PWD/.wrangler/state" --file .local-review/data/wheel.sql
reviewer="Local Reviewer"
if [[ -s .local-review/data/reviewer ]]; then reviewer="$(cat .local-review/data/reviewer)"; fi
python3 .local-review/server.py --http 127.0.0.1:15250 --local-user "${JJ_LOCAL_REVIEWER:-$reviewer}" --data .local-review/data &
service_pid=$!
trap 'kill "$service_pid" 2>/dev/null' EXIT
JJ_REVIEW=1 npm run dev -- --hostname 127.0.0.1 --port 5250
