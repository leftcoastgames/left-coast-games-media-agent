# Home-lab facts — discovered 2026-12-08 (source: live inspection over `ssh server`)

## Identity & capacity
- `ssh server` → `Server` @ 192.168.1.150 (from eMachine); Debian 13 (trixie)
- Docker **29.7.2**, Compose **v5.4.0**; 12 cores, 15 GB RAM; tz America/Los_Angeles
- `corey` uid=1000, in `docker` group; **sudo requires a password** (non-interactive
  shells can't sudo → sudo commands get pasted by the owner in their own session)
- Tailscale present (`tailscale0`) — unused for now; LAN + tunnel suffice

## Disk layout (the squeeze)
| Mount | Size | Free | Role |
|---|---|---|---|
| `/` | 16.9G | 14G | OS + `~/opt/web` app dirs |
| `/var` | 6.8G | **3.2G** | **Docker data-root — too small for the media stack** |
| `/srv` | 211.9G | 197G | empty → **new docker data-root target** (`/srv/docker`) |
| `/mnt/data` | 928.7G | 781G | ext4 on LUKS; `share/` is **user-owned** → media tree |

LVM `Server--vg` (nvme) has ~no free extents → can't just grow `/var`.
New images (postiz + temporal + n8n + postgres + redis ≈ 4 GB+) would overflow `/var`
→ **runbook step 0 moves data-root to `/srv/docker` before anything is pulled.**

## Docker conventions already in force
- Per-app compose projects: `~/opt/web/{web,mail,box}` (+ `/opt/web/mail`, `/opt/web/box`)
- Shared external bridge network **`web`**; services use `expose`, no LAN ports
  (exceptions: portainer 9443/8000, gitea 3000/2222)
- `.env` per project dir; `restart: unless-stopped`; plain `container_name`s
- Bind mounts live under the project dir or user-owned paths

## Existing containers (15 — names to avoid)
site, hist-web, rego-web, cola-web, lunp-web, pointdefense-web, phix-web, hub-web,
roundcube, bj21-web, cloudflared, dovecot, box, portainer, gitea

## Ports in use / free
- In use: 22, 139/445 (samba), 2222 (gitea ssh), 3000 (**gitea** — old Postiz docs
  defaulted to 3000!), 8000 + 9443 (portainer), tailscale locals
- Free for us: **5432, 5678, 4007** (we bind all three to 127.0.0.1 only)

## Cloudflare tunnel
- Runs as the `cloudflared` **container** in project `web`, `TUNNEL_TOKEN` in
  `~/opt/web/.env` → **remotely managed**: public hostnames are configured in the
  Cloudflare Zero Trust dashboard, nothing tunnel-related lives on disk
- Adding a service = dashboard action pointing at `http://<container-name>:<port>`
  (works because everything joins the `web` network)

## Docker internals (verified 2026-12-08, pre-move)
- Containerd snapshotter in use: `docker info` → `driver-type:
  io.containerd.snapshotter.v1`; system containerd (not dockerd-spawned) at
  `/run/containerd/containerd.sock`; shims run in namespace `moby`
- Image + snapshot content therefore lives in **`/var/lib/containerd`**
  (`/etc/containerd/config.toml` exists — stock Docker file, `root` commented;
  step 0 flips it to `/srv/containerd`)
- `/etc/docker/daemon.json` did not exist (created clean in step 0)
- Live-restore OFF · `rsync` installed · systemd units containerd/docker/
  docker.socket all enabled+active

## Portainer (verified 2026-12-08)
- Pure socket client: mounts `/var/run/docker.sock` + named volume
  `portainer_data`; `restart: always`; published 8000/9443
- Its bolt DB lives in `portainer_data` → carried by the data-root move (named
  volumes re-resolve by name at the new root)
- NO Portainer-managed stacks (only its own image carries `io.portainer.*`
  labels); the three compose projects are CLI-deployed, gitea/portainer are
  `docker run` → nothing hidden inside the volume that other services need
- No container bind-mounts anything under `/var/lib/{docker,containerd}`

## Tunnel ingress map (from cloudflared logs, config v36)
`dunaway.io`→hub-web · `git`→gitea:3000 · `admin`→portainer:9443
(noTLSVerify) · `box`→box:8000 · `mail`→roundcube · `phix`→phix-web ·
`pdef`→pointdefense-web · `bj21`→bj21-web · `lunp`→lunp-web · `cola`→cola-web
· `rego`→rego-web · `hist`→hist-web · catch-all `http_status:404`.
After any daemon restart, verify the fast three: dunaway.io, git, mail.

## Edge cases
- If `/mnt/data` ever looks empty/wrong after boot (failed unlock): DON'T
  `docker compose up` anything that binds into it — a missing mount would let
  postgres init a fresh cluster. `findmnt /mnt/data` first.
- n8n's container user (`node`) is uid 1000 = corey → bind-mount perms work.

## Session outcomes (2026-12-08 — steps 0–2 done)
- Both roots moved and verified: `DockerRootDir=/srv/docker`, containerd root
  `/srv/containerd`; `portainer_data` resolves under `/srv/docker/volumes/`;
  tunnel answered on all four checked hostnames after the restart
- **Cleanup pending:** `/var/lib/docker` + `/var/lib/containerd` are the
  rollback copies — DELETE them (sudo `rm -rf`) after a day of confidence
  (2026-12-09). `/var` stays at 3.2G used until then.
- `bj21-web` was running with restart policy `no` (only container that stayed
  down after the daemon restart) → `docker update --restart unless-stopped
  bj21-web`, restarted, `bj21.dunaway.io` verified. All 15 containers now have
  a restart policy.
- postgres gotchas learned: 18+ images REQUIRE the mount at
  `/var/lib/postgresql` (cluster lives in `18/docker` under the mount) — a
  pre-18 `/var/lib/postgresql/data` mount crash-loops the container; alpine
  images have no bash → init scripts must be POSIX `#!/bin/sh`.
- redis (step 2): 7-alpine, AOF on, `expose`-only (no host port) — reachable
  from future services as `redis://redis:6379` on the `web` network. AOF
  multi-part files at `/mnt/data/share/lcg/services/redis/appendonlydir/`.
  Deliberate: no maxmemory limit (unbounded is right for a single-user queue;
  eviction could silently drop scheduled-post jobs).
- n8n (step 3): 3.4.5 pinned, Postgres-backed (DB `n8n`), editor at
  `https://n8n.dunaway.io` behind Cloudflare Access (`Me Only`); webhook paths
  `/webhook/*` + `/webhook-test/*` carry a **Bypass** Access policy so external
  services reach workflows without a login. Lesson: an Access policy with
  action `Allow` + `Everyone` still authenticates first — only the `Bypass`
  action exempts unauthenticated traffic.
- **CRITICAL: n8n's encryption key lives at
  `/mnt/data/share/lcg/services/n8n/config`.** Losing it makes every stored
  credential unrecoverable → must be in the step-5 backup set (with a pg_dump
  of the `n8n` database). The `ssh -L 5678` localhost path remains as
  emergency editor access that skips Cloudflare entirely.
- Retention (strategy §12): Postiz `/uploads` copies and `derivatives/` are
  transient/regenerable — prune after publish; masters and curated captures
  are the permanent set. Step 5 backup set = masters + curated captures +
  pg_dumps + the n8n config file; `/uploads` and `derivatives/` excluded.

## Postiz + Temporal (2026-12-08 — steps 4 done)
- Tunnel: `postiz.dunaway.io` → **`http://postiz:5000`** — the CONTAINER port
  (canonical maps `4007:5000`; the `127.0.0.1:4007` bind is host-side debug
  only). Access: `Me Only` on the host + **Bypass** on `/uploads` (TikTok
  pulls media by public URL at publish time).
- Temporal: auto-setup:1.28.1 on OUR shared postgres, `ENABLE_ES=false` → SQL
  visibility; stateless (schemas live in `temporal`/`temporal_visibility` DBs).
  Healthcheck must dial `temporal:7233` — the frontend does NOT bind loopback,
  `localhost` always refuses.
- **Gotcha that cost us the 502:** SQL-visibility caps Text search attributes
  at 3; temporal auto-setup pre-burns 2 (`CustomTextField`, `CustomStringField`)
  → postiz's init threw "cannot have more than 3 search attribute of type Text"
  in TemporalRegister.onModuleInit, never bound `:3000`, nginx `/api` → CF 502.
  Fix: `temporal operator search-attribute remove --name <attr>` (pipe `y` via
  `docker exec -i`), then restart postiz. **If the temporal cluster is ever
  rebuilt from scratch, remove those two again BEFORE first postiz boot.**
- `DISABLE_REGISTRATION=true` (owner onboarded 2026-12-08). Verified closed:
  POST /api/auth/register → "Registration is disabled". Do not flip back.
- Google SSO button on the login page is a no-op (no `GOOGLE_CLIENT_ID`/`SECRET`
  configured) — email/password is the supported path.
- First channel live: **Bluesky** (`@leftcoastgames.bsky.social`, app password).
  Draft test post created — nothing published (strategy §1 approval rule).
- n8n community license activated via email link (2026-12-08); n8n restarted.
- Secrets in server `~/opt/web/media/.env` (mode 600): postgres password,
  `POSTIZ_JWT_SECRET` (never rotate — invalidates all sessions), `POSTIZ_ENCRYPTION_KEY`,
  `POSTIZ_DISABLE_REGISTRATION`. Record all in Vaultwarden LCG collection when
  it exists (strategy §3).
- YouTube wired same day: OAuth client (testing mode) → `YOUTUBE_CLIENT_ID/SECRET`
  in `.env`, passed through the compose env block (**compose lesson: `.env`
  vars only reach a container if declared in the service `environment:` —
  adding them to `.env` alone is a no-op and compose sees "no change"**).
  Channel connect + restart-persistence test pending owner OAuth click.
- Meta: business-verification selfie submitted → program RESTORED (was dropped
  same day over the video-selfie wall). Instagram/Threads remain manual until
  the API clears review. **Steam:** partner onboarding complete (PartnerID
  398536, publisher "Left Coast Games"; apps 4766820 Pandora's Arcade + 5834490
  Numero). **Numero = first campaign target**; Steam page assets (screenshots
  via capture bot, trailer via `steam-assets` FFmpeg preset, capsule art via
  §4 templates) are a named pipeline workstream.
- Full presence registry: **`docs/channels.md`** (handles, app IDs, dev-portal
  states, campaign notes). Keep it current — it is the canonical list.
- Secrets live in `~/opt/web/media/.env` (mode 600): postgres password (hex,
  URL-safe for Postiz's DATABASE_URL), Postiz JWT_SECRET + ENCRYPTION_KEY —
  all generated on-box. **Record them in the Vaultwarden LCG collection once
  it exists (strategy §3).**

## Verified doc facts (fetched 2026-12-08)
- **Postiz**: canonical compose = github.com/gitroomhq/postiz-docker-compose — v2.12.0+
  ships a **Temporal** service (+ `dynamicconfig/` dir); docs say pull the canonical
  file, never hand-copy. Frontend port has drifted: 3000/4200 → 5000 → **4007** (verify
  at bring-up). `STORAGE_PROVIDER=local` works (no MinIO/R2 needed single-instance);
  TikTok pulls media by public HTTPS URL → fine, we're public via the tunnel.
  Gotchas: JWT_SECRET must never rotate; login needs HTTPS or localhost (Secure
  cookie) — **never test over raw LAN http**; FRONTEND/BACKEND must share one parent
  domain (single hostname + single port keeps this safe).
- **n8n**: stable **3.4.5**; postgres via `DB_TYPE=postgresdb` + `DB_POSTGRESDB_*`;
  still persist `/home/node/.n8n` (encryption key lives there); `GENERIC_TIMEZONE` +
  `TZ`; container user `node` = uid 1000 = corey → bind-mount perms just work.
