# Left Coast Games — Media Agent

Infrastructure and pipeline code for the LCG marketing/automation stack on the
home lab (`server`, lab-host). The plan and ground rules live in
[docs/strategy.md](docs/strategy.md); this repo turns §9 (home-lab architecture) into
reality — **one service at a time, with a passing test gate between each**
(standing rule, applies to every session).

[![Documentation Status](https://readthedocs.org/projects/left-coast-games-media-agent/badge/?version=latest)](https://left-coast-games-media-agent.readthedocs.io/en/latest/)

Status: infrastructure · the LCG marketing/automation stack on the home lab

## Ground rules (docs/strategy.md §1, restated)
$0/month · fully self-hosted · free/open licenses. AI is **infrastructure only**
(pipeline code, workflow JSON, FFmpeg command generation, transcription timing,
footage-selection proposals). Nothing creative is AI-generated; nothing renders
or publishes without human approval.

## Repo layout
```
docs/strategy.md       the plan — single source of truth for what & why
docs/runbook.md        the bring-up contract: step-by-step, gates included
docs/server-notes.md   home-lab facts: disks, ports, tunnel, conventions, gotchas
docs/channels.md       the brand-presence registry + platform checklists
docs/current-tasks.md  the living checklist — what to check up on / write next
infra/                 docker-compose.yml + .env.example + postgres init
                       + backup/ (nightly restic + pg_dump)
                       deploy target: server:~/opt/web/media/
brand/                 the finished brand kit — lcg4 logo set, exports,
                       globe animations (see brand/README.md)
media/                 spec for the <media-mount> media tree
```

## Deploy model
- This repo is the source of truth; the server copy is refreshed with
  `rsync -av --exclude .env ~/left-coast-games-media-agent/infra/ server:~/opt/web/media/`
- The real `.env` exists **only on the server** (`chmod 600`), generated from
  `infra/.env.example` with `openssl rand` — never committed, never rotated
  once Postiz is live (JWT_SECRET).
- The stack joins the existing external `web` docker network, so the
  token-managed Cloudflare tunnel reaches services by name
  (`http://postiz:4007`, `http://n8n:5678`). Tunnel hostnames are dashboard
  actions in Cloudflare Zero Trust.
- Testing happens over `ssh -L` to 127.0.0.1-binds — **never raw LAN http**
  (Postiz drops its login cookie without HTTPS).

## Build order
| Step | Service | Gate (must pass before the next step) |
|---|---|---|
| 0 | prereq: docker data-root → `/srv/docker`; media tree on `<media-mount>` | `docker info` shows new root; all 15 containers back; `/var` headroom |
| 1 | postgres (shared instance, per-service DBs) | `psql` lists postiz/n8n/temporal/temporal_visibility; data survives restart |
| 2 | redis (AOF) | `PING`→`PONG`; appendonly file present; survives restart |
| 3 | n8n (pinned, postgres-backed) | owner account via `ssh -L`; test workflow runs; credentials survive restart |
| 3b | n8n's tunnel hostname (configured in the tunnel dashboard) | loads over HTTPS via tunnel |
| 4 | postiz (adapted from canonical compose + Temporal) | HTTPS login (no cookie loop); onboarding; Bluesky connected; **draft only** |
| 5 | backups hook (pg_dump + restic) | restore test on a dump |

Deferred to later roadmap phases: whisper, FFmpeg workers, matcher, Caddy,
Uptime Kuma, Listmonk, Vaultwarden.

## Status
- [x] Strategy (docs/strategy.md)
- [x] Repo scaffold + git remotes (gitea + github)
- [x] Step 0 (2026-12-08): docker data-root → `/srv/docker` + containerd root → `/srv/containerd`; media tree on `<media-mount>`; all 15 containers verified; tunnel answering — **rollback dirs `/var/lib/{docker,containerd}` kept until 2026-12-09, then delete**
- [x] Step 1 (2026-12-08): postgres 18-alpine healthy; DBs `postiz`/`n8n`/`temporal`/`temporal_visibility` created by init script; restart-persistence proven
- [x] Step 2 (2026-12-08): redis 7-alpine healthy; AOF on (appendonlydir on the media mount); SET/GET survived restart
- [x] Step 3 (2026-12-08): n8n 3.4.5 postgres-backed; owner account + test workflow live; credentials survived restart; editor behind Cloudflare Access (`Me Only`) with webhook-path **Bypass** carve-out; `N8N_PROTOCOL=https`
- [x] Step 4 (2026-12-08): postiz (canonical v2.12 single-origin, container port 5000) + temporal (shared-postgres, no ES) healthy; owner onboarded; `DISABLE_REGISTRATION=true`; **Bluesky connected** (`@leftcoastgames.bsky.social`); draft post created, nothing published; `/uploads` Bypass + `Me Only` Access apps live
- [x] Step 5 (2026-12-08): backups wired & **proven** — restic repo
  `<media-mount>/backups/restic` (id `5b2d3dd437`), nightly 03:30 cron,
  4× pg_dump + config/key/masters snapshot; **Gate 5 passed**: `.env` restore
  byte-identical, postiz dump → scratch DB 91/91 tables, n8n encryption key
  confirmed in snapshot; space cap enforced (warn 5 GiB / refuse 8 GiB)

**Core stack complete — all five steps green.**

## Backups (Step 5 essentials)
- Script: `infra/backup/backup.sh` → deployed `server:~/opt/web/media/backup/`
- Repo: `<media-mount>/backups/restic` · password file: on-box only (mode 600, never in git)
- Cron: `30 3 * * *` as corey · retention 7d/4w/6m · cap warn 5 GiB / refuse 8 GiB
- restic binary: vendored static build (0.20.0, sha256-verified) at `~/opt/web/media/backup/bin/restic` — no apt needed
- Manual restore: `RESTIC_REPOSITORY=… RESTIC_PASSWORD_FILE=… restic restore latest --target /tmp`
- Snapshot contents: `.env`, compose, 4 DB dumps, **n8n encryption key** (`services/n8n/config` — lose it = lose all n8n credentials), postiz-config, captures/media/derivatives. Not backed up: raw pg cluster (dump-restored), redis (queues rebuild), postiz uploads (transient)

## Roadmap projects (from strategy phases, not yet scheduled)
- **Vaultwarden** — secrets migration is a project, not a task: Firefox export →
  import, phone + laptop clients, its own backup story. Interim SoR: server
  `.env` (mode 600, encrypted disk, restic-covered) + account passwords in the
  owner's personal vault.
- whisper / FFmpeg workers / matcher / Caddy / Uptime Kuma / Listmonk (§ phases)
- Platform uploads from the finished brand kit — checklist in
  [docs/channels.md](docs/channels.md#platform-uploads-from-the-brand-kit)

## Git conventions (matches blackjacko / space-vector)
Single `origin` remote — fetch from gitea, **push to both**:
```
origin  gitea:owner/left-coast-games-media-agent.git   (fetch)
        git@github.com:leftcoastgames/left-coast-games-media-agent.git (push)
        gitea:owner/left-coast-games-media-agent.git   (push)
```
Branch: `main`. `git push` (no args) updates both remotes.

## Credits

The media agent is built and operated by Corey Dunaway
(corey@dunaway.io); every published creative is human-made — AI is
infrastructure only (docs/strategy.md §1). The fleet conventions live
in the [standards repo](https://github.com/leftcoastgames/standards).

## License

- **Code & workflows**: GPL-3.0-or-later — see [`LICENSE`](LICENSE)
- **Brand assets** (`brand/` — the logo set, exports, globe animations):
  CC-BY-SA-4.0 — see [`LICENSE.ASSETS`](LICENSE.ASSETS)
