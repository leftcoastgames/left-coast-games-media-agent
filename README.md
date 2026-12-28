# Left Coast Games Media Agent

Infrastructure and pipeline code for the LCG marketing/automation
stack on the home lab (`server`, lab-host). The plan and ground rules
live in [docs/strategy.md](docs/strategy.md); this repo turns its §9
(home-lab architecture) into reality, one service at a time, with a
passing test gate between each. Standing rule: AI is infrastructure
only; nothing creative is AI-generated, and nothing renders or
publishes without human approval (§1).

[![Documentation Status](https://readthedocs.org/projects/left-coast-games-media-agent/badge/?version=latest)](https://left-coast-games-media-agent.readthedocs.io/en/latest/)

Status: infrastructure · the LCG marketing/automation stack on the home lab

## CI/CD

<!-- Put the exact commands to CI/CD the repo here. -->

    ./tools/check.sh

## Usage

- `infra/`: docker-compose.yml + .env.example + postgres init +
  backup/ (nightly restic + pg_dump); the deploy target is
  `server:~/opt/web/media/` by rsync
- `brand/`: the finished brand kit (the lcg4 logo set, exports, globe
  animations); see `brand/README.md`
- `media/`: the spec for the media tree
- `docs/`: strategy (the plan), runbook (the bring-up contract: the
  deploy ritual, the build order, the backup story, steps 0-5 with
  their passed gates), server-notes, channels, current-tasks

One remote, two pushes: `git push` updates gitea (fetch) and both
gitea and github (push).

## Credits

The media agent is built and operated by Corey Dunaway
(corey@dunaway.io); every published creative is human-made, AI is
infrastructure only (strategy §1). Third-party assets keep their own
license (documented in LICENSE.ASSETS). The fleet conventions live in
the [standards repo](https://github.com/leftcoastgames/standards).

## Licenses

All code is GPL-3.0-or-later.  All creative work made by LCG is CC-BY-SA-4.0.
