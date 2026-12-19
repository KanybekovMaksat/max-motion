import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { keyWords, planEdit } from "./plan.mjs";
import { cropFor, facePx, parseWords } from "./prep.mjs";
import { LOOKS, contentKind, pickLook } from "./looks.mjs";

const W = (w, s, e) => ({ w, s, e });
const words = [
  W("так", 0, 0.2), W("скажу", 0.3, 0.6), W("программирование", 0.7, 1.4), W("это", 1.5, 1.6),
  W("будущее", 1.7, 2.2), W("для", 2.3, 2.4), W("ребёнка", 2.9, 3.4), W("робототехника", 4.2, 5.0), W("навсегда.", 5.6, 6.2),
];

test("keyWords skips stopwords and keeps beats at least 1.1s apart", () => {
  const k = keyWords(words);
  assert.ok(k.every((w) => !["так", "скажу", "это", "для"].includes(w.w)));
  for (let i = 1; i < k.length; i++) assert.ok(k[i].s - k[i - 1].s >= 1.1);
  assert.equal(k[0].w, "программирование");
});

test("planEdit: hook = halo + behind on the first beat, card on the last, effects sorted and inside the clip", () => {
  const e = planEdit({ slug: "t", words, duration: 6.3, images: ["assets/a.jpg", "assets/b.jpg"] });
  const first = e.fx.filter((f) => f.at === e.fx.find((x) => x.type === "halo").at).map((f) => f.type);
  assert.ok(first.includes("behind") && first.includes("punch") && first.includes("outline"));
  assert.ok(e.fx.some((f) => f.type === "card"));
  for (let i = 1; i < e.fx.length; i++) assert.ok(e.fx[i].at >= e.fx[i - 1].at);
  for (const f of e.fx) assert.ok(f.at >= 0 && f.at + f.dur <= 6.3 + 0.01, `${f.type} overruns`);
  assert.equal(e.fx.find((f) => f.type === "behind").text, "программирование");
});

test("planEdit without speech gives an empty but valid edit", () => {
  const e = planEdit({ slug: "t", words: [], duration: 3 });
  assert.deepEqual(e.fx, []);
  assert.equal(e.captions, true);
});

test("parseWords glues split tokens and trailing punctuation, trims leading silence", () => {
  const j = { transcription: [
    { text: " скаж", offsets: { from: 0, to: 800 } },
    { text: "у", offsets: { from: 800, to: 990 } },
    { text: " эффекты", offsets: { from: 1000, to: 1400 } },
    { text: ".", offsets: { from: 1400, to: 1400 } },
  ] };
  const w = parseWords(j);
  assert.deepEqual(w.map((x) => x.w), ["скажу", "эффекты."]);
  assert.equal(w[0].e, 0.99);
});

test("cropFor keeps the face inside a 9:16 window", () => {
  const c = cropFor(2560, 1440, { cx: 0.9, cy: 0.4, w: 0.1, h: 0.1 });
  assert.equal(c.h, 1440);
  assert.ok(Math.abs(c.w / c.h - 9 / 16) < 0.01);
  assert.ok(c.x + c.w <= 2560 && c.x >= 0);
  const f = facePx({ cx: 0.9, cy: 0.4, w: 0.1, h: 0.1 }, { width: 2560, height: 1440 }, c);
  assert.ok(f.x > 0 && f.x < 1080);
});

test("pause cut keeps everything but the inside of real silences", async () => {
  const { keepFromSilences } = await import("./prep.mjs");
  // a 1 s pause shrinks to 0.24 s, a 0.25 s breath stays, the end is kept
  const segs = keepFromSilences([[1.0, 2.0], [3.0, 3.25]], 5);
  assert.deepEqual(segs, [[0, 1.12], [1.88, 5]]);
});

test("planEdit cycles through title cards, sticker outlines and ribbons", () => {
  const LETTERS = "абвгдежзиклмнопрст";
  const many = Array.from({ length: 14 }, (_, i) => W(`слово${LETTERS[i]}`, i * 1.3, i * 1.3 + 0.5));
  const e = planEdit({ slug: "t", words: many, duration: 19, images: ["assets/a.jpg"], look: "brand" });
  const types = new Set(e.fx.map((f) => f.type));
  for (const t of ["title", "outline", "ribbon", "whip", "pop", "orbit"]) assert.ok(types.has(t), `no ${t}`);
  assert.ok(e.fx.some((f) => f.type === "outline" && f.style === "sticker"));
});

