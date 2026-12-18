# Contributing to left-coast-games-media-agent

The fleet contributor guide lives in the standards repo and applies here
unchanged:
[standards/templates/CONTRIBUTING.md](https://github.com/leftcoastgames/standards/blob/main/templates/CONTRIBUTING.md).

Short version: read `docs/instructions.md` first, ride a feature branch,
keep the gate green, use conventional commits, no secrets.

Repo specifics:

- **Class**: infra — no build, no tests. The gate is
  `bash -n infra/backup/backup.sh` +
  `docker compose -f infra/docker-compose.yml config -q`
  (`docs/instructions.md` names it).
- **Deploy model**: this repo is the source of truth; the server copy
  refreshes via rsync — one service at a time, a passing gate between
  each (README §Deploy model).
- **The one creative law**: AI is infrastructure only; nothing creative
  is AI-generated (docs/strategy.md §1).