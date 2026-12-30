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
| TikTok | https://www.tiktok.com/@leftcoastgames3 | account live ("3" — @leftcoastgames taken, accepted) · **sandbox connected to Postiz 2026-12-08, pipeline proven** · production audit **rejected 2026-12-29** (reviewer: personal/internal apps ineligible for production — policy, no resubmission) · Direct Post stays private-only (SELF_ONLY forced); **posting rides the audit-free inbox/draft path** (Postiz "upload without posting", owner finishes in the TikTok app within 24h — ruling on #8) · scopes complete · avatar live |
| Instagram | https://www.instagram.com/leftcoastgames/ | live · **linked to the LCG Facebook Page + Business Suite 2026-12-09** · manual tier (Business Suite Planner) until the Meta dev app clears the new-account risk window · avatar live |
| Threads | https://www.threads.com/@leftcoastgames | live · **linked in Business Suite 2026-12-09** · manual tier · avatar live |
| Mastodon | TBD | instance approved (the 2026-12-28 ruling on #13); avatar is an owner click; account created 2026-12-08 — capture handle@instance here |
| itch.io | https://leftcoastgames.itch.io/ | company page live |
| Steam | Pandora's Arcade — app **4766820** (store page live, itch-demo screenshots) · Numero — app **5834490** | partner onboarding complete (PartnerID 398536); publisher = "Left Coast Games"; $100/app fee at first submission |

| Facebook Page | https://www.facebook.com/profile.php?id=61597521174441 | Page "Left Coast Games" created 2026-12-09 (phone-verified personal account — dunaway.io email tripped signup spam filter) · IG asset connected · avatar live |

## Dropped / skipped
- **Discord** — dropped 2026-12-08 (owner decision). Flow C's Discord leg removed.
- **Meta developer program** — saga: business-verification selfie rejected → FB account disabled → decided to write off Meta → **relented**: new FB account created via phone number (dunaway.io email tripped the spam filter), Page + IG linked in Business Suite. **Registration cleared 2026-12-29** (the 12-11 risk block needed 18 days, not 2 — retry from the trusted session): the "Left Coast Games" app exists (Business type + business portfolio, Facebook Login + Instagram products, redirect per Postiz's /integrations/social pattern); keys captured to shared/ (never committed); recovery hardened (brand Gmail added, password set from the trusted session — the account had been phone-only since 12-09). The connect test + FACEBOOK_APP_ID/SECRET env landing ride the lab's return; app review deferred — own-account posting runs in dev mode/standard access unless Meta demands review at connect.
- **X/Twitter** — skipped per strategy §5 (pay-per-use API; manual or nothing).
- **Reddit** — manual-only per strategy §5 (account warming TBD).

## Developer accounts / apps
| App | Key / ID | Remaining |
|---|---|---|
| TikTok for Developers | app `leftcoastgames`, client key `awr97usnpa7ehggw` | draft: icon (from logo session), name/category/description, TOS+Privacy URLs (`dunaway.io/list/…`), platform Web, Login Kit redirect `https://postiz.dunaway.io/integrations/social/tiktok`, Content Posting API → **Direct Post ON**, scopes `user.info.basic` + `video.upload` + `video.publish`; pull_by_url domain verification (options TBD); **audit submission after the first private post** |
| Google Cloud (`left-coast-games`) | OAuth client → `YOUTUBE_CLIENT_ID/SECRET` in server `.env` | done 2026-12-08 — Data v3 + Analytics + Reporting enabled; redirect `https://postiz.dunaway.io/integrations/social/youtube`; **consent screen published to production 2026-12-29** (testing-mode tokens expire weekly; production persists — unverified is fine for a sole-user app). Lab-return: reconnect the YouTube channel in Postiz — the 12-08 testing token is long dead; a reconnect mints a production-lived one |
| Meta (Facebook/Instagram) | app `Left Coast Games` created 2026-12-29 (registration cleared — saga above) | products: Facebook Login + Instagram; redirect per Postiz's /integrations/social pattern; permissions `instagram_content_publish`, `instagram_basic`, `pages_show_list`; app review deferred (own-account posting runs dev mode/standard access) → `FACEBOOK_APP_ID/SECRET` captured in shared/ |
| Steamworks | PartnerID 398536 | done — publisher name set on both apps |

## Google identity
The brand's Google account (address in `shared/home-lab/`) owns the channel
and the Cloud project. Never attach personal mail to brand registrations (§2).

## Campaign notes
- **Numero (app 5834490) is the first real campaign target** — nearly complete.
  Launch assets ride the pipeline: screenshots via the capture bot, trailer via
  the FFmpeg `steam-assets` preset (SVA spec + capsule dimensions = §12
  mini-project), capsule art via the §4 template, page copy owner-written,
  Steamworks posting manual with the automated reminder checklist.
- The first announcement post was drafted in Postiz (Bluesky channel): *"Check out my
  free web games at dunaway.io! Just fly to the game and press spacebar, the
  interface supports web and mobile."* + solar-system screenshot — **published
  2026-12-08** (post/3n47q3yxoxa2t; the human click, strategy §1).

## Infra identities (private)
- Postiz `https://postiz.dunaway.io` — owner onboarded, registration closed
- n8n `https://n8n.dunaway.io` — licensed, owner account live
- This repo: GitHub (canonical) + the private gitea pull-mirror (topology in `shared/gitea.env`)
- Website repo: same twin pattern (space-vector)

## Platform uploads from the brand kit
The logo chapter is closed — `brand/exports/` has every size. One sitting of clicks:
- [x] **TikTok dev app** — complete (icon, TOS/privacy URLs at `dunaway.io/list/…`, Direct Post ON, scopes set); the production audit was rejected 2026-12-29 (#8) — posting rides the inbox path; remaining: the `pull_by_url` domain verification for media reachability
- [x] **YouTube avatar** — `radialpop/flat-button-256.png` live on the brand Google account's channel; banner later (2560×1440 = new asset)
- [x] **TikTok app icon** — `flat-button-1024.png` uploaded to the dev app (history: Added App icon)
- [ ] **Steam** — **no square publisher avatar exists in Steam's model** — the publisher homepage is auto-generated from released titles with a wide header banner; parked until first app ships
- [x] **Website favicon** — `flat-transparent-32.png` + `apple-touch-icon.png` live on dunaway.io/list/ (SPACE_VECTOR `4b7a0bc`), all three pages linked
- [x] **itch.io avatar** — `flat-button-256.png` live on `leftcoastgames.itch.io`
- [ ] **Mastodon** — instance approved (2026-12-28): avatar + capture the handle in the presence table
- [x] **Avatar sweep 2026-12-08: done** — Bluesky · IG · Threads · TikTok profile · Facebook Page · YouTube · itch.io all wearing `flat-button` PNGs; remaining: Mastodon avatar (owner click)
- [ ] **Wide-assets session** — FB Page cover (820×312+) · YouTube banner (2560×1440) · Steam publisher homepage header (exists after first release): landscape compositions from globe stills + wordmark