test("pickLook maps the goal of the video to a look", () => {
  assert.equal(pickLook("продать курс программирования"), "sell");
  assert.equal(pickLook("подкаст с экспертом про ИИ"), "podcast");
  assert.equal(pickLook("новости для подростков, тренд"), "hype");
  assert.equal(pickLook("объяснить родителям, как проходит урок"), "calm");
  assert.equal(pickLook("личный бренд основателя"), "brand");
  assert.equal(pickLook("премиум квартира"), "luxury");
  assert.equal(pickLook(""), "sell");
});

test("contentKind: numbers become counters, questions chats, enumerations checklists", () => {
  const ws = [W("у", 0, 0.1), W("нас", 0.1, 0.3), W("1500", 0.3, 0.8), W("выпускников.", 0.8, 1.2), W("Почему", 1.3, 1.6), W("так", 1.6, 1.8), W("дорого?", 1.8, 2.2), W("Во-первых", 2.4, 2.9)];
  assert.equal(contentKind(ws, 2), "counter");
  assert.equal(contentKind(ws, 4), "chat");
  assert.equal(contentKind(ws, 7), "checklist");
  assert.equal(contentKind(ws, 3), null);
});

test("every look plans a valid edit with its own caption style and colour", () => {
  const many = Array.from({ length: 12 }, (_, i) => W(`слово${"абвгдежзиклм"[i]}`, i * 1.5, i * 1.5 + 0.5));
  for (const look of Object.keys(LOOKS)) {
    const e = planEdit({ slug: "t", words: many, duration: 18, images: [], look });
    assert.equal(e.captionStyle, LOOKS[look].captionStyle);
    assert.equal(e.accent, LOOKS[look].accent);
    assert.ok(e.fx.length > 5, look);
    // no photos given → nothing that needs photos
    assert.ok(!e.fx.some((f) => ["pop", "film", "broll"].includes(f.type)), look);
    if (!LOOKS[look].shakeEvery) assert.ok(!e.fx.some((f) => f.type === "shake"), `${look} must not shake`);
  }
});

test("plan keeps the reel inside the safe zone of every platform by default", () => {
  const e = planEdit({ slug: "t", words, duration: 6 });
  assert.equal(e.platform, "all");
  assert.equal(planEdit({ slug: "t", words, duration: 6, platform: "tiktok" }).platform, "tiktok");
});

test("safe zones: the union covers each platform and leaves a usable box", () => {
  const Z = JSON.parse(fs.readFileSync(new URL("../src/safe-zones.json", import.meta.url), "utf8"));
  for (const p of ["reels", "tiktok", "shorts"]) {
    for (const k of ["top", "bottom", "left", "right"]) assert.ok(Z.all[k] >= Z[p][k], `all.${k} < ${p}.${k}`);
    assert.ok(Z.all.rail.x <= Z[p].rail.x);
  }
  assert.ok(1080 - Z.all.left - Z.all.right >= 800);
  assert.ok(1920 - Z.all.top - Z.all.bottom >= 1150);
});

test("trim: cut spans drop their words and shift the rest", async () => {
  const { keepOf, remap, trimWords } = await import("./trim.mjs");
  const keep = keepOf([[2, 3], [5, 6]], 8);
  assert.deepEqual(keep, [[0, 2], [3, 5], [6, 8]]);
  assert.equal(remap(4, keep), 3);
  assert.equal(remap(2.5, keep), null);
  const w = trimWords([W("a", 1, 1.5), W("b", 2.2, 2.6), W("c", 6.5, 7)], keep);
  assert.deepEqual(w.map((x) => [x.w, x.s]), [["a", 1], ["c", 4.5]]);
});

test("reframe ranges move out to the nearest pause", async () => {
  const { snapRanges } = await import("./reframe.mjs");
  // whisper said 10.5–20.0; the speech really runs 9.95–20.4 (pauses end at 9.95, start at 20.4)
  const r = snapRanges([[10.5, 20.0]], [[9.5, 9.95], [20.4, 21.0]]);
  assert.deepEqual(r, [[9.85, 20.5]]);
  // no pause nearby: a small safety margin
  assert.deepEqual(snapRanges([[5, 6]], []), [[4.9, 6.1]]);
});

