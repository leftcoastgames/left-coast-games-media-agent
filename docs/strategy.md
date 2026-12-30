# Left Coast Games — Marketing & Automation Strategy

**Domain:** dunaway.io · **Studio brand:** Left Coast Games (LCG)
**Last updated:** 2026-12-08 · **Status:** working strategy — tooling to be self-built on the home lab (Linux + Docker)

This document consolidates the full marketing and tooling plan for Left Coast Games: identity, platform playbook, content system, the automated devlog pipeline, home-lab architecture, and the 90-day roadmap. It is a plan, not a build — every container and script here gets set up locally after the tools are chosen.

---

## Table of contents

1. Ground rules
2. Domain, email & identity foundation
3. Vaultwarden migration (Firefox → Vaultwarden)
4. Brand identity system — the solar system
5. Platform playbook
6. Content system
7. Devlog pipeline — tooling spec
8. Shorts & announcement flows
9. Home lab architecture
10. Website plan — dunaway.io
11. 90-day roadmap
12. Gotchas checklist
13. Open decisions
14. Sources

---

## 1. Ground rules

- **$0/month operating budget.** The domain is already owned; the only future cash costs are optional (Steam Direct's $100/app fee when a Steam page is ready).
- **Fully self-hosted** on the Linux box, one `docker-compose.yml`, free/open-source licenses only.
- **All brand visuals are designed by the owner; all copy is written by the owner.** No AI-generated images and no AI-written marketing copy — ever. That covers the logo, art, video scripts, titles, descriptions, captions, and site copy.
- **AI's permitted role is infrastructure only:** pipeline code, n8n workflow JSON, FFmpeg command generation, transcription timing (whisper), and footage *selection* proposals (the GLM matcher in §7). The matcher can only pick from existing footage, and nothing renders without human approval. AI never generates creative content.
- **Cadence target:** 1 long devlog/month (10-minute target) + 2–3 shorts/week (~10–13 pieces/month).
- **Division of labor:** the owner writes every word and records every syllable; automation captures footage, transcribes, matches, formats, schedules, and mirrors.

---

## 2. Domain, email & identity foundation

### Domain strategy

**dunaway.io is the single property.** Attaching the real name to the professional presence is a deliberate choice, and consolidating on one domain is the right SEO call: all backlink authority accumulates on one host instead of splitting between a studio site and a name site. **Left Coast Games is the studio brand layer** — the logo, the social handles (`@leftcoastgames`), and the solar-system hub experience live on dunaway.io (optionally under `/games` or a `leftcoast.` subpath). This is the standard indie pattern: name-adjacent domain, studio-facing brand.

### Email (already solved)

The existing stack — self-hosted mail with Brevo as relay, Roundcube webmail, Cloudflare in front — covers everything the plan needs. Two extractions:

- **Aliases, not accounts.** Create `press@`, `hello@`, and `newsletter@` as aliases to the brand mailbox. Platform registrations, press, and the newsletter get separate addresses without separate inboxes. Never register a platform with a personal email.
- **Newsletter = Listmonk on the existing Brevo SMTP.** Brevo's free tier allows 300 sends/day (~9,000/month); Listmonk has built-in send throttling, so it meters itself under the cap. No new email infrastructure required.

### Persona firewall

Even with the real name on the domain, keep the operational separation light but consistent:

- Every platform credential lives in the LCG collection of Vaultwarden (see §3).
- A dedicated browser profile (Firefox multi-account container or a separate Chromium profile) is used only for LCG logins — cookies and sessions stay isolated.
- No personal handles in brand bios.
- **Handle audit:** reserve `@leftcoastgames` (or one consistent variant) everywhere *now*, including platforms not in use yet (TikTok, Threads, Mastodon) — squatters are real. Do the availability check, then reserve in one sitting.
- Register the Steam partner account and itch.io account under the brand email. Steam Direct has a $100/app fee and an onboarding backlog — start the process early (see roadmap).

---

## 3. Vaultwarden migration (Firefox → Vaultwarden)

Devices in scope: **one Android phone + two Linux computers (desktop and laptop).** Order matters — the failure mode is deleting Firefox's data before Vaultwarden is proven.

**Server first (Linux box):**

1. Deploy the Vaultwarden container (SQLite is fine for single-user) behind the **existing Cloudflare tunnel** — reuse the infra already there. Enable Argon2 hashing, set an admin token, then **disable open signups immediately** after creating the account.
2. Turn on 2FA for the vault itself (TOTP/WebAuthn). From here on, every new LCG platform account's 2FA seed also lives in Vaultwarden — one vault = credentials + TOTP for the whole brand firewall.
3. Add the Vaultwarden data directory to restic backups **before** importing anything.

**Client migration (desktop → laptop → Android):**

4. **Desktop Firefox** → Settings → Privacy & Security → Saved Logins → **Export Passwords** (CSV). The export is plaintext on disk — import immediately, shred the file, never email it. If Firefox Sync is enabled, the desktop export covers everything Android has synced up.
5. **Import** via the Vaultwarden web vault → Tools → Import data → Firefox (CSV). Spot-check a dozen entries, especially ones with saved-only logins vs. full username/password pairs.
6. **Install Bitwarden clients:** the Firefox extension on both Linux machines, the Android app (Play or F-Droid). Configure: vault timeout = on browser restart (1 minute on Android), autofill on page load.
7. **Android-specific:** Settings → Passwords & accounts → set **Bitwarden as the autofill service**; on Android 14+, also set it as the **credential provider** so new passkeys save into the vault.
8. **Neutralize Firefox's manager:** uncheck "Ask to save passwords"; set `about:config` → `signon.rememberSignons` = false on both machines; and **uncheck Passwords from Firefox Sync** if sync is still used for bookmarks/tabs — otherwise they repopulate.
9. **Run a week in parallel** (both managers active), then delete the logins from Firefox and sign devices out of password sync.
10. **Passkey caveat:** passkeys are generally non-exportable. Any passkey bound to Firefox stays there — re-enroll those few on Bitwarden/Android as they come up.

---

## 4. Brand identity system — the solar system

### Concept (decided)

- The website is a **solar system hub**: visitors fly between **planets, where each planet represents a game**.
- The logo is a **blue orb** with the **California coast recognizable in green**, **white clouds spelling "LCG"**, and a **red chevron vector spaceship** flying around it on an orbit.
- Overall aesthetic direction remains the earlier synthwave look — deep-space backdrop, restrained neon accents — now anchored to the concrete orb/coast/chevron identity.

### Production notes (the owner draws everything; these are craft notes)

- **One master SVG, layered** (Inkscape): orb (blue gradient + terminator shading), California coast path (green), cloud shapes forming LCG (white), red chevron ship, dashed orbit ellipse. Layers = instant variants.
- **Three-size variant hierarchy** — "clouds spelling LCG" will not survive 16px:
  | Variant | Contents | Used for |
  |---|---|---|
  | Full lockup | orbit + orb + LCG clouds + wordmark | website headers, thumbnails, banners |
  | Medium | orb + coast + ship | avatars, social profiles, Steam capsule |
  | Small/favicon | orb silhouette with coast only | 16/32px — test in a real tab bar |
- **The chevron is the motion glyph.** Reuse it everywhere as animation: loading spinner (ship orbiting the orb), play-button surrogate, progress marker on the site. Brand recognition in 3 seconds of a short comes from motion repetition, not logo detail.
- **Clouds spelling LCG:** keep the letters readable in the medium variant; abstract shapes are fine at small sizes.

### Palette & type (direction — owner locks final values)

| Element | Direction |
|---|---|
| Anchor colors | Orb blue, California-coast green, cloud white, chevron red — on a deep-space near-black base |
| Starting points | Deep space `#12071F` / `#0F0E17`, magenta `#F72585`, cyan `#2DE1FC`, sunset orange `#FF6C11`, off-white text `#F5F3FF` |
| Restraint rule | Max 2 neon accents per asset — neon soup is the #1 synthwave failure mode |
| Type | Free/OFL Google Fonts: display (Orbitron, Audiowide, or Monoton for the wordmark) + legible body face (Space Grotesk, Inter). Must survive 24px Steam-page rendering |

### Templates to build once

YouTube thumbnail master · 9:16 end-card · 16:9 end-card · Steam capsule master · per-platform banner masters · **planet template** (below) · one intro sting + one lower-third style used across every video.

### Planet = game art system

One Inkscape template (fixed lighting direction, ring/moon slots, palette slots) → each game gets a planet variant. The same art then serves the hub, thumbnails, and Steam capsules — consistency for free, and the hub *is* the games catalog.

---

## 5. Platform playbook

| Platform | Role | Cadence | Automation route |
|---|---|---|---|
| **YouTube** | Anchor. Long devlogs + Shorts mirror | 1 long/mo, shorts mirrored | YouTube Data API v3 (via Postiz/n8n) |
| **YouTube Shorts** | Discovery engine | 2–3/wk | Same API. **≤3 minutes, 9:16 or 1:1, 1080×1920** |
| **TikTok** | Discovery engine | 2–3/wk | Content Posting API — the production audit is closed to personal apps by policy (rejected 2026-12-29); unaudited Direct Post stays private-only. Posting goes through the audit-free inbox/draft path: Postiz stages into the TikTok inbox, the owner finishes in the app within 24h (#8 ruling) |
| **Instagram Reels** | Discovery + portfolio | 2–3/wk | Graph API — needs Meta app review + professional account; 100 posts/24h cap. Approval takes days–weeks; submit early |
| **Bluesky** | Dev community + announcement mirror | 3–5/wk | **Fully open API, app passwords — the easiest automatable platform. Automate this one first.** |
| **X/Twitter** | Announcement mirror | 2–3/wk | **API free tier discontinued (Feb 2026). Pay-per-use: $0.015/post, $0.20 per post with a link.** At $0 budget: post manually (2 min/week) or skip initially |
| **Reddit** | Credibility + feedback | 1–2/wk, thread-style | **Manual only.** r/IndieDev, r/IndieGaming, r/playmygame, r/gamedevscreens, r/DestroyMyGame. Respect ~9:1 participation-to-promo norms; automation here burns the brand |
| **Discord** | dropped 2026-12-08 (owner decision; docs/channels.md) | — | — |
| **Steam** | Sales storefront | Milestone-driven | **No marketing API.** Steamworks news/announcements are manual — automate a *reminder checklist*, not the posting |
| **itch.io** | Free games home + devlog mirror | Per release | Manual; hosting + API for game data |

**The $0 insight:** platforms split into three tiers — *fully automatable free* (YouTube, Bluesky), *automatable after one-time app review* (Instagram; TikTok's review turned out closed to personal apps), and *manual-by-design* (Reddit, Steam, itch, X-until-budget-changes). Build the pipeline for tier 1 immediately, submit tier-2 API applications in week 1, and never automate tier 3. TikTok landed between the tiers on 2026-12-29: the inbox/draft path automates the upload; the publish click stays human (#8).

**Key API facts (verified 2026-12):**

- YouTube Data API: 10,000 quota units/day default; each `videos.insert` costs 1,600 → ~6 uploads/day ceiling. Volume is fine; don't build polling loops that waste units.
- YouTube Shorts classification is mechanical: ≤3:00, square or vertical, nothing else. No hashtag fixes a 16:9 file.
- Steam Next Fest: **the February 2027 edition was cancelled**; the June 2027 edition runs **June 14–21, 2027, registration closes April 25, 2027**. That is the target event.

---

## 6. Content system

### Batch rhythm

One recording day per month generates the long devlog *and* 8–12 short-able moments. Each month of build progress gets mined twice — long-form for depth, shorts for reach.

### Long devlog (10-minute target, monthly)

Structural beats (the owner fills them with their own words):

1. **Cold open:** the thing working — 15s payoff first, no channel intro
2. **"What I set out to do this month"** — 30–45s
3. **The build:** 2–3 deep segments, screen capture + narration
4. **A thing that went wrong** — retention gold; save one good failure per month
5. **What's next + one explicit ask** (wishlist / play the demo)

### Shorts — five repeatable formats to rotate (2–3/wk ≈ 10–12/mo)

| Format | Source | Effort |
|---|---|---|
| Feature demo ("watch this thing work") | capture of new mechanic | low |
| Before/after refactor or visual glow-up | git-adjacent captures | low |
| Bug-of-the-week (failure as content) | clip graveyard | low |
| Timelapse (speedrun of a build session) | screen recording | very low |
| Prototype playtest reaction | raw playtest footage | medium |

### Hard export rules

Master everything in **16:9 1080p**; derive 9:16 per platform. **Never upload a TikTok-watermarked file to Reels or Shorts** (both downrank detected watermarks) — the pipeline keeps clean masters and cuts platform-specific exports. YouTube "not made for kids" gets set correctly at upload (the pipeline pre-sets it).

---

## 7. Devlog pipeline — tooling spec

Target: one 10-minute devlog/month, ~8–10h of owner time (vs. 20–30h fully manual). AI appears in exactly one place — footage *selection* — and outputs proposals that never render without approval.

```
 ┌──────────────┐   ┌───────────────┐   ┌─────────────────┐
 │ CAPTURE BOT  │   │ SCRIPT (you)  │   │ NARRATION (you) │
 │ Playwright + │   │ beats + tags  │   │ 1 wav per beat  │
 │ ffmpeg x11grab│  └───────┬───────┘   └────────┬────────┘
 └──────┬───────┘          │ (tags→manifest)    │
        │ manifest.json    ▼                    ▼
        │        ┌──────────────────────────────────────┐
        └───────►│ faster-whisper → word-level SRT/beat │
                 └──────────────────┬───────────────────┘
                                    ▼
                 ┌──────────────────────────────────────┐
                 │ MATCHER: tags (deterministic)        │
                 │  + GLM proposals (z.ai plan)         │
                 │  → edit-plan.json [PROPOSED]         │
                 │  → you approve → [LOCKED]            │
                 └──────────────────┬───────────────────┘
                                    ▼
                 ┌──────────────────────────────────────┐
                 │ ASSEMBLER: FFmpeg v0 rough cut (mp4) │
                 │            + MLT XML for Kdenlive    │
                 └──────────────────┬───────────────────┘
                                    ▼
                    Kdenlive polish → master 16:9 1080p
                                    ▼
              Flow A: loudnorm / SRT / Postiz → YouTube schedule
```

### Stage 1 — Capture bot (new home-lab service)

Playwright's built-in `recordVideo` is **debug-grade**: WebM/VP8 only, no page audio, Firefox/WebKit capped at ~25fps, limited quality. Fine for smoke tests, not for marketing footage. The architecture therefore separates **driver** from **camera**:

- **Engine-native path (gold standard).** If the engine supports offline rendering, use it: **Godot 4 Movie Maker** (`--write-movie` — deterministic, renders slower than realtime, every frame perfect, MJPEG AVI + WAV), Unity Recorder (Timeline capture), or Unreal Movie Render Queue. Engine-native capture beats screen capture on every axis when available — no dropped frames, deterministic seeds.
- **Web-build path (Playwright + FFmpeg).** For web builds and "player's eye view" authenticity:
  - **Playwright = the driver.** Headed Chromium on a real display with the desktop GPU (not a headless container — WebGL under SwiftShader looks bad). One `.spec.ts` per capture scenario: scripted playthroughs, seed overrides, dev cheats/console commands ("spawn the harvester, drive camera path A, 20 seconds"), fixed 1920×1080, cursor hidden or replaced with a fake-cursor overlay.
  - **FFmpeg = the camera.** `x11grab` recording the display while Playwright drives — 60fps, H.264/ProRes, game audio via Pulse if wanted. The orchestrator and storage live on the server; the camera lives on the desktop GPU box.
  - Run a **second 1080×1920 viewport** session for native vertical captures (shorts).
- **Output = clips + manifest.** Every capture lands in `captures/<game>/<scenario>/` with a manifest entry. Manifest descriptions are the matcher's vocabulary — write them carefully.

```yaml
  # captures/manifest.yaml (one entry per clip)
- id: harvester-demo-seed42
  game: project-oats
  feature: harvesting          # the tag scripts reference
  desc: "Harvester cycles through a full field at dusk, dust plumes"
  file: clip_003.mkv
  duration: 24.3s
  build: a4f9c2e               # git hash of the game build captured
  captured: 2026-12-14
```

### Stage 2 — Script schema (owner-written; AI never touches this file)

Markdown per devlog, beats with footage tags referencing manifest IDs:

```markdown
## beat: cold_open        # target 0:00–0:15
Say: <owner's words, verbatim>
footage: @harvester-demo-seed42

## beat: what_shipped     # target 0:15–1:30
Say: <...>
footage: @ui-new-menu, @planetgen-timelapse
```

Self-tagged beats make matching deterministic — zero AI needed for them.

### Stage 3–4 — Narration + transcription

Record **one WAV per beat** (Audacity or OBS, 48kHz), filename = beat ID — sync becomes trivial and re-records never ripple through the edit. faster-whisper transcribes each beat to SRT with word timestamps. **The script text is ground truth for any copy**; whisper is only for timing.

### Stage 5 — Footage matching (the one AI step: selection, not generation)

1. **Deterministic pass:** resolve the script's `footage:` tags against the manifest.
2. **Gap pass:** for untagged beats (or clips shorter than the beat), the matcher sends the beat transcript + manifest descriptions/durations to GLM (z.ai plan) and gets back ranked candidate clips with suggested in/out points.
3. **Output = `edit-plan.json`**, every entry flagged `proposed`.
4. **Approval gate:** a one-page HTML review (or a YAML hand-edit) — approve/adjust → `edit-plan.locked.json`. Nothing renders from an unapproved plan, and the matcher can only select existing footage.

```json
{
  "devlog": "2026-12",
  "status": "proposed",
  "beats": [
    {
      "id": "cold_open",
      "narration": "audio/beats/cold_open.wav",
      "duration_s": 14.2,
      "clip": "captures/project-oats/harvester-demo/clip_003.mkv",
      "clip_in": "00:00:04.000",
      "clip_out": "00:00:18.200",
      "fit": "cut",
      "source": "tag",
      "notes": ""
    }
  ]
}
```

(`fit`: `cut` | `hold-last` | `speed`; `source`: `tag` | `glm-proposal` | `manual`.)

### Stage 6 — Skeleton assembly

- **v0 rough cut, fully automated (FFmpeg):** per beat, trim/speed-hold the clip to narration duration (clip longer → cut at the plan's out-point; shorter → hold last frame or 0.85× speed), concat beats, narration at −16 LUFS (EBU R128), music bed ducked ~−18 dB, optional SRT burn-in for the review pass. Watchable in minutes.
- **v1 editor handoff:** the same edit-plan also emits an **MLT XML project** — open it in Kdenlive and the timeline is already populated (clips cut, narration on A1, music on A2, beat markers on the timeline). Polish starts from 80%.
- **Format note:** Kdenlive has no CMX3600 EDL import, so MLT XML is the handoff format. If DaVinci Resolve free is preferred instead, generate EDL/FCPXML — but free Resolve on Linux can't natively decode H.264/AAC and wants ProRes/DNxHR intermediates (an extra FFmpeg transcode step). **Kdenlive is the default NLE for this pipeline.**

### Stage 7 — Polish → publish (Flow A)

Manual polish pass: transitions, zooms, sound design, extra b-roll. Export master 16:9 1080p → drop into `media/devlogs/YYYY-MM/` → loudnorm check, whisper SRT draft, stage in Postiz → **owner writes title + description** → YouTube API upload as `private` with a `publishAt` schedule.

**Time budget:** capture ≈ automated · script ~2–3h · narration ~1h · approval+polish ~3–4h → **~8–10h/month per devlog**.

---

## 8. Shorts & announcement flows

### Flow B — weekly shorts

Mark in/out points on raw captures (or drop finished vertical cuts) → n8n → FFmpeg renders per-platform exports (no cross-watermarks) → SRT burned in after the owner's caption edit → Postiz queues YT Shorts + TikTok + Reels with staggered slots → approve once, publish everywhere.

Bonus: the capture bot's manifest doubles as the shorts clip library — the same matcher can propose 30–60s vertical cuts from existing footage, and the 1080×1920 viewport session yields native vertical captures.

### Flow C — announcements

Website RSS → n8n → auto-post to Bluesky (the Discord leg was removed 2026-12-08) → generates a *draft reminder* for Reddit/Steam/itch (the manual platforms).

**Design principle across all flows:** automation handles everything *mechanical* (formats, uploads, caption timing, scheduling, mirrors) and nothing *creative*. Every caption, title, and description field pauses for the owner. The z.ai Coding Plan stays strictly on the infrastructure side — pipeline scripts, n8n workflow JSONs, FFmpeg command builders, glue code.

---

## 9. Home lab architecture

One Linux box, one `docker-compose.yml`, all free licenses:

| Service | Job | Notes |
|---|---|---|
| **Postiz** (AGPL-3.0) | Scheduling UI for ~25 channels incl. YouTube, TikTok, IG, Bluesky, Reddit, Discord | The only component that talks to social APIs. Self-host = create a developer app per network |
| **n8n** (community edition) | Orchestrator: file watchers, FFmpeg glue, RSS triggers, webhooks | Ships a YouTube node; **no built-in TikTok/IG nodes** — route those through Postiz or HTTP Request nodes |
| **Postgres** | Shared DB for Postiz + n8n | One instance, two databases (Vaultwarden/SQLite separate) |
| **Redis** | Job queues | Required by Postiz |
| **FFmpeg workers** (own scripts) | Derivative renders: 9:16 blur-pad crop, loudness normalize (EBU R128), SRT burn-in, steam-assets preset | Triggered by n8n on master drop |
| **faster-whisper** (container) | Auto-caption SRT generation | Owner edits SRT text before burn-in — copy stays 100% human |
| **Matcher** (own script) | edit-plan generation via GLM (z.ai plan) | Proposals only; human approval gate |
| **Caddy** | TLS reverse proxy for the LAN dashboard | Auto-HTTPS on internal hostnames |
| **Cloudflare Tunnel** | Inbound webhooks (upload notifications, form posts) with **zero open ports** | Free; domain already on Cloudflare |
| **MinIO** (optional) | Media store: masters, derivatives, thumbnails | Or plain ZFS/dataset folder + cron |
| **restic** (cron) | Backups: configs, DB dumps, masters, Vaultwarden data → external disk + one offsite copy | Non-negotiable once masters exist |
| **Uptime Kuma** | Monitoring with ntfy push alerts to the phone | Know the tunnel died before a scheduled post does |
| **Vaultwarden** | Credential isolation + TOTP storage | See §3 |
| **Listmonk** | Newsletter on the existing Brevo SMTP | 300 sends/day free cap; Listmonk throttles under it |

**Backups rule:** restic covers configs + DB dumps + masters → external disk + one offsite copy.

---

## 10. Website plan — dunaway.io

**Stack:** Astro (static, fast, RSS built-in), served from the box behind the Cloudflare tunnel — or GitHub Pages if the box should stay out of the serving path. Static means the site survives home-lab downtime.

**The hub, crawlable.** A pure WebGL/Three.js canvas is invisible to Google and screen readers — it would waste the SEO consolidated onto dunaway.io. Therefore:

- **v1:** animated **SVG/CSS hub** — planets as real links on a starfield, chevron ship flies on click, CSS orbit animation with a `prefers-reduced-motion` fallback. Each planet links to a server-rendered game page.
- **v2 (later):** the same DOM upgradeable into a WebGL flight scene when JS loads. Get the "fly between planets" feel without sacrificing indexing.

**Pages:**

| Page | Contents |
|---|---|
| Hub landing | Solar-system hero, wishlist CTA, newsletter form |
| `/games/<slug>` | Per-game page: description, itch embed / Steam wishlist CTA, related devlog posts |
| Devlog blog | Canonical long-form home; YouTube embed + written version = SEO |
| Press kit | Logo pack, capsules, fact sheet, boilerplate — static page + zip |
| Play page | itch.io iframe embeds (free games in-browser) |
| About | Studio/brand persona only |

Newsletter (Listmonk) subscription form on the landing page and every devlog. **RSS everywhere** — it's the spine that Flow C automates from.

---

## 11. 90-day roadmap

Starting mid-December 2026.

| Phase | Weeks | Deliverables |
|---|---|---|
| **Foundation** | 1–2 | Email aliases (`press@`/`hello@`/`newsletter@`) · **Vaultwarden migration complete (§3)** · handle reservation sweep · logo/type locked, master SVG built · OBS scene set · Docker base up (Caddy, tunnel, Postgres, Postiz, n8n) · **Meta + TikTok API applications submitted** (approvals are the critical path) |
| **Presence** | 3–6 | Website hub live with first planet(s) · YouTube channel branded · Bluesky + Discord wired and automated · itch.io page for the first free game · first 6 shorts published manually via native apps |
| **Pipeline** | 7–10 | Capture bot + first choreography specs (§7 Stage 1) · Flow A end-to-end (script → skeleton → Kdenlive polish → publish) · whisper captioning live · edit-plan matcher with approval gate · **Steam "Coming Soon" page submitted** (start Steam Direct onboarding early — backlog is long) · first long devlog recorded and edited |
| **Launch** | 11–13 | First long devlog published + mirrored everywhere · Listmonk newsletter live · first metrics review (double down on whichever short format retained best) · demo locked for **Steam Next Fest June 14–21, 2027 — registration closes April 25, 2027** |

---

## 12. Gotchas checklist

- **App review timelines are the critical path.** Meta approval takes days-to-weeks — submit in week 1 even though it's not used until month 2. TikTok's production audit is closed to personal apps by policy (rejected 2026-12-29) — TikTok uses the audit-free inbox path instead (#8).
- **YouTube quota:** don't build polling loops that burn units; ~6 uploads/day ceiling is plenty for this volume.
- **Shorts classification is mechanical:** ≤3:00, square or vertical. Re-trim and re-upload if a file misses the feed.
- **Reddit norms beat Reddit API.** Free OAuth exists, but automated self-promo gets accounts banned faster than it gets wishlists.
- **Mark YouTube "not made for kids"** correctly at upload; the pipeline pre-sets it.
- **Steam trailer specs** (SVA) and capsule dimensions are their own mini-project — add a `steam-assets/` render preset to the FFmpeg workers.
- **One master, many exports** — never manually re-export; never risk watermark contamination across platforms.
- **Back up the vault before importing into it**; run both password managers in parallel for a week before deleting Firefox data.
- **Passkeys don't export** — re-enroll them as they come up.
- **AGPL note:** Postiz is AGPL-3.0 — fine for self-use.
- **Free Resolve on Linux** needs ProRes/DNxHR intermediates (no native H.264/AAC decode) — one reason Kdenlive is the default NLE.

---

## 13. Open decisions

| Decision | Options | Lean |
|---|---|---|
| Scheduler | **Postiz** (AGPL, fully free, ~25 channels) vs. **Mixpost** (Lite free / Pro $299 one-time) | Postiz — everything lives in Postiz's channel list; revisit if its editor grates |
| NLE | **Kdenlive** (MLT XML handoff, smooth Linux) vs. **DaVinci Resolve free** (EDL/FCPXML, needs transcode step) | Kdenlive |
| Hub v1 | SVG/CSS now, WebGL later — or straight to WebGL | SVG/CSS v1 (crawlable), WebGL v2 |
| Capture path per game | Engine-native movie mode (Godot `--write-movie`, Unity Recorder, Unreal MRQ) vs. Playwright + x11grab | Engine-native where available; Playwright for web builds / player's-eye shots |

---

## 14. Sources

Facts verified December 2026:

- Steamworks — upcoming events: <https://partner.steamgames.com/doc/marketing/upcoming_events>
- Steamworks — Feb 2027 Next Fest cancelled: <https://partner.steamgames.com/doc/marketing/upcoming_events/nextfest/feb_2027>
- Steamworks — June 2027 Next Fest: <https://partner.steamgames.com/doc/marketing/upcoming_events/nextfest/june_2027>
- Google — YouTube Data API quota & compliance audits: <https://developers.google.com/youtube/data/guides/quota_and_compliance_audits>
- Google — 3-minute Shorts: <https://support.google.com/youtube/answer/15424877>
- Postiz (AGPL, self-host, channels): <https://postiz.com>
- Mixpost pricing: <https://mixpost.app/pricing>
- X API pricing 2026 (pay-per-use): <https://postproxy.dev/blog/x-api-pricing-2026>
- TikTok Content Posting API prerequisites: <https://developers.tiktok.com/doc/content-posting-api-get-started>
- TikTok API caps (unaudited clients): <https://www.outstand.so/blog/tiktok-api-pricing>
- Meta — Instagram content publishing limits: <https://developers.facebook.com/documentation/instagram-platform/content-publishing>
- n8n platform node coverage (no TikTok/IG nodes): <https://postwire.io/n8n/post-to-tiktok-instagram-youtube>
- Playwright video docs: <https://playwright.dev/docs/videos>
- Playwright recording limits (25fps, no audio): <https://currents.dev/posts/playwright-video-recording-in-ci-modes-cost-and-fixes>
- playwright-recorder-plus (no-audio confirmation): <https://github.com/MuTsunTsai/playwright-recorder-plus>
- Kdenlive EDL tooling context: <https://forum.kde.org/viewtopic.php?f=265&t=115254&p=282345&hilit=KdenParse.html>
- Godot Movie Maker docs: <https://docs.godotengine.org/en/latest/tutorials/animation/creating_movies.html>
- Brevo free tier limits: <https://emailsoftwarereview.com/brevo-pricing-review>
