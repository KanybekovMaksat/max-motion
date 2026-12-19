// Build the sound library from a sound pack: trim each sound to its useful part, level it,
// find where its peak sits, write public/sfx/<name>.mp3 + public/sfx/index.json.
// usage: node tools/sfx.mjs <pack folder | public Yandex Disk / Google Drive link> [--catalog <file.md>]
//        node tools/sfx.mjs fetch <link> <dir>      download a pack only
// Besides the named sounds below, every file of the pack is exported as "pack/<slug>" (usable in
// {type:"sfx", name:"pack/…"}); --catalog writes the list of them for picking by ear-name.
// The pack itself is not shipped with the skill (licensed sounds) — only this map of file names.
import { execFile, execFileSync } from "node:child_process";
import os from "node:os";
import { promisify } from "node:util";

const run = promisify(execFile);
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

// name → file in the pack (matched by base name, any subfolder), optional start (s) and max length (s)
export const SOUNDS = {
  "whoosh-1": { file: "вуш.wav" },
  "whoosh-2": { file: "saas whoosh.wav" },
  "whoosh-3": { file: "saas whoosh 2.mp3" },
  "whoosh-4": { file: "mixkit-air-woosh-1489.wav" },
  "whoosh-big": { file: "DA - Whoosh Big - 6.mp3" },
  "whoosh-long": { file: "затяжной вуш.wav" },
  "whoosh-click": { file: "вуш с щелчком.wav" },
  "whoosh-camera": { file: "вуш с камерой.wav" },
  "whoosh-sharp": { file: "Резкие вуши.mp3", start: 2.3, max: 0.9 },
  "whoosh-chimes": { file: "small_whoosh_chimes_1.wav" },
  "riser-short": { file: "1. Riser.mp3" },
  "riser": { file: "Разгон.wav" },
  "riser-metal": { file: "SFX - Riser Metallic (Transition).m4a", max: 2.2 },
  "impact-1": { file: "Импакт.wav", max: 2 },
  "impact-2": { file: "impact eric.wav", max: 1.6 },
  "impact-bell": { file: "Импакт (колокольчик).wav", max: 2 },
  "hit-1": { file: "Wall Hit 1.wav" },
  "hit-2": { file: "Wall Hit 2.wav" },
  "hit-3": { file: "Wall Hit 3.wav" },
  "hit-4": { file: "Wall Hit 4.wav" },
  "click-1": { file: "App Click 1.wav" },
  "click-2": { file: "App Click 2.wav" },
  "click-3": { file: "App Click 8.wav" },
  "click-crispy": { file: "CRISPY CLICK.mp3" },
  "beep-1": { file: "MA_BANT_Modern_Clicks_And_Beeps_2.wav" },
  "beep-2": { file: "MA_BANT_Modern_Clicks_And_Beeps_6.wav" },
  "beep-3": { file: "MA_BANT_Modern_Clicks_And_Beeps_8.wav" },
  "ui-1": { file: "MA_Equilibrio_ModernInterface_01.wav" },
  "ui-2": { file: "MA_Equilibrio_ModernInterface_02.wav" },
  "ui-3": { file: "MA_Equilibrio_ModernInterface_03.wav" },
  "ui-4": { file: "MA_Equilibrio_ModernInterface_04.wav" },
  "build-1": { file: "MA_JoelLoopez_ActionBuild_01.wav", max: 1.2 },
  "build-2": { file: "MA_JoelLoopez_ActionBuild_02.wav", max: 1.4 },
  "pop-1": { file: "ui-pop-up-2-197887.mp3" },
  "pop-2": { file: "cartoon-bubbles-popping-gfx-sounds-3-3-00-00.mp3" },
  "pop-3": { file: "ES_Pops, Wobble, Bloop, Pops - Epidemic Sound.mp3" },
  "pop-4": { file: "bamboo.mp3" },
  "notify": { file: "notification3.mp3", max: 0.8 },
  "type": { file: "эпл печатание.mp3", max: 3 },
  "counter": { file: "счетчик.mp3" },
  "toggle": { file: "переключатель.mp3", max: 0.6 },
  "zoom": { file: "механический зум.mp3" },
  "transform-1": { file: "трансформация.mp3" },
  "transform-2": { file: "трансформация 1.mp3" },
  "rubber": { file: "резин.mp3" },
  "blur-out": { file: "блюр выход.mp3" },
  "hud": { file: "HUD Screen - 02.wav" },
  "tech": { file: "mixkit-alien-technology-button-3118.wav" },
  "success": { file: "MA_PashaStriker_BellsOfSuccess_1.wav", max: 1.6 },
  // the pro set from the Google Drive pack ("SFX Rensei uses the most"): granular motion-design sounds
  "granular-1": { file: "Granular, Transform, Move, Splash (2).wav" },
  "granular-2": { file: "Granular, Transform, Move, Splash (30).wav" },
  "granular-3": { file: "Granular, Transform, Move, Splash, Warps — wyx.motion.mp3" },
  "granular-short": { file: "Granular, Transform, Move, Splash (9).wav" },
  "select-1": { file: "Granular, Button, Select (2).wav" },
  "select-2": { file: "Granular, Button, Select (13).wav" },
  "select-3": { file: "Granular, Button, Select (25).wav" },
  "glitch-1": { file: "Glitch, Flicker, Text (2).wav" },
  "glitch-2": { file: "Glitch, Flicker, Text (8).wav" },
  "count-1": { file: "Number Count-Down&up (3).wav", max: 1.6 },
  "count-2": { file: "Sliding Count Audio Extracted.wav" },
  "count-spin": { file: "Countdown, Spin, Numbers (7).wav" },
  "riser-glass": { file: "Glass Riser.wav", max: 3.4 },
  "riser-granular": { file: "Riser granular — wyx.motion.mp3", max: 2.5 },
  "impact-sub": { file: "Impact, Sub, Drop.wav", max: 2.5 },
  "impact-wobble": { file: "Impact, Wobbler, Sub, Drop.wav", max: 2.5 },
  "power-up": { file: "Power Up (1 sec).wav", max: 1.4 },
  "speed": { file: "Speed Transform.wav", max: 2.5 },
  "wipe": { file: "Gradient Wipe SFX — wyx.motion.mp3", max: 2.1 },
  "enter": { file: "Enter.wav" },
  "type-delete": { file: "4 type & delete.wav" },
  "beatbox-click": { file: "Beatbox click — wyx.motion.mp3" },
};