test("face samples become one box per frame, biggest face, nearest sample", async () => {
  const { denseFaces } = await import("./prep.mjs");
  const d = denseFaces([[0, [[0.5, 0.3, 0.1, 0.1], [0.2, 0.3, 0.3, 0.2]]], [5, []], [10, [[0.6, 0.4, 0.2, 0.1]]]], 40);
  assert.deepEqual(d[0], { x: 216, y: 576, w: 324, h: 384 });
  assert.equal(d[6].x, 648); // nearest real sample is frame 10
  assert.equal(d[39], null); // too far from any sample
});

test("stickers: named things map to real icons, short stems don't misfire", async () => {
  const { iconFor, stickerAt } = await import("./stickers.mjs");
  assert.equal(iconFor("команда"), "users-three");
  assert.equal(iconFor("идею"), "lightbulb");
  assert.equal(iconFor("Технология,"), "robot");
  assert.equal(iconFor("ИИ"), "robot");
  assert.equal(iconFor("идет"), null); // not an idea
  assert.equal(iconFor("сомневаюсь"), null); // not soms
  assert.equal(iconFor("и"), null);
  const words = [{ w: "самая", s: 1 }, { w: "крутая", s: 1.3 }, { w: "команда", s: 1.7 }];
  assert.deepEqual(stickerAt(words, 0), { src: "icon:users-three", icon: "users-three", at: 1.7 });
  assert.equal(stickerAt(words, 0, 3, new Set(["users-three"])), null);
});

test("podcast plan: stickers instead of text cards, one title with the logo", async () => {
  const { planEdit } = await import("./plan.mjs");
  const text = "выживают не те которые придумали самую крутую идею или самая крутая команда или технология нет выживают те которые умудряются от провала к провалу идти быстро протестировали пошли дальше искать свет успех равно успеть количество качественных решений лучше быстрее принять решение чем ничего не делать";
  const words = text.split(" ").map((w, i) => ({ w, s: i * 0.45, e: i * 0.45 + 0.4 }));
  const edit = planEdit({ slug: "t", words, duration: words.length * 0.45, look: "podcast", accent: "#00C4FA", logo: "assets/codify-logo.svg" });
  const types = edit.fx.map((f) => f.type);
  assert.ok(types.includes("sticker"));
  for (const bad of ["card", "chat", "checklist", "particles", "halo"]) assert.ok(!types.includes(bad), bad);
  const titles = edit.fx.filter((f) => f.type === "title");
  assert.ok(titles.length <= 1);
  for (const t of titles) assert.equal(t.logo, "assets/codify-logo.svg");
  const icons = JSON.parse(fs.readFileSync(new URL("../src/icon-paths.json", import.meta.url), "utf8"));
  for (const s of edit.fx.filter((f) => f.type === "sticker")) assert.ok(s.src.startsWith("icon:") && icons[s.src.slice(5)], s.src);
  assert.equal(edit.accent, "#00C4FA");
  assert.equal(edit.fx.find((f) => f.type === "behind").font, "cond");
});

test("every icon the speech can name exists in icon-paths.json", async () => {
  const src = fs.readFileSync(new URL("./stickers.mjs", import.meta.url), "utf8");
  const icons = JSON.parse(fs.readFileSync(new URL("../src/icon-paths.json", import.meta.url), "utf8"));
  const named = [...src.matchAll(/^  \["([\w-]+)", "/gm)].map((m) => m[1]);
  assert.ok(named.length > 50);
  assert.deepEqual(named.filter((n) => !icons[n]), []);
});

test("brand outro: logo end card only when the brand asks for it and has a logo", () => {
  const words = [{ w: "Привет", s: 0.2, e: 0.6 }, { w: "это", s: 0.7, e: 0.9 }, { w: "Codify", s: 1.0, e: 1.5 }];
  const base = { slug: "t", words, duration: 2, look: "sell", logo: "assets/codify-logo-white.svg" };
  assert.deepEqual(planEdit({ ...base, outro: { dur: 2.8 } }).outro, { logo: "assets/codify-logo-white.svg", dur: 2.8 });
  assert.equal(planEdit({ ...base, outro: true }).outro.dur, 2.8);
  assert.equal(planEdit({ ...base, outro: false }).outro, undefined);
  assert.equal(planEdit({ ...base, logo: undefined, outro: true }).outro, undefined);
});
