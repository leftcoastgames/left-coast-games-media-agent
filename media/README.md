# Spec: media tree on the server

Everything big lives on the server's encrypted data disk, under the **user-owned**
`/mnt/data/share/lcg/` (created in runbook step 0, no sudo needed):

```
/mnt/data/share/lcg/
├── captures/                    # docs/strategy.md §7 stage 1 — capture bot output
│   └── manifest.yaml            # ONE manifest, one entry per clip (the matcher's vocabulary)
│   └── <game>/<scenario>/clip_NNN.mkv
├── media/
│   ├── devlogs/YYYY-MM/         # masters, 16:9 1080p (§7 stage 7)
│   └── shorts/                  # vertical masters / marked raw cuts (§8 flow B)
├── derivatives/                 # per-platform exports — NEVER the master, never re-exported by hand
│   └── youtube/ · tiktok/ · reels/ · steam-assets/
└── services/                    # docker bind mounts (created per runbook step)
    ├── postgres/ · redis/ · n8n/ · postiz-uploads/ · postiz-config/
```

`manifest.yaml` format (verbatim from STRATEGY.md §7):

```yaml
- id: harvester-demo-seed42
  game: project-oats
  feature: harvesting          # the tag scripts reference
  desc: "Harvester cycles through a full field at dusk, dust plumes"
  file: clip_003.mkv
  duration: 24.3s
  build: a4f9c2e               # git hash of the game build captured
  captured: 2026-12-14
```

## Rules that live here
- **One master, many exports** (§12): masters stay clean in `media/`; every
  platform variant is a derivative produced by FFmpeg workers — no TikTok
  watermarks ever touch Shorts/Reels sources.
- **restic targets** (runbook step 5, once data matters): `services/postgres/`
  via pg_dump, `media/`, `captures/` → external disk + one offsite copy (§9
  backups rule). Bind mounts under `services/` make the backup set obvious.
