# dev_log.md — left-coast-games-media-agent

Append-only. Dated entries: what changed and why — evidence, not law.

## 2026-12-15 — the standards adoption

- Adopted the LCG standards: `AGENTS.md`/`.clinerules` symlinks to the
  shared `standards` repo, GPL-3.0 + CC-BY-SA licensing, CI (compose
  config + secret law), the docs/ memory-bank set, and the identity
  sweep (`corey`, `leftcoastgames`).

## 2026-12-25 — the fleet cleanup wave

- The vendored auditors became symlinks into `standards/tools` — the
  fleet tools go single-source (standards#105).
- The gitea side became a pull-mirror fleet: nothing pushes to gitea;
  the merge verb pokes mirror-sync, the 10m pull catches up.
- `class: infrastructure` — the mode line died with the taxonomy.
- The runner compose churned: the home-lab runner joined (the fleet
  peaked at 17 services), the pixelgame/crossroads runners retired, and
  the pywar + leftcoastgames runners joined.
- CI routing: PR refs run hosted; the lab lane served push-to-main
  (standards#113).
- The public docs got the hero law (status line, badge, tunnel host
  out) and the machine facts moved to `shared/`.

## 2026-12-28 — the hosted-verdicts session

- Six PRs merged: the authorship bounds + the docs-site scaffold (#44,
  closing #43), the Credits canon (#45), the three-retired-repos runner
  sweep (#46), hosted verdicts (#47 — every gating check runs on
  GitHub-hosted runners; the lab lane serves dispatch only, superseding
  the 12-25 routing), the kon-kon retirement (#49), and the a11y gate
  adopting the markdown a11y rules (#50, closing #19 — all five gate
  families are `on` now).
- #13 closed with rulings recorded: the email aliases dropped; Bluesky
  rides the standard 3–5/wk cadence through the live Postiz queue;
  Reddit stays an open item; the Mastodon instance is approved; the
  first free game's itch page is ready. The itch pages + deploy
  workflows for all existing free games spun out to #48.

## 2026-12-29 — the lab-free clicks session

- The lab stayed down all day, so the P0 owner-clicks block ran
  remotely against the external dashboards, with the repo contracts
  (channels.md, .env.example) as the ground truth.
- Google: the OAuth consent screen is published to production —
  testing-mode tokens die weekly, production tokens persist. The
  YouTube channel reconnects in Postiz at lab-return (the 12-08
  testing token is dead regardless).
- Meta: the developer-registration risk block (12-11) cleared on the
  phone-account retry; the "Left Coast Games" app exists (Business
  type, Facebook Login + Instagram, redirect per the Postiz pattern)
  with keys captured to shared/. Recovery hardened first (brand Gmail
  added, password set from the trusted session — the account had been
  phone-only since 12-09, which is why the login was unfindable). App
  review deferred: own-account posting runs in dev mode/standard
  access unless Meta demands review at connect.
- TikTok: the production audit is REJECTED — policy: personal/internal
  apps are ineligible for production. Direct Post is private-only
  (SELF_ONLY forced). The ruling (#8): posting rides the audit-free
  inbox/draft path (Postiz "upload without posting"; the owner
  finishes in the TikTok app within 24h — strategy §1's publish
  click). Scopes confirmed complete. Lab-return: media reachability
  for pull_from_url (reverse proxy or R2), the connect (incognito
  workaround), and the one-shot SELF_ONLY flip test.
- #12's sweep landed: the runbook tunnel port matched the compose, the
  Discord webhook step struck (dropped 2026-12-08), the runner count
  became drift-proof phrasing; channels.md carries the Meta app build,
  the post-rejection TikTok checklist, and the avatar-sweep truths;
  strategy.md records the Discord drop and the TikTok ruling in the
  canon; MASTODON_URL sources from env with the current default.

## 2026-12-31: the January shorts slate

- The slate became the fleet's top priority: four pinned-project shorts
  (Numero, Space Vector, Pykrieg, Standards) plus a sponsored short in
  the January 15 window, one a week, a 3 hour cap per short for
  January only. The specific plan lives outside the repo (shared/,
  private); the tracker carries the atoms under the slate epic (#60).
- Filed the epic and its atoms: the shorts toolchain v0 (#61, the
  first rungs of #15), the 9:16 end-card (#62, the first slice of
  #16), the publishing channels live (#63, with #6/#7/#8 as its legs),
  the loudness ruling (#64: shorts at -14 LUFS integrated and
  -1.5 dBTP true peak, devlogs keeping -16, pending ratification
  there), and the five publish gates wearing the authorship label
  (#65 through #70).
- The lab is back up (postiz and n8n answer over the tunnel); the
  remaining channel legs are owner clicks, tracked on #63.
- Style note: new entries here avoid the em dash ahead of the
  authorship gate's strict flip.
