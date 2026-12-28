#!/bin/sh
# check.sh — the media-agent gate: the stack validates, the shell skin
# audits, the docs map stays fresh, the brand ledger is complete, and
# the markdown a11y rules audit the docs. Mirrors ci.yml's check job.
set -eu
cd "$(dirname "$0")/.."
bash -n infra/backup/backup.sh
docker compose -f infra/docker-compose.yml config -q
python3 tools/shell_lint.py
python3 tools/docs_map.py --check
python3 tools/asset_attribution_check.py --generated brand/exports
python3 tools/markdown_lint.py