// a stand-in from the public Google Drive pack for every named sound of the private Premium pack,
// so the effects keep their sounds for people who only have the Drive pack
export const ALT = {
  "whoosh-1": "fast_woosh_1.mp3",
  "whoosh-2": "ES_Whoosh_Transition_1_-_SFX_Producer.mp3",
  "whoosh-3": "clean-fast-swooshaiff-14784.mp3",
  "whoosh-4": "fast_woosh_2.mp3",
  "whoosh-big": "Cinematic Whoosh.mp3",
  "whoosh-long": "Deep_Woosh.wav",
  "whoosh-click": "ES_Whip_Whoosh_Swoosh_1_-_SFX_Producer.mp3",
  "whoosh-camera": "Camera_Whoosh_01.mp3",
  "whoosh-sharp": "ES_Whip_Whoosh_5_-_SFX_Producer.mp3",
  "whoosh-chimes": "MagicSpellWhoosh_SEU03.28.mp3",
  "riser-short": "Sharp Riser.wav",
  "riser": "Riser 1.wav",
  "riser-metal": "Glass Riser.wav",
  "impact-1": "Impact, Sub, Drop.wav",
  "impact-2": "Impact, Wobbler, Sub, Drop.wav",
  "impact-bell": "MMFX_CHIME HIT BELL_WT01.27.mp3",
  "hit-1": "punch_01.mp3",
  "hit-2": "punch_02.mp3",
  "hit-3": "punch_03.mp3",
  "hit-4": "punch_04.mp3",
  "click-1": "Mouse_Click_01.wav",
  "click-2": "Mouse_Click_02.wav",
  "click-3": "Mouse_Click_03.wav",
  "click-crispy": "Mechanical_Keyboard_Click_03.wav",
  "beep-1": "CommunicatorBeep_S011SF.192.mp3",
  "beep-2": "CommunicationPing_S011SF.186.mp3",
  "beep-3": "MMFX_SYNTH BLIP WARM_SB01.508.mp3",
  "ui-1": "Granular, Button, Select (17).wav",
  "ui-2": "Granular, Button, Select (22).wav",
  "ui-3": "Granular, Button, Select (33).wav",
  "ui-4": "Granular, Button, Select (34).wav",
  "build-1": "Granular Combo (35).wav",
  "build-2": "Granular combo — wyx.motion.mp3",
  "pop-1": "MouthPop_AP1.1188.mp3",
  "pop-2": "BubbleBlip_SEU02.7.mp3",
  "pop-3": "MouthPop_AP1.1189.mp3",
  "pop-4": "BubblesBlips_SEU02.8.mp3",
  "notify": "ChimeNotification_SEU01.13.mp3",
  "type": "PcKeyboard_S08TE.962.mp3",
  "counter": "Sliding Count Audio Extracted.wav",
  "toggle": "BreakerSwitchOn_BWU.44.mp3",
  "zoom": "CameraWind_BWU.456.mp3",
  "transform-1": "Granular, Transform, Move, Splash (52).wav",
  "transform-2": "Granular, Transform, Move, Splash  (38).wav",
  "rubber": "Granular, Transform, Move, Splash — wyx.motion.mp3",
  "blur-out": "ES_Whoosh_Reverse_3_-_SFX_Producer.mp3",
  "hud": "CommunicationGlitch_S011SF.178.mp3",
  "tech": "SciFiButtonSwitch_S08SF.203.mp3",
  "success": "Quick Win Video Game Notification.wav"
};

