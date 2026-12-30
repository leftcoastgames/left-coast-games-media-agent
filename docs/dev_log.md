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
