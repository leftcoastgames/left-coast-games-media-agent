# Current tasks — living checklist

**Last reviewed:** 2026-12-12. Live state verified over `ssh server`:
all **21 containers** up ~17h after a reboot (postgres / redis / n8n /
temporal / temporal-ui / postiz all healthy — restart policies proven
fleet-wide); nightly backup ran 03:30:08 "backup complete" (6 snapshots);
`/var/lib/{docker,containerd}` rollback copies **deleted**; postiz
`:latest` currently = digest `sha256:0f9082b0…` (image built 2026-12-07).

Docs map: `docs/strategy.md` = what & why · `docs/runbook.md` = how the stack
came up (gates passed — frozen) · `docs/channels.md` = platform registry ·
**this file = the open queue**. The core stack (runbook steps 0–5) is
complete; everything below is platform follow-through + the §7/§8 pipeline.

**Rules**
- One line per item: what · where (`file:line`) · how to verify.
- Checked items are **deleted at the next review** — git history keeps the
  trail (runbook rule: nothing is marked done from memory).
- The standing rule applies to everything here too: one service/script at a
  time, a passing gate before the next.

## P0 — time-sensitive (dates already passed or imminent)

- [ ] **YouTube OAuth — testing mode kills the token ~2026-12-15.** Google
  issues 7-day refresh tokens to external apps in testing status; the
  Postiz YouTube connection was made 2026-12-08 (`docs/channels.md:34`).
  Fix: publish the consent screen to **Production** (owner clicks through
  the unverified-app warning once as sole user), re-connect the channel,
  re-prove restart persistence. Verify: a scheduled video-post draft stays
  authorized past the old expiry.
- [ ] **Meta developer registration** — new-account risk-engine retry was
  ~2026-12-11 (`docs/channels.md:26`). If cleared: create the app → IG
  product + Facebook Login → scopes `instagram_content_publish`,
  `instagram_basic`, `pages_show_list` (`docs/channels.md:35`) → app review
  → then add `FACEBOOK_APP_ID/SECRET` to the postiz env block in
  `infra/docker-compose.yml` (same pass-through lesson as the YouTube keys,
  `docs/server-notes.md:142–145`).
- [ ] **TikTok production audit** — demo video uploaded, in review
  (`docs/channels.md:15`). On approval: swap Postiz from sandbox to
  production keys, confirm Direct Post to `@leftcoastgames3`, retire the
  sandbox note.
- [ ] **Mastodon** — instance approval pending since 12-08
  (`docs/channels.md:18`). When approved: capture `handle@instance` in the
  registry, then fix `MASTODON_URL` in `infra/docker-compose.yml:185`
  (hardcoded `mastodon.social`) if the account lives elsewhere.
- [ ] **Bluesky cadence** — strategy target 3–5/wk; one public post so far
  (2026-12-08, `docs/channels.md:13`). The Postiz queue is live — use it.

## P0 — before any real media lands

- [ ] **Backup cap vs. media volume.** `infra/backup/backup.sh` warns at
  5 GiB / refuses at 8 GiB (lines 30–31, 53) and snapshots `captures/` +
  `media/` + `derivatives/` (lines 68–75). One capture session or one
  1080p master trips the cap. Decide before the pipeline produces data:
  separate restic repo for media / exclude `captures/` / raise the cap.
- [ ] **`derivatives/` contradiction.** Excluded per the script header
  (`backup.sh:15–16`), `docs/server-notes.md:113`, `media/README.md:38` —
  but line 74 backs it up and `README.md:78` lists it as included. Pick
  one (they are regenerable; excluding also helps the cap above).
- [ ] **No offsite copy.** Strategy §9 + `media/README.md:38` require
  "external disk + one offsite copy"; the restic repo sits on the same
  `/mnt/data` disk as the data. Fine while it holds only config + dumps —
  not fine once masters exist (`docs/runbook.md:155` still promises it).
- [ ] **Pin Postiz.** `ghcr.io/gitroomhq/postiz-app:latest`
  (`infra/docker-compose.yml:153`). Pin to the digest or a v2.12.x tag so
  a recreate/pull can't jump versions; current digest `sha256:0f9082b0…`.

## P1 — config / doc drift (small writes, one commit)

- [ ] `infra/.env.example` — add **`TIKTOK_CLIENT_ID` / `TIKTOK_CLIENT_SECRET`**
  (the compose consumes them since 2c4ac2b; the example was never updated)
  plus future `FACEBOOK_APP_ID` / `FACEBOOK_APP_SECRET` stubs.
- [ ] `docs/channels.md` stale lines: TikTok checklist item (62) unchecked
  though icon + sandbox done (15, 64); YouTube avatar (63) and itch.io
  avatar (67) unchecked but line 69 says the sweep covered both; line 69
  itself reads "done" but is `[ ]`; "DRAFT ONLY" announcement note (49–52)
  vs. "first public post published" (13); Meta row (35) still says "selfie
  under review" vs. the line-26 saga.
- [ ] `README.md:59` — "rollback dirs … kept until 2026-12-09, then delete"
  → they are deleted (verified 12-12); mark done.
- [ ] `docs/server-notes.md` — "Cleanup pending" (83) done; "Channel connect
  + restart-persistence test pending owner OAuth click" (146) stale
  (YouTube is connected); heading "steps 0–2 done" under-labels; "Existing
  containers (15 …)" (29) — it is 21 now; add the 12-11 reboot fact.
