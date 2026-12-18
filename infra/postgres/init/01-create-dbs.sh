#!/bin/sh
# Runs ONCE, on first init of an EMPTY postgres data dir (docker-entrypoint-initdb.d).
# POSIX sh on purpose: the alpine image has no bash. Creates the per-service
# databases inside the single shared postgres instance (docs/strategy.md §9).
#
# NOTE: temporal + temporal_visibility are pre-provisioned for the Postiz
# v2.12.0+ canonical compose (Temporal workflow engine). If runbook step 4's
# canonical file wants different DB names, adjust here BEFORE real data lands —
# re-running init means: docker compose down postgres, then clear
# ${LCG_DATA_ROOT}/postgres (the 18+ image stores the cluster in a
# version subdirectory, e.g. 18/docker), then up again.
set -eu

psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" <<-EOSQL
	CREATE DATABASE postiz;
	CREATE DATABASE n8n;
	CREATE DATABASE temporal;
	CREATE DATABASE temporal_visibility;
EOSQL

echo "[lcg-init] databases ready: postiz n8n temporal temporal_visibility"
