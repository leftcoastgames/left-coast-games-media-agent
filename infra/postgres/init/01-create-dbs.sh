#!/bin/bash
# Runs ONCE, on first init of an EMPTY postgres data dir (docker-entrypoint-initdb.d).
# Creates the per-service databases inside the single shared postgres instance
# (STRATEGY.md §9: one instance, many databases).
#
# NOTE: temporal + temporal_visibility are pre-provisioned for the Postiz
# v2.12.0+ canonical compose (Temporal workflow engine). If runbook step 4's
# canonical file wants different DB names, adjust here BEFORE real data lands —
# re-running init means: docker compose down postgres, then clear
# ${LCG_DATA_ROOT}/postgres on the server, then up again.
set -euo pipefail

psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" <<-EOSQL
  CREATE DATABASE postiz;
  CREATE DATABASE n8n;
  CREATE DATABASE temporal;
  CREATE DATABASE temporal_visibility;
EOSQL

echo "[lcg-init] databases ready: postiz n8n temporal temporal_visibility"
