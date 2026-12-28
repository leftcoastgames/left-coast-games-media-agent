# instructions.md — Agent Rules for left-coast-games-media-agent

class: infrastructure

gates: tests on, map on, comments on, a11y on, credits on

The universal law lives in `AGENTS.md` (the shared standards file this repo
symlinks): boot order, comment law, the gate, the deploy ritual, secret law,
memory duty, working agreements. This file adds the media agent's specifics.

## Canon

- `docs/strategy.md` — the plan and ground rules (single source of truth for
  what & why; AI is infrastructure only, nothing creative is AI-generated).
- `docs/runbook.md` — the bring-up contract (steps + gates).
- `docs/server-notes.md` — home-lab facts; `docs/channels.md` — the brand
  registry; `docs/ROADMAP.md` — the horizon; the issue tracker — the
  living queue (`gh issue list`).

## The check verb

```sh
bash tools/check.sh
```

One verb, the universal families (AGENTS.md §3): the stack validates
(`bash -n` on the backup script, `docker compose config`), the shell
skin audits (`tools/shell_lint.py`), the docs map stays fresh
(`tools/docs_map.py --check`), the brand ledger is complete
(`tools/asset_attribution_check.py --generated brand/exports`), and
the markdown a11y rules audit the docs (`tools/markdown_lint.py`, the
fleet symlink).

## Repo-specific laws

- The real `.env` exists only on the server (chmod 600) — generated from
  `infra/.env.example` with `openssl rand`. Never committed, never rotated
  once Postiz is live (the JWT_SECRET).
- Deploy model: this repo is the source of truth; the server copy refreshes
  via rsync (see README §Deploy model). One service at a time, a passing
  gate between each.
- No AI-generated creative content — ever (docs/strategy.md §1).
