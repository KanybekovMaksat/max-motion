---
name: max-motion
description: Edit a raw talking-head video into a pro motion reel in the @eightsenses.media style — word behind the head, photos and UI cards popping on the words, outlines (neon/sticker/rim), title-card interstitials, glass ribbon, dot globe, counters, checklists, chat bubbles, 3D shakes, whips, animated captions, sound effects — with captions, colours and motion chosen for the video's goal; optionally wrapped in viral "hater comment → CLAUDE edited this?" frames. Use when the user runs /max-motion, sends a raw video and asks to edit / montage it ("смонтируй", "edit this in my style", "сделай как eightsenses"). macOS only.
---

# max-motion

Everything runs through `scripts/mm` in this skill's folder (call it with the absolute path, e.g. `<skill dir>/scripts/mm`).
On first use it installs what's missing — Homebrew `ffmpeg` + `whisper-cpp`, node packages, the Apple Vision cutout tool, the whisper model (~480 MB) — into the workspace `~/max-motion` (override with `MAX_MOTION_HOME`). Run `mm doctor` first and tell the user the first run takes a few minutes (it also downloads the sound packs listed in `sounds/sources.json`, ~250 MB).

## First run: onboarding

`mm onboard --status` exits 1 when this person hasn't been onboarded. Then, before the first edit:
1. Say in two lines what the skill does (raw talking-head video → reel with motion, captions, sounds, brand end card) and that setup takes 5–10 min once.
2. Ask one question (AskUserQuestion): the brand — **Codify** (blue #180E85 + lime #B9E132, Codify logo on title cards and a 2.8 s logo end card), **own logo + colour** (ask for the file and a hex), or **no brand**.
3. Run `mm onboard --brand codify|off` or `mm onboard --brand custom --accent #hex --logo <file>`, `--no-open` always (Claude runs it without a terminal).
4. Show the cheat sheet the command prints and point to `docs/guide.html` (the illustrated guide, also for handing the skill to someone).
A person in a terminal can run `mm onboard` themselves — it asks the same things interactively.

## Brand

`mm brand codify | off | custom --accent #hex --logo <file>` writes `~/max-motion/public/brand.json`; every `mm plan` then takes the accent, the logo (small on title cards) and, when `"outro"` is set, adds `edit.outro` = the logo end card (`{ logo, dur 2.8, bg?, glow?, width?, accent? }`; Codify: white logo on blue, glint + line white (`accent: "#FFFFFF"`), no lime at the end, engine `src/outro.tsx`). Presets live in `assets/brands/<name>/` (brand.json + logos; Codify's logo is codifylab.com/codify-logo.svg, white version for dark cards). `mm plan … --no-outro` skips the end card for one reel. Codify rules: no lime on white, parent-facing text says «IT-школа Codify».

Read before directing an edit:
- [references/direction.md](references/direction.md) — how to pick the look, captions, colours and motion for the goal and content. **Always.**
- [references/effects.md](references/effects.md) — every effect and its fields.
- [references/captions.md](references/captions.md) — the six caption styles with samples, which one for which goal, how to add a new one from a reference reel.
- [references/style.md](references/style.md) — what makes the reference style work.

## Workflow

1. **Brief.** From the user's message get: the video file, the goal (sell / brand / explain / news / podcast / premium), the audience, a brand colour if any, whether they want the wrapper reels. Ask only if the goal is truly unclear — otherwise infer it from the speech after step 2.
2. **Prep** — `mm prep <video> <slug> --lang ru|en|auto --cut`
   Long podcast / interview (YouTube link, 16:9, several cameras): don't download it whole. Get the subtitles only (`yt-dlp --write-auto-subs --sub-langs ru --skip-download`), pick the insights by meaning (a self-contained thought, 40–75 s, a strong first line), download just those minutes (`--download-sections "*22:58-25:58"`), transcribe them for exact word times, then
   `mm reframe <section.mp4> <clip.mp4> --ranges a-b,c-d --side right` stitches the ranges (cut on word edges) and crops every camera shot on one person (close-ups centre the face, wide shots crop to the speaker's side, faceless shots keep the neighbour's framing). Prep the result (prep cuts pauses only where the audio is silent and transcribes with `-mc 0`, so no word is lost or missing from the captions). Read `words.json`: a range edge that lands a word early leaves a stray fragment ("потому что стартап это не | Первое") — `mm trim <slug> a-b,c-d --lang ru` cuts it out of the prepped clip (video, cutout, words) without matting again and re-transcribes (whisper times drift near cuts; snap the cut points to `silencedetect` pauses, not to word times); trim before writing the edit.
   9:16 face-centred crop, pauses cut, word timings, person cutout, head track → `~/max-motion/public/<slug>/`.
   Open `words.json`: fix misheard names/brands by hand (keep the timings).
3. **Direct** — follow `references/direction.md`: read energy and content, pick the look, then
   `mm plan <slug> --goal "<goal in words>"` (or `--look <name>`, `--accent #hex`, `--logo assets/<logo>.svg`). A brand used again and again goes once into `~/max-motion/public/brand.json` — `{ "accent": "#00C4FA", "logo": "assets/codify-logo.svg" }` — and every plan takes it (logo only on title cards). The plan is a draft from the look + content rules; rewrite `edit.json` by meaning: right word behind the head, numbers → counters, lists → checklists, one front card at a time, nothing over the face. Never `--force` over an edit you already tuned.
   Photos for `pop` / `film` / `card` / `broll`: put the user's real images or clips in `~/max-motion/public/assets/` and reference them as `assets/<file>`. No photos → the plan skips those effects.
   Things and ideas named in the speech get **real visuals, not text cards**: `sticker` with an icon — never emoji: `"src": "icon:<name>"` draws a monochrome Phosphor icon (MIT, 70 in `engine/src/icon-paths.json`) as glowing dots, like the references' dot-matrix objects; `tools/stickers.mjs` maps spoken words to them and the plan places them on its own (new icon: add its fill path from github.com/phosphor-icons/core `assets/fill/` to the JSON and a stem row) and `broll` with a real photo (Wikimedia Commons) — sources and the expert format in `references/direction.md` §5b. Never the user's own files from elsewhere on the computer unless they point to them.
4. **Check** — `mm still <slug> <sec>` at the hook, 3–4 beats and the end; read the PNGs (`~/max-motion/out/`), fix overlaps, clipped words, faces covered. Then the same seconds with `--safe` (app UI drawn on top): nothing readable may sit under the description, the buttons or the top bar. `mm render <slug> --safe` gives a whole preview video with the overlay.
5. **Render** — `mm render <slug>` → `~/max-motion/out/<slug>.mp4`. Wrapper reels: `--wrap all` (or `showcase,chat,prompt`), texts in `public/<slug>/wrap.json` (shared fields on top, per-wrapper under `"wrappers"`, see `engine/examples/teen-max/wrap.json`).
6. **Hand over** — copy the mp4s next to the user's source video, show a stills strip and one table: beat time → what the speaker says → effect. Name the look and why it fits the goal.

## Wrapper reels (for posting "AI edited this")

| `--wrap` | frame |
|---|---|
| `showcase` | hater comment → "Wait… CLAUDE edited this?" → BEFORE / AFTER + terminal "Render reel.mp4? › Yes" |
| `chat` | Claude window: raw clip + skill chip → "Here is your reel ✓" + steps ticking → Download → Saved |
| `prompt` | "I DIDN'T EDIT THIS": Claude Code typing the prompt + steps, result phone, "Step 3 of 6" |

## Notes

- **Sound.** Packs live in `sounds/pack/<dir>/` inside the skill (never committed); `mm doctor` downloads each pack listed in `sounds/sources.json` (public Yandex Disk or Google Drive folder links; private packs in the git-ignored `sounds/sources.local.json`) and builds the library → `public/sfx/*.mp3` + `index.json` (~4100 sounds; every named sound has a stand-in from the Drive pack, `ALT` in `engine/tools/sfx.mjs`). Another pack: `mm sfx <folder | Yandex / Drive link>`, or add it to `sources.json`. **Before adding sounds by hand read `sounds/CATALOG.md`** — 71 named sounds with length and peak, and the whole pack grouped by folder (every file: `sounds/CATALOG-full.md`, grep it). The named set includes the pro motion-design sounds from the Drive pack: `granular-1..3`, `granular-short`, `wipe`, `speed` (transitions), `select-1..3`, `enter`, `beatbox-click` (UI), `count-1`, `count-2`, `count-spin` (numbers), `riser-glass`, `riser-granular`, `impact-sub`, `impact-wobble`, `power-up`, `glitch-1`, `glitch-2`, `type-delete`. Effects keep their approved defaults (`engine/src/sound.tsx`); use the pro set in hand-placed `{type:"sfx", name, at}` cues. **Sound is an accent, not decoration — read "Sound design" in `references/direction.md` before placing any.** By default only title cards, counters, charts, arriving chat messages, b-roll cuts, cards with `accent: true` and whips with `section: true` make a sound; everything else is silent unless it has `sound: true`. A scheduler (`engine/src/sound.tsx`) keeps it to ≤ 3 cues per 10 s, ≥ 1.5 s apart. For a hand-made cue sheet set `"sfx": false` and add `{type:"sfx", name, at, volume, peak}` cues. Not sure → write 2–3 sheets as `edit.A.json`, `edit.B.json`… and `mm render <slug> --variant A` each, let the user choose.
- **Music.** `mm music <slug> <track> [--start <sec>] [--volume 0.4] [--duck 0.2]` → `public/<slug>/music.mp3`, levelled to the voice; plays at `volume` in pauses and ducks to `duck` under speech. Pick `--start` so the drop or chorus lands on the reel's main moment.
- **Levels.** Sounds and music follow the voice loudness (`meta.lufs`), the render masters the reel to −14 LUFS. Aim for the voice ≥ 9 dB over music + sounds; if it's busy, lower `sfxVolume` before touching the music.
- Examples of tuned edits: `engine/examples/*/edit.json` (their `assets/…` photos are the author's and are not shipped — swap in your own).
- `public/<slug>` files must be real files, not symlinks (Remotion drops symlinks) — copy with `cp -c`.
- No speech → the plan is empty; direct it from the picture.
- Live preview while tuning: `mm studio`.
- Safe zones (Reels / TikTok / Shorts, 1080×1920) live in `engine/src/safe-zones.json`; transparent overlay PNGs in `assets/safe-zones/` (re-export with `mm safezones`).
- Instagram references: single reel links download with `yt-dlp`; profile pages need a login.
