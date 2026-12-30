# Server notes — where the machine facts live

This doc used to carry the discovered state of the lab host (disk layout,
container inventory, port and ingress maps, secrets locations) from the
2026-12-08 inspection. That content is reconnaissance, not contract — it
now lives in `shared/home-lab/server-notes.md` (mode 600, rides
`sync.sh`, never in git). Public repos carry the bring-up contract
(`docs/runbook.md`); machine truth rides shared/.

## Engineering lessons from the bring-up (generic — safe to publish)

- **Docker 29 containerd snapshotter:** image + snapshot content lives under
  the *containerd* root, not the docker data-root — a data-root move must
  move BOTH roots or the squeeze stays. Named volumes re-resolve by name at
  the new root.
- **postgres 18+:** the mount MUST be at `/var/lib/postgresql` (the cluster
  lives in `18/docker` under it) — a pre-18 `/var/lib/postgresql/data`
  mount crash-loops the container. `postgres/init/` scripts run only on an
  EMPTY data dir. Alpine images have no bash — init scripts are POSIX
  `#!/bin/sh`.
- **Temporal SQL-visibility caps Text search attributes at 3** and the
  auto-setup image pre-burns 2 — on a fresh cluster, remove them BEFORE the
  first postiz boot (the 502 lesson).
- **compose `.env` vars only reach a container when declared in the service
  `environment:` block** — adding a var to `.env` alone is a no-op.
- **Cloudflare Access:** an Allow policy for Everyone still authenticates;
  only the `Bypass` action exempts a path (webhooks need it).
- **postiz:** `JWT_SECRET` must never rotate (invalidates every session);
  login needs HTTPS or localhost (Secure cookie).
- **n8n:** the encryption key lives in the n8n config mount — losing it
  makes every stored credential unrecoverable, so the backup set must
  include it.
- **redis as a single-user queue:** no maxmemory limit — eviction could
  silently drop scheduled-post jobs.
- **Generic container names** (`postgres`, `redis`, `n8n`, `postiz`,
  `temporal*`) sit on the shared `web` network — a second stack joining the
  network collides by name. Renaming is its own migration; don't rush it.
