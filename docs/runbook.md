# Runbook — bring-up contract

**Standing rule:** one service at a time, gate passed before the next starts.
No service goes up out of order; no gate is skipped or marked done from memory.

Deploy a change to the server:
```
rsync -av --exclude .env <repo-checkout>/infra/ server:~/opt/web/media/
```
First-time on the server: `cp .env.example .env && chmod 600 .env`, fill secrets
(`openssl rand -base64 24` / `48` per the comments), then bring up only the
current step's service: `docker compose up -d <service>`.

---

## Step 0 — prereq: move BOTH data roots (sudo pasted by the owner; rest as corey)

**Why:** Docker 29 here uses the **containerd snapshotter against the system
containerd** (`docker info` → `driver-type: io.containerd.snapshotter.v1`;
dockerd connects to `/run/containerd/containerd.sock`, shims run in namespace
`moby`). Image + snapshot content therefore lives in **`/var/lib/containerd`**,
NOT under `/var/lib/docker` — moving Docker's data-root alone would leave the
squeeze in place. The var filesystem is too small for the new stack's ~4G+
of images and LVM has no free extents to grow it — the move is the fix.
The target filesystem is large, ext4 `rw,relatime` (no noexec); verify both
facts at bring-up (`df -h`, `findmnt -T /srv`).

Pre-verified 2026-12-08: `/etc/docker/daemon.json` absent ·
`/etc/containerd/config.toml` is the stock file with `root` commented out ·
`rsync` installed · live-restore OFF → expect a **1–2 min full-stack blip**
(the whole stack, mail, tunnel, Portainer UI). Pick a quiet moment.

Owner pastes into their ssh session:
```bash
sudo systemctl stop docker.socket docker containerd
sudo mkdir -p /srv/docker /srv/containerd
sudo rsync -a /var/lib/docker/     /srv/docker/      # trailing slashes matter
sudo rsync -a /var/lib/containerd/ /srv/containerd/
printf '{ "data-root": "/srv/docker" }\n' | sudo tee /etc/docker/daemon.json
sudo sed -i 's|^#root = .*|root = "/srv/containerd"|' /etc/containerd/config.toml
sudo systemctl start containerd docker docker.socket
```

**Rollback** (only if Gate 0 fails): delete `/etc/docker/daemon.json`, restore
the commented root line in `/etc/containerd/config.toml`
(`sudo sed -i 's|^root = .*|#root = "/var/lib/containerd"|'`), restart the
three units. Old `/var/lib/{docker,containerd}` stay untouched through Gate 0 —
rename to `*.old` only after Gate 0 passes; delete after a day of confidence.

**Gate 0** (as corey, read-only):
- `docker info --format '{{.DockerRootDir}}'` → `/srv/docker`
- container + image counts match the pre-move census (the image count
  proves the containerd content moved)
- `docker volume inspect portainer_data --format '{{.Mountpoint}}'` → under
  `/srv/docker/…` (named volumes re-resolve at the new root — Portainer state OK)
- tunnel answers on the public hostnames (the ingress map is recorded in
  `shared/home-lab/server-notes.md`)
- **owner eyeball:** log into Portainer → the environment still lists the
  same containers as the pre-move census
- `df -h /var` usage dropped (check the delta against the pre-move reading) ·
  `docker run --rm hello-world` pulls to /srv

**Step 0b — media tree (corey, no sudo):**
```bash
mkdir -p <media-mount>/{captures,media/devlogs,media/shorts,derivatives,services/{postgres,redis,n8n,postiz-uploads,postiz-config}}
```

**Edge case (future note):** if the media mount ever looks empty/wrong after
a boot (failed unlock), DON'T `docker compose up` anything binding into it —
a missing mount would let postgres init a fresh cluster. `findmnt` it first.

---

## Step 1 — postgres

```
rsync … (above) ; on server: docker compose up -d postgres
```
Checks:
- `docker compose ps` → postgres healthy
- `docker exec postgres psql -U lcg -Atc "SELECT datname FROM pg_database ORDER BY 1"`
  → includes `postiz`, `n8n`, `temporal`, `temporal_visibility`
- persistence: `docker exec postgres psql -U lcg -d postiz -c "CREATE TABLE gate1(x int)"`,
  `docker compose restart postgres`, table still there, then `DROP TABLE gate1`

**Gotcha:** `postgres/init/` runs only on an EMPTY data dir. If postgres ever
starts before the init script lands: `docker compose down postgres`, clear
`$LCG_DATA_ROOT/postgres`, up again.

**Gate 1:** all four DBs exist · restart persistence proven.

---

## Step 2 — redis

```
docker compose up -d redis
```
Checks: `docker exec redis redis-cli ping` → PONG;
`docker exec redis redis-cli CONFIG GET appendonly` → yes; restart, still PONG.

**Gate 2:** PONG · AOF on · survives restart.

---

## Step 3 — n8n

```
docker compose up -d n8n
ssh -L 5678:127.0.0.1:5678 server     # then http://localhost:5678
```
Checks: owner account created · tiny workflow (manual trigger → set node)
executes green · `docker compose restart n8n` → login, workflow, and any
credential all persist (proves `.n8n` encryption key + postgres storage).

**3b (tunnel):** add hostname `n8n.dunaway.io` → `http://n8n:5678` in the CF
Zero Trust dashboard; set `N8N_PROTOCOL=https` in server `.env`;
`docker compose up -d n8n` (recreates with new env); load
`https://n8n.dunaway.io` and re-run the test workflow.

