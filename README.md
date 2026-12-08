# Left Coast Games — Media Agent

Infrastructure and pipeline code for the LCG marketing/automation stack on the
home lab (`server`, 192.168.1.150). The plan and ground rules live in
[STRATEGY.md](STRATEGY.md); this repo turns §9 (home-lab architecture) into
reality — **one service at a time, with a passing test gate between each**
(standing rule, applies to every session).

## Ground rules (STRATEGY.md §1, restated)
$0/month · fully self-hosted · free/open licenses. AI is **infrastructure only**
(pipeline code, workflow JSON, FFmpeg command generation, transcription timing,
footage-selection proposals). Nothing creative is AI-generated; nothing renders
or publishes without human approval.

## Repo layout
```
STRATEGY.md            the plan — single source of truth for what & why
docs/runbook.md        the bring-up contract: step-by-step, gates included
docs/server-notes.md   home-lab facts: disks, ports, tunnel, conventions, gotchas
infra/                 docker-compose.yml + .env.example + postgres init
                       deploy target: server:~/opt/web/media/
media/                 spec for the /mnt/data/share/lcg media tree
```

## Deploy model
- This repo is the source of truth; the server copy is refreshed with
  `rsync -av --exclude .env ~/left_coast_games_media_agent/infra/ server:~/opt/web/media/`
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
| 0 | prereq: docker data-root → `/srv/docker`; media tree on `/mnt/data/share/lcg` | `docker info` shows new root; all 15 containers back; `/var` headroom |
| 1 | postgres (shared instance, per-service DBs) | `psql` lists postiz/n8n/temporal/temporal_visibility; data survives restart |
| 2 | redis (AOF) | `PING`→`PONG`; appendonly file present; survives restart |
| 3 | n8n (pinned, postgres-backed) | owner account via `ssh -L`; test workflow runs; credentials survive restart |
| 3b | tunnel hostname `n8n.dunaway.io` | loads over HTTPS via tunnel |
| 4 | postiz (adapted from canonical compose + Temporal) | HTTPS login (no cookie loop); onboarding; Bluesky connected; **draft only** |
| 5 | backups hook (pg_dump + restic) | restore test on a dump |

Deferred to later roadmap phases: whisper, FFmpeg workers, matcher, Caddy,
Uptime Kuma, Listmonk, Vaultwarden.

## Status
- [x] Strategy (STRATEGY.md)
- [x] Repo scaffold + git remotes (gitea + github)
- [x] Step 0 (2026-12-08): docker data-root → `/srv/docker` + containerd root → `/srv/containerd`; media tree on `/mnt/data/share/lcg`; all 15 containers verified; tunnel answering — **rollback dirs `/var/lib/{docker,containerd}` kept until 2026-12-09, then delete**
- [x] Step 1 (2026-12-08): postgres 18-alpine healthy; DBs `postiz`/`n8n`/`temporal`/`temporal_visibility` created by init script; restart-persistence proven
- [x] Step 2 (2026-12-08): redis 7-alpine healthy; AOF on (appendonlydir on /mnt/data); SET/GET survived restart
- [x] Step 3 (2026-12-08): n8n 3.4.5 postgres-backed; owner account + test workflow live; credentials survived restart; editor behind Cloudflare Access (`Me Only`) with webhook-path **Bypass** carve-out; `N8N_PROTOCOL=https`
- [x] Step 4 (2026-12-08): postiz (canonical v2.12 single-origin, container port 5000) + temporal (shared-postgres, no ES) healthy; owner onboarded; `DISABLE_REGISTRATION=true`; **Bluesky connected** (`@leftcoastgames.bsky.social`); draft post created, nothing published; `/uploads` Bypass + `Me Only` Access apps live
- [ ] Step 5: backups (restic) wired

Deferred to later roadmap phases: whisper, ffmpeg workers, matcher, caddy,
Uptime Kuma, Listmonk, Vaultwarden.

## Git conventions (matches blackjacko / SPACE_VECTOR)
Single `origin` remote — fetch from gitea, **push to both**:
```
origin  gitea:ssjmarx/left_coast_games_media_agent.git   (fetch)
        git@github.com:leftcoastgames/left_coast_games_media_agent.git (push)
        gitea:ssjmarx/left_coast_games_media_agent.git   (push)
```
Branch: `main`. `git push` (no args) updates both private remotes.
