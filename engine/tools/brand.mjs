// Brand presets: the accent colour, the logo (title cards + end card) and the title-card background,
// written once into <workspace>/public/brand.json so every `mm plan` uses them.
// usage: node tools/brand.mjs <brands dir> [list | <preset> | off | custom --accent #hex --logo <file.svg|png> [--name X] [--no-outro]]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PUB = path.join(ROOT, "public");
const FILE = path.join(PUB, "brand.json");
const read = (f) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : null);

export function presets(dir) {
  return fs.existsSync(dir) ? fs.readdirSync(dir).filter((d) => fs.existsSync(path.join(dir, d, "brand.json"))) : [];
}

// copy the preset's logos into public/assets and write brand.json (the previous one is kept as brand.prev.json)
export function apply(dir, name) {
  const src = path.join(dir, name);
  const b = read(path.join(src, "brand.json"));
  if (!b) throw new Error(`no preset "${name}" — ${presets(dir).join(", ") || "none"}`);
  fs.mkdirSync(path.join(PUB, "assets"), { recursive: true });
  for (const f of fs.readdirSync(src).filter((f) => /\.(svg|png|webp)$/i.test(f))) fs.copyFileSync(path.join(src, f), path.join(PUB, "assets", f));
  save(b);
  return b;
}

function save(b) {
  if (fs.existsSync(FILE)) fs.copyFileSync(FILE, path.join(PUB, "brand.prev.json"));
  fs.writeFileSync(FILE, JSON.stringify(b, null, 2) + "\n");
}

const show = (b) => (b ? `${b.name ?? "custom"} · accent ${b.accent ?? "—"} · logo ${b.logo ?? "—"} · end card ${b.outro ? "on" : "off"}` : "none (looks use their own colours, no logo)");

function main() {
  const [dir, cmd = "list", ...rest] = process.argv.slice(2);
  const flag = (n) => (rest.includes(n) ? rest[rest.indexOf(n) + 1] : undefined);
  if (cmd === "list") {
    console.log(`current: ${show(read(FILE))}`);
    console.log(`presets: ${presets(dir).join(", ") || "none"}   (mm brand <preset> | mm brand custom --accent #hex --logo file.svg | mm brand off)`);
  } else if (cmd === "off") {
    if (fs.existsSync(FILE)) fs.renameSync(FILE, path.join(PUB, "brand.prev.json"));
    console.log("brand off: plans use the look's colours, no logo, no end card (old one kept as brand.prev.json)");
  } else if (cmd === "custom") {
    const accent = flag("--accent");
    const logo = flag("--logo");
    if (!accent && !logo) throw new Error("custom needs --accent #hex and/or --logo <file>");
    const b = { name: flag("--name") ?? "custom", ...(accent ? { accent } : {}) };
    if (logo) {
      if (!fs.existsSync(logo)) throw new Error(`no file ${logo}`);
      fs.mkdirSync(path.join(PUB, "assets"), { recursive: true });
      fs.copyFileSync(logo, path.join(PUB, "assets", path.basename(logo)));
      b.logo = `assets/${path.basename(logo)}`;
      if (!rest.includes("--no-outro")) b.outro = { dur: 2.8 };
    }
    save(b);
    console.log(`brand: ${show(b)}`);
  } else {
    console.log(`brand: ${show(apply(dir, cmd))}`);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    main();
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
}