- [ ] `docs/runbook.md:144` — still says "connect … the Discord webhook";
  Discord dropped 2026-12-08 (`docs/channels.md:25`). `docs/strategy.md` §5
  (line 137) and §8 Flow C (line 311) still list Discord too.
- [ ] **Generic container names** (`postgres`, `redis`, `n8n`, `postiz`,
  `temporal*`) on the shared `web` network — collision risk if a future
  compose project reuses them. At minimum document in server-notes;
  renaming is its own migration — don't rush it.

## P1 — presence (owner clicks; registry: docs/channels.md)

- [ ] **Wide-assets session** — FB Page cover (820×312+), YouTube banner
  (2560×1440), Steam publisher header (exists after first release):
  landscape compositions from globe stills + wordmark
  (`docs/channels.md:70`).
- [ ] **Email aliases** `press@` / `hello@` / `newsletter@` — no status
  recorded anywhere (strategy §2). Check, then record the result here.
- [ ] **Reddit** — manual-only; account creation + warming TBD
  (`docs/channels.md:28`).
- [ ] **Mastodon avatar** when the instance approves (`docs/channels.md:68`).
- [ ] **itch.io page for the first free game** (roadmap Phase 2).
- [ ] **OBS scene set** (roadmap Phase 1 deliverable — unrecorded).
- [ ] **Steam / Numero (app 5834490)** — "Coming Soon" page: screenshots
  via the capture bot, trailer via the `steam-assets` FFmpeg preset,
  capsule art via the §4 template, copy owner-written, posting manual
  (`docs/channels.md:44–48`). Next Fest June 14–21 2027 — registration
  closes **2027-04-25** (strategy §5).

## P1 — things to write: the pipeline (strategy §7/§8 — zero code so far)

Build in this order; write the gate into the item when you start it.

1. [ ] **Capture bot** — Playwright `.spec.ts` scenario runner (headed
   Chromium on the desktop GPU, not headless) + FFmpeg `x11grab` camera;
   second 1080×1920 session for vertical; writes
   `captures/<game>/<scenario>/clip_NNN.mkv` + `captures/manifest.yaml`
   (schema: `media/README.md`). Include a manifest validator (unique ids,
   files exist, durations parse). Gate: one scripted scenario → clip +
   valid manifest entry.
2. [ ] **faster-whisper service** — compose addition + script: beat WAV →
   word-level SRT (`audio/beats/<beat>.wav` convention, §7 stage 3–4).
   Gate: one beat WAV → SRT with word timestamps.
3. [ ] **FFmpeg workers** — scripts for 9:16 blur-pad crop, EBU R128
   loudnorm (−16 LUFS), SRT burn-in, and the `steam-assets` preset (SVA
   trailer spec + capsule sizes = §12 mini-project). Output →
   `derivatives/<platform>/`. Gate: one master → all four derivative
   types, watched.
4. [ ] **Assembler** — beat-markdown parser (`## beat:` schema, §7 stage 2)
   → deterministic `footage:` tag match → `edit-plan.json` (`proposed`) →
   FFmpeg v0 rough cut + **MLT XML** emitter for Kdenlive (§7 stage 6).
   Gate: a 3-beat test script → watchable v0 + MLT opens clean in Kdenlive.
5. [ ] **Matcher** — GLM gap-pass (z.ai plan) for untagged beats; entries
   flagged `glm-proposal`; one-page HTML approval →
   `edit-plan.locked.json`. Nothing renders from an unlocked plan
   (§7 stage 5). Gate: a deliberately unmatched beat → proposal, and the
   render refuses until locked.
6. [ ] **n8n workflows** (JSON committed here, imported on server) — Flow A
   (master drop → loudnorm/SRT → stage in Postiz), Flow B (shorts →
   per-platform exports → staggered queue), Flow C (website RSS → Bluesky;
   the Discord leg is gone). Every title/caption pauses for the owner (§8).
   Gate: Flow C fires end-to-end on a test RSS item.
7. [ ] **Postiz API glue** — YouTube upload as `private` with `publishAt`;
   "not made for kids" preset at upload (§12). Gate: one scheduled test
   upload survives the schedule.

## P2 — brand templates / kit (strategy §4 "build once")

- [ ] YouTube thumbnail master · 9:16 end-card · 16:9 end-card · Steam
  capsule master · per-platform banner masters · planet template (§4).
- [ ] One intro sting + one lower-third style, reused across every video.
- [ ] `brand/tools/press-kit/` — script that zips `brand/exports/` + a fact
  sheet for the site press page.
- [ ] Wide-composite generator (globe stills + wordmark) for the cover /
  banner sizes in the presence section above.

## P2 — deferred services (compose additions, each with its own gate)

- [ ] **Vaultwarden** — a project, not a task (strategy §3, README
  roadmap): deploy behind the tunnel, disable open signups, 2FA on, data
  dir added to restic **before** any import; then migrate the server `.env`
  + every platform credential into the LCG collection.
- [ ] **Uptime Kuma** + ntfy push — know the tunnel died before a scheduled
  post does (§9).
- [ ] **Listmonk** on the existing Brevo SMTP (§2/§9) — needs the
  newsletter alias (above) first.
- [ ] **Caddy** — only if LAN HTTPS is actually wanted (§9).