**Gate 3:** functional locally · credentials persist · HTTPS via tunnel.

---

## Step 4 — postiz (the careful one)

**4a (tunnel first):** dashboard hostname `postiz.dunaway.io` → `http://postiz:5000`
(the compose service's internal port — the compose comment is the authority;
`127.0.0.1:4007:5000` is the host-loopback map, not the tunnel target). The
app port drifted across releases: 3000/4200 → 5000.

**4b (canonical first, adapt second):**
```
git clone https://github.com/gitroomhq/postiz-docker-compose /tmp/postiz-canonical
$EDITOR /tmp/postiz-docker-compose/docker-compose.yaml   # read it
```
Merge into OUR `infra/docker-compose.yml`: their **Temporal** services +
`dynamicconfig/` mount; point every DB URL at our shared `postgres` (DBs
`postiz`, `temporal`, `temporal_visibility` already exist from step 1); keep
our `web` network, 127.0.0.1 binds, `STORAGE_PROVIDER=local`, and the secrets
already in the server `.env`. Commit the adapted file here, then rsync + up.

Checks (in order):
- `docker compose ps` → postiz (+ temporal) healthy; logs clean
- `https://postiz.dunaway.io` loads **over HTTPS** (plain http breaks login —
  Secure cookie), register the owner account
- connect **Bluesky** (strategy §5 tier-1 — Discord dropped 2026-12-08; no webhook step)
- create a post as **DRAFT** — nothing publishes without the owner's click

**Gate 4:** HTTPS login · onboarding done · Bluesky connected · draft-only post.

**Upgrades:** bump the pinned digest line in `infra/docker-compose.yml`,
rsync, `docker compose up -d postiz`; verify HTTPS login and the channel
list survive (`JWT_SECRET` never rotates).

---

## Step 5 — backups hook (before any real data matters)

- nightly `pg_dump -Fc` of `postiz` + `n8n` into `<media-mount>/backups/`
  (cron or an n8n schedule workflow — its own first real n8n use)
- restic init → external disk + one offsite copy (§9); needs `sudo apt install
  restic` + repo config = its own session, don't squeeze it in

**Gate 5:** a dump restores into a scratch DB · restic snapshot exists.

---
## Step 5 — RESULT (2026-12-08): GATE PASSED ✅
- restic 0.20.0 vendored (SHA256SUMS-verified) — no apt/sudo needed
- repo `5b2d3dd437` at `<media-mount>/backups/restic`; password on-box, mode 600
- first snapshot `5404a17c`: .env + compose + 4 dumps + n8n key + postiz-config + media dirs
- Gate 5: .env restore byte-identical · postiz dump → scratch DB 91/91 tables · n8n key in snapshot
- cron `30 3 * * *` (corey) · retention 7d/4w/6m · cap warn 5 GiB / refuse 8 GiB

---

## The Actions runners (homelab CI)

The fleet's compute: `infra/actions-runner/` runs one self-hosted
GitHub runner per repo — the compose service list is the count. Bring-up:

1. On the workstation, mint a token per repo:
   `gh api -X POST repos/leftcoastgames/<repo>/actions/runners/registration-token --jq .token`
2. Fill `infra/actions-runner/.env` on the server (chmod 600 — see
   `env.example`; it lives only on the server, never committed).
3. On the server:
   `cd "$LCG_RUNNERS_ROOT"/infra && docker compose up -d`
4. Verify: `gh api repos/leftcoastgames/<repo>/actions/runners` — each
   repo reports one `online` runner, labels `self-hosted,linux,x64`.

Operations:

- Registration lives inside each runner container — plain restarts keep
  it, but an UNCLEAN shutdown (host power loss) fires the entrypoint's
  deregister trap and wipes it: after any reboot or recreate, re-mint a
  fresh registration token per repo, update `.env`, then `docker compose
  up -d --force-recreate`. If a runner was REMOVED from its repo on
  github, delete it there first, then re-mint.
- Logs: `docker compose logs -f runner-<name>`.
- **Escape hatch** — if the runners are down, merges block on required
  checks. Clear them temporarily by emptying `required_status_checks`
  via `protect.sh` on the workstation, fix the runner, re-apply.
- The runners run the fleet's PR gate (AGENTS.md §9) — keep this stack
  up like the media stack itself.
- media-agent's runner carries the docker socket (its check runs
  `docker compose config`); every other runner is socketless.
- **The space-vector runner carries `/srv/web` (rw)** — the live web
  root bind mount. Tagged releases of space-vector ship builds straight
  into it (the copy IS the deploy; nginx serves the mount). Recreating
  that one runner (`docker compose up -d --force-recreate
  runner-space-vector`) re-attaches it; nothing else in the stack
  mounts the web root.
- **The gitea side is a PULL-mirror fleet** (#26, ruled 2026-12-19):
  every repo on gitea (user `owner`) is a read-only mirror of its
  github twin, 10m interval — nothing pushes to gitea anymore. The
  merge verb pokes the `mirror-sync` API for immediacy; the pull
  catches up regardless. Migration ritual (if ever needed again):
  PATCH-rename the repo to `<name>-old` → POST `/repos/migrate`
  (mirror=true, interval=10m, clone the public github URL, owner as
  STRING) → mirror-sync → verify branch parity → delete the `-old`.
  Branch protection on gitea is moot (sync writes bypass it).
