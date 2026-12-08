# Runbook — bring-up contract

**Standing rule:** one service at a time, gate passed before the next starts.
No service goes up out of order; no gate is skipped or marked done from memory.

Deploy a change to the server:
```
rsync -av --exclude .env ~/left_coast_games_media_agent/infra/ server:~/opt/web/media/
```
First-time on the server: `cp .env.example .env && chmod 600 .env`, fill secrets
(`openssl rand -base64 24` / `48` per the comments), then bring up only the
current step's service: `docker compose up -d <service>`.

---

## Step 0 — prereq (sudo pieces pasted by the owner, rest as corey)

**Why:** Docker data-root is `/var/lib/docker` and `/var` has only 3.2G free;
the new stack needs ~4G+ of images. `/srv` has 197G free on the same encrypted
NVMe VG. LVM has no free extents, so growing `/var` is not an option.

Owner pastes into their ssh session (brief full-stack downtime, ~1 min):
```bash
cat /etc/docker/daemon.json 2>/dev/null   # if this exists, MERGE the key below instead
sudo systemctl stop docker docker.socket containerd
sudo mkdir -p /srv/docker
sudo rsync -aP /var/lib/docker/ /srv/docker/     # trailing slashes matter
sudo mv /var/lib/docker /var/lib/docker.old
sudo mkdir -p /etc/docker
printf '{ "data-root": "/srv/docker" }\n' | sudo tee /etc/docker/daemon.json
sudo systemctl start containerd docker docker.socket
```
Verify (corey): `docker info | grep 'Docker Root Dir'` → `/srv/docker`;
`docker ps -a` → all 15 containers up; sites + webmail still answer.
Delete `/var/lib/docker.old` only after a day of confidence.

As corey (no sudo — path is user-owned):
```bash
mkdir -p /mnt/data/share/lcg/{captures,media/devlogs,media/shorts,derivatives,services/{postgres,redis,n8n,postiz-uploads,postiz-config}}
```

**Gate 0:** new data-root active · all containers back · `df -h /var /srv` sane ·
media tree exists.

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

**4a (tunnel first):** dashboard hostname `postiz.dunaway.io` → `http://postiz:4007`
(verify the port against the canonical file below — it has drifted across
releases: 3000/4200 → 5000 → 4007).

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
- connect **Bluesky** (strategy §5 tier-1) and the Discord webhook
- create a post as **DRAFT** — nothing publishes without the owner's click

**Gate 4:** HTTPS login · onboarding done · Bluesky connected · draft-only post.

---

## Step 5 — backups hook (before any real data matters)

- nightly `pg_dump -Fc` of `postiz` + `n8n` into `/mnt/data/share/lcg/backups/`
  (cron or an n8n schedule workflow — its own first real n8n use)
- restic init → external disk + one offsite copy (§9); needs `sudo apt install
  restic` + repo config = its own session, don't squeeze it in

**Gate 5:** a dump restores into a scratch DB · restic snapshot exists.