const TR = { а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "e", ж: "zh", з: "z", и: "i", й: "y", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "h", ц: "ts", ч: "ch", ш: "sh", щ: "sch", ъ: "", ы: "y", ь: "", э: "e", ю: "yu", я: "ya" };
// "Импакт (колокольчик).wav" → "impakt-kolokolchik"
export const slugOf = (name) =>
  [...path.parse(name).name.normalize("NFC").toLowerCase()].map((c) => TR[c] ?? c).join("").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));

const AUDIO = /\.(wav|mp3|m4a|aif+|ogg|flac)$/i;

// run `fn` over `items`, `n` at a time
async function pool(items, n, fn) {
  let i = 0;
  await Promise.all(Array.from({ length: n }, async () => {
    while (i < items.length) {
      const k = i++;
      await fn(items[k], k);
    }
  }));
}

const save = async (url, dst, tries = 4) => {
  for (let t = 0; t < tries; t++) {
    try {
      const r = await fetch(url);
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const buf = Buffer.from(await r.arrayBuffer());
      if (buf.subarray(0, 15).toString().includes("<!DOCTYPE")) throw new Error("got a web page, not a file");
      fs.mkdirSync(path.dirname(dst), { recursive: true });
      fs.writeFileSync(dst + ".part", buf);
      fs.renameSync(dst + ".part", dst);
      return true;
    } catch (e) {
      if (t === tries - 1) console.warn(`  skip ${path.basename(dst)}: ${e.message}`);
      else await new Promise((r) => setTimeout(r, 1500 * (t + 1)));
    }
  }
  return false;
};

