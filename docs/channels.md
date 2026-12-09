# Brand presence registry — Left Coast Games

**The canonical list.** Update whenever a handle, app ID, or URL changes.
Public identity lives here; secrets never do (server `~/opt/web/media/.env`,
mode 600 — record in the Vaultwarden LCG collection when it exists, §3).

## Live presence
| Platform | Handle / URL | Status |
|---|---|---|
| Hub | https://dunaway.io | solar system front door (SPACE_VECTOR repo → hub-web) |
| Plain list | https://dunaway.io/list/ | fallback landing page — **rebranded to Left Coast Games 2026-12-08** |
| Legal | `dunaway.io/list/terms.html` · `/list/privacy.html` | live 2026-12-08 (TikTok dev-app requirement; owner-reviewed boilerplate) |
| Bluesky | https://bsky.app/profile/leftcoastgames.bsky.social | ✅ **connected to Postiz** — automation live |
| YouTube | https://www.youtube.com/@LeftCoastGames | channel live; OAuth creds in server `.env` (2026-12-08); channel connect in Postiz pending |
| TikTok | https://www.tiktok.com/@leftcoastgames3 | account live ("3" — @leftcoastgames is taken by an inert account; accepted) |
| Instagram | https://www.instagram.com/leftcoastgames/ | live; **manual posting** until/unless the Meta API clears review |
| Threads | https://www.threads.com/@leftcoastgames | live; **manual posting** (Meta Graph) |
| Mastodon | TBD — instance approval pending | account created 2026-12-08; capture handle@instance here when approved |
| itch.io | https://leftcoastgames.itch.io/ | company page live |
| Steam | Pandora's Arcade — app **4766820** (store page live, itch-demo screenshots) · Numero — app **5834490** | partner onboarding complete (PartnerID 398536); publisher = "Left Coast Games"; $100/app fee at first submission |

## Dropped / skipped
- **Discord** — dropped 2026-12-08 (owner decision). Flow C's Discord leg removed.
- **Meta developer program** — dropped over video-selfie business verification,
  then **restored same day** (selfie submitted from the phone, review pending).
  Instagram/Threads stay manual until — if — the API clears app review.
- **X/Twitter** — skipped per strategy §5 (pay-per-use API; manual or nothing).
- **Reddit** — manual-only per strategy §5 (account warming TBD).

## Developer accounts / apps
| App | Key / ID | Remaining |
|---|---|---|
| TikTok for Developers | app `leftcoastgames`, client key `awr97usnpa7ehggw` | draft: icon (from logo session), name/category/description, TOS+Privacy URLs (`dunaway.io/list/…`), platform Web, Login Kit redirect `https://postiz.dunaway.io/integrations/social/tiktok`, Content Posting API → **Direct Post ON**, scopes `user.info.basic` + `video.upload` + `video.publish`; pull_by_url domain verification (options TBD); **audit submission after the first private post** |
| Google Cloud (`left-coast-games`) | OAuth client → `YOUTUBE_CLIENT_ID/SECRET` in server `.env` | done 2026-12-08 — Data v3 + Analytics + Reporting enabled; redirect `https://postiz.dunaway.io/integrations/social/youtube`; testing mode, sole test user |
| Meta (Facebook/Instagram) | pending business verification (selfie under review) | app creation → Instagram product + Facebook Login → `instagram_content_publish`, `instagram_basic`, `pages_show_list` → app review → `FACEBOOK_APP_ID/SECRET` |
| Steamworks | PartnerID 398536 | done — publisher name set on both apps |

## Google identity
`leftcoastgames.lcg@gmail.com` — dedicated brand account (channel owner, Cloud
project owner). Forwarding → protonmail: done. Never attach personal mail to
brand registrations (§2).

## Campaign notes
- **Numero (app 5834490) is the first real campaign target** — nearly complete.
  Launch assets ride the pipeline: screenshots via the capture bot, trailer via
  the FFmpeg `steam-assets` preset (SVA spec + capsule dimensions = §12
  mini-project), capsule art via the §4 template, page copy owner-written,
  Steamworks posting manual with the automated reminder checklist.
- Initial announcement post drafted in Postiz (Bluesky channel): *"Check out my
  free web games at dunaway.io! Just fly to the game and press spacebar, the
  interface supports web and mobile."* + solar-system screenshot. **DRAFT ONLY —
  a human clicks publish** (strategy §1).

## Infra identities (private)
- Postiz `https://postiz.dunaway.io` — owner onboarded, registration closed
- n8n `https://n8n.dunaway.io` — licensed, owner account live
- This repo: `git.dunaway.io/ssjmarx/left_coast_games_media_agent` + GitHub mirror
- Website repo: `git.dunaway.io/ssjmarx/SPACE_VECTOR` + GitHub mirror

## Platform uploads from the brand kit
The logo chapter is closed — `brand/exports/` has every size. One sitting of clicks:
- [ ] **TikTok** — `exports/radialpop/flat-button-1024.png` (opaque, squircle) → complete the draft dev app (icon was the last required field) → then TOS/privacy URLs are live at `dunaway.io/list/terms.html` + `/list/privacy.html` → Direct Post toggle → domain verification → save
- [ ] **YouTube** — avatar: `radialpop/flat-button-256.png` on `leftcoastgames.lcg@gmail.com` channel; banner later (2560×1440 = new asset)
- [ ] **Steam** — publisher avatar: `radialpop/flat-button-256.png` in Steamworks (Partner 398536)
- [ ] **Website favicon** — `radialpop/flat-transparent-32.png` → SPACE_VECTOR PR (`site/` + `<link rel=icon>`)
- [ ] **itch.io** — `leftcoastgames.itch.io` profile avatar: `flat-button-256.png`
- [ ] **Mastodon** — when the instance approves: avatar + capture the handle below
