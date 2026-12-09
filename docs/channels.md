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
| Bluesky | https://bsky.app/profile/leftcoastgames.bsky.social | ✅ **connected to Postiz** — automation live · **first public post published 2026-12-08** (post/3n47q3yxoxa2t) · avatar live |
| YouTube | https://www.youtube.com/@LeftCoastGames | **connected to Postiz** — video posts only (text+image not supported by the API) · avatar live |
| TikTok | https://www.tiktok.com/@leftcoastgames3 | account live ("3" — @leftcoastgames taken, accepted) · **sandbox connected to Postiz 2026-12-08, pipeline proven** · production app **audit in review** (demo video uploaded) — public posting unlocks on approval · avatar live |
| Instagram | https://www.instagram.com/leftcoastgames/ | live · **linked to the LCG Facebook Page + Business Suite 2026-12-09** · manual tier (Business Suite Planner) until the Meta dev app clears the new-account risk window · avatar live |
| Threads | https://www.threads.com/@leftcoastgames | live · **linked in Business Suite 2026-12-09** · manual tier · avatar live |
| Mastodon | TBD — instance approval pending | account created 2026-12-08; capture handle@instance here when approved |
| itch.io | https://leftcoastgames.itch.io/ | company page live |
| Steam | Pandora's Arcade — app **4766820** (store page live, itch-demo screenshots) · Numero — app **5834490** | partner onboarding complete (PartnerID 398536); publisher = "Left Coast Games"; $100/app fee at first submission |

| Facebook Page | https://www.facebook.com/profile.php?id=61597521174441 | Page "Left Coast Games" created 2026-12-09 (phone-verified personal account — dunaway.io email tripped signup spam filter) · IG asset connected · avatar live |

## Dropped / skipped
- **Discord** — dropped 2026-12-08 (owner decision). Flow C's Discord leg removed.
- **Meta developer program** — saga: business-verification selfie rejected → FB account disabled → decided to write off Meta → **relented**: new FB account created via phone number (dunaway.io email tripped the spam filter), Page + IG linked in Business Suite; **developer registration currently blocked by the new-account risk engine** (~48h seasoning, retry ~2026-12-11). Postiz IG/Threads automation resumes when it clears.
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
- [x] **TikTok app icon** — `flat-button-1024.png` uploaded to the dev app (history: Added App icon)
- [ ] **Steam** — **no square publisher avatar exists in Steam's model** — the publisher homepage is auto-generated from released titles with a wide header banner; parked until first app ships
- [x] **Website favicon** — `flat-transparent-32.png` + `apple-touch-icon.png` live on dunaway.io/list/ (SPACE_VECTOR `4b7a0bc`), all three pages linked
- [ ] **itch.io** — `leftcoastgames.itch.io` profile avatar: `flat-button-256.png`
- [ ] **Mastodon** — when the instance approves: avatar + capture the handle below
- [ ] **Avatar sweep 2026-12-08: done** — Bluesky · IG · Threads · TikTok profile · Facebook Page · YouTube · itch.io all wearing `flat-button` PNGs; remaining: Mastodon (pending)
- [ ] **Wide-assets session** — FB Page cover (820×312+) · YouTube banner (2560×1440) · Steam publisher homepage header (exists after first release): landscape compositions from globe stills + wordmark