// a public Yandex Disk folder → dir (audio files only, keeps subfolders)
async function fromYandex(link, dir) {
  const api = "https://cloud-api.yandex.net/v1/disk/public/resources";
  const list = async (p) => (await fetch(`${api}?${new URLSearchParams({ public_key: link, path: p, limit: "1000" })}`)).json();
  const files = [];
  const walkDisk = async (p) => {
    for (const it of (await list(p))._embedded?.items ?? []) {
      if (it.type === "dir") await walkDisk(it.path);
      else if (AUDIO.test(it.name)) files.push({ url: it.file, dst: path.join(dir, it.path.replace(/^\//, "")) });
    }
  };
  await walkDisk("/");
  return files;
}

// a public ("anyone with the link") Google Drive folder → dir, subfolders included, no login, no Python
const ENT = { "&amp;": "&", "&#39;": "'", "&quot;": '"', "&lt;": "<", "&gt;": ">" };
const unent = (s) => s.replace(/&(amp|#39|quot|lt|gt);/g, (m) => ENT[m]);
async function fromDrive(link, dir) {
  const root = link.match(/folders\/([\w-]+)/)?.[1] ?? link.match(/[?&]id=([\w-]+)/)?.[1];
  if (!root) throw new Error(`not a Google Drive folder link: ${link}`);
  const files = [];
  const walkFolder = async (id, rel) => {
    const html = await (await fetch(`https://drive.google.com/embeddedfolderview?id=${id}`)).text();
    for (const m of html.matchAll(/<a href="([^"]+)"[^>]*>[\s\S]*?flip-entry-title">([^<]*)/g)) {
      const name = unent(m[2]).replace(/[\/:]/g, "_");
      const sub = m[1].match(/folders\/([\w-]+)/)?.[1];
      const file = m[1].match(/file\/d\/([\w-]+)/)?.[1];
      if (sub) await walkFolder(sub, path.join(rel, name));
      else if (file && AUDIO.test(name)) files.push({ url: `https://drive.usercontent.google.com/download?id=${file}&export=download&confirm=t`, dst: path.join(dir, rel, name) });
    }
  };
  await walkFolder(root, "");
  return files;
}

// download a public pack link (Yandex Disk or Google Drive) into dir; files already there are kept
export async function fetchPack(link, dir) {
  const files = /drive\.google\.com/.test(link) ? await fromDrive(link, dir) : await fromYandex(link, dir);
  const todo = files.filter((f) => !fs.existsSync(f.dst));
  console.log(`${files.length} sounds in the link, ${todo.length} to download → ${dir}`);
  let done = 0;
  await pool(todo, 12, async (f) => {
    await save(f.url, f.dst);
    if (++done % 100 === 0) console.log(`  ${done}/${todo.length}`);
  });
  return dir;
}

// loudness in 10 ms windows (dB), mono 8 kHz
async function envelope(file) {
  const { stdout: buf } = await run("ffmpeg", ["-v", "error", "-i", file, "-ac", "1", "-ar", "8000", "-f", "f32le", "-"], { maxBuffer: 1 << 28, encoding: "buffer" });
  const a = new Float32Array(buf.buffer, buf.byteOffset, buf.length / 4);
  const db = [];
  for (let i = 0; i + 80 <= a.length; i += 80) {
    let s = 0;
    for (let j = 0; j < 80; j++) s += a[i + j] ** 2;
    db.push(10 * Math.log10(s / 80 + 1e-12));
  }
  return db;
}

export function cutPoints(db, start = 0, max = 2.5) {
  const from = Math.round(start * 100);
  const part = db.slice(from);
  const top = Math.max(...part);
  const on = part.findIndex((v) => v > top - 30);
  const pk = part.indexOf(top);
  let off = part.length - [...part].reverse().findIndex((v) => v > top - 34);
  off = Math.min(off + 12, on + Math.round(max * 100));
  const s = Math.max(0, on - 2);
  return { start: (from + s) / 100, dur: Math.max(0.05, (off - s) / 100), peak: Math.max(0, (pk - s) / 100), top };
}

async function main() {
  const argv = process.argv.slice(2);
  // `fetch <link> <dir>`: only download a pack (used by `mm doctor` for sounds/sources.json)
  if (argv[0] === "fetch") {
    await fetchPack(argv[1], path.resolve(argv[2]));
    return;
  }
  const src = argv[0];
  const catalog = argv.includes("--catalog") ? path.resolve(argv[argv.indexOf("--catalog") + 1]) : null;
  if (!src) {
    console.error("usage: npm run sfx -- <pack folder | public Yandex Disk / Google Drive link>");
    process.exit(1);
  }
  const pack = /^https?:/.test(src) ? await fetchPack(src, path.join(ROOT, "sfx-pack")) : path.resolve(src);
  const files = walk(pack).filter((f) => /\.(wav|mp3|m4a|aif+|ogg|flac)$/i.test(f));
  const out = path.join(ROOT, "public", "sfx");
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true });
  const index = {};
  for (const [name, s] of Object.entries(SOUNDS)) {
    // macOS / Yandex names may come decomposed ("й" = "и" + breve), compare in NFC
    const find = (n) => n && files.find((f) => path.basename(f).normalize("NFC") === n.normalize("NFC"));
    const file = find(s.file) ?? find(ALT[name]);
    if (!file) {
      console.warn(`  skip ${name}: "${s.file}" not in the pack`);
      continue;
    }
    const c = cutPoints(await envelope(file), s.start ?? 0, s.max ?? 2.5);
    // loudest 10 ms at -9 dB RMS (same punch for a click and a whoosh), limiter catches the peaks,
    // short fades so nothing clicks
    const gain = -9 - c.top;
    const fadeOut = Math.min(0.25, c.dur * 0.4);
    execFileSync("ffmpeg", [
      "-v", "error", "-y", "-ss", String(c.start), "-t", String(c.dur), "-i", file,
      "-af", `volume=${gain.toFixed(1)}dB,alimiter=limit=0.89:level=false,afade=t=in:d=0.005,afade=t=out:st=${(c.dur - fadeOut).toFixed(3)}:d=${fadeOut.toFixed(3)}`,
      "-ac", "2", "-ar", "44100", "-b:a", "192k", path.join(out, `${name}.mp3`),
    ]);
    index[name] = { dur: +c.dur.toFixed(2), peak: +c.peak.toFixed(2) };
  }
  // the whole pack, each file trimmed to its sound (up to 12 s), same levelling
  fs.mkdirSync(path.join(out, "pack"));
  const rows = [];
  const taken = new Set();
  const jobs = [];
  for (const file of files.sort()) {
    const slug = slugOf(path.basename(file)) || "sound";
    if (taken.has(slug)) continue; // packs repeat some files across folders
    taken.add(slug);
    jobs.push({ file, slug });
  }
  let done = 0;
  await pool(jobs, Math.max(2, os.cpus().length), async ({ file, slug }) => {
    let c;
    try {
      c = cutPoints(await envelope(file), 0, 12);
      const fadeOut = Math.min(0.25, c.dur * 0.4);
      await run("ffmpeg", [
        "-v", "error", "-y", "-ss", String(c.start), "-t", String(c.dur), "-i", file,
        "-af", `volume=${(-9 - c.top).toFixed(1)}dB,alimiter=limit=0.89:level=false,afade=t=in:d=0.005,afade=t=out:st=${(c.dur - fadeOut).toFixed(3)}:d=${fadeOut.toFixed(3)}`,
        "-ac", "2", "-ar", "44100", "-b:a", "192k", path.join(out, "pack", `${slug}.mp3`),
      ]);
    } catch {
      console.warn(`  skip ${path.basename(file)}: can't decode`);
      return;
    }
    index[`pack/${slug}`] = { dur: +c.dur.toFixed(2), peak: +c.peak.toFixed(2) };
    rows.push({ slug, folder: path.relative(pack, path.dirname(file)) || ".", file: path.basename(file), dur: c.dur, peak: c.peak });
    if (++done % 500 === 0) console.log(`  ${done}/${jobs.length}`);
  });
  rows.sort((x, y) => (x.folder + "/" + x.file).localeCompare(y.folder + "/" + y.file));
  fs.writeFileSync(path.join(out, "index.json"), JSON.stringify(index, null, 1));
  if (catalog) {
    const named = Object.entries(SOUNDS).filter(([n]) => index[n]).map(([n, s]) => `| \`${n}\` | ${s.file} | ${index[n].dur} | ${index[n].peak} |`);
    // folders → how many sounds + a few names, so the short catalog stays readable with thousands of files
    const groups = new Map();
    for (const r of rows) {
      const g = r.folder.split(path.sep).slice(0, 3).join("/");
      if (!groups.has(g)) groups.set(g, []);
      groups.get(g).push(r);
    }
    const full = catalog.replace(/\.md$/, "") + "-full.md";
    fs.writeFileSync(
      catalog,
      [
        "# Sound library (local, not in git)",
        "",
        "Built by `mm sfx` from `sounds/pack/` (packs listed in `sounds/sources.json`, downloaded by `mm doctor`).",
        "Use any name in `{ \"type\": \"sfx\", \"name\": \"…\", \"at\": 1.2, \"volume\": 0.5 }`.",
        "`peak` = seconds from the start to the loudest moment: for a whoosh or riser put `at` = moment − peak.",
        "",
        "## Named (the effects use these automatically; `granular-*` … `beatbox-click` = the pro set from the Drive pack)",
        "| name | pack file | dur s | peak s |", "|---|---|---|---|", ...named,
        "",
        `## Whole pack by folder (${rows.length} sounds — every file with its length: \`${path.basename(full)}\`, grep it)`,
        "| folder | sounds | e.g. |", "|---|---|---|",
        ...[...groups].map(([g, rs]) => `| ${g} | ${rs.length} | ${rs.slice(0, 4).map((r) => `\`pack/${r.slug}\``).join(", ")} |`),
        "",
      ].join("\n"),
    );
    fs.writeFileSync(
      full,
      ["# Whole pack (generated by `mm sfx`)", "", "| name | folder | file | dur s | peak s |", "|---|---|---|---|---|",
        ...rows.map((r) => `| \`pack/${r.slug}\` | ${r.folder} | ${r.file} | ${r.dur.toFixed(2)} | ${r.peak.toFixed(2)} |`), ""].join("\n"),
    );
  }
  console.log(`${Object.keys(index).length} sounds → ${out}${catalog ? `, catalog → ${catalog}` : ""}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
