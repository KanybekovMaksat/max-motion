# max-motion

Claude Code skill: a raw talking-head video in, a pro motion reel out — word behind the head, outlines, title-card interstitials, photos and UI cards popping on the words, counters, checklists, chat bubbles, dot globe, 3D shakes, whips, animated captions and sound effects. Captions, colours and motion are picked for the goal of the video (sell, brand, podcast, news, teaching, premium). Optional wrapper reels in the "hater comment → CLAUDE edited this?" format.

Скилл для Claude Code: сырое видео с говорящим человеком → готовый монтаж в стиле @eightsenses.media. Стиль субтитров, цвета и моушн подбираются под цель ролика.

## Install

```bash
git clone https://github.com/KanybekovMaksat/max-motion ~/.claude/skills/max-motion
```

Then onboard once — installs everything, downloads the sounds, asks for your brand (Codify / own logo / none) and renders a demo from your clip:

```bash
~/.claude/skills/max-motion/scripts/mm onboard
```

Or just write `/max-motion` in Claude Code: on the first run Claude does the same onboarding with you. After that: `/max-motion` + your video (path) + what the video is for.

**Инструкция с картинками: [docs/guide.html](docs/guide.html)** (открой в браузере).

The first run installs the rest by itself (5–10 min): `ffmpeg` and `whisper-cpp` via Homebrew, node packages, the Apple Vision cutout tool, the whisper model (~480 MB), the sound packs from `sounds/sources.json` (~320 MB, ~4200 sounds). Workspace: `~/max-motion` (set `MAX_MOTION_HOME` to change).

Requirements: **macOS** (the person cutout uses Apple Vision), Homebrew, Node 18+, Xcode command line tools (`xcode-select --install`).

## By hand

```bash
mm=~/.claude/skills/max-motion/scripts/mm
$mm onboard                                  # first run: install, sounds, brand, demo
$mm doctor                                   # install / check
$mm brand codify                             # Codify logo on title cards + logo end card, lime accent
$mm prep ~/Movies/raw.mov demo --lang ru --cut
$mm plan demo --goal "продать пробный урок"   # or --look sell|brand|podcast|hype|calm|luxury
$mm still demo 1.5                           # check a frame
$mm render demo --wrap all                   # ~/max-motion/out/demo*.mp4
$mm studio                                   # live preview
```

## Looks

| look | for | captions | colour |
|---|---|---|---|
| `sell` | offers, courses, listings | pill | blue |
| `brand` | personal brand, creators | pill | lime |
| `podcast` | interviews, experts | serif | indigo |
| `hype` | news, trends, teens | one big word | red |
| `calm` | teaching, parents | clean line | green |
| `luxury` | premium | serif | gold |

How the choice is made: [references/direction.md](references/direction.md). All effects: [references/effects.md](references/effects.md).

## What's inside

```
SKILL.md              instructions for Claude
docs/guide.html       illustrated guide (RU) for people
assets/brands/        brand presets (Codify: logo + colours)
sounds/sources.json   sound packs downloaded on first run
references/           direction (looks, captions, colours, motion), effects, style notes
scripts/mm            installer + runner
engine/               Remotion project: src/ (effects, captions, wrappers), tools/ (prep, plan, render, looks, cutout), public/sfx, examples/
```
