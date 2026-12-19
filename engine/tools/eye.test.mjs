// `eye` captions: short one-line chunks, placed under the chin, clamped into the safe zone, steady per chunk.
// (runs with --experimental-strip-types: src/eye.ts is plain TypeScript)
import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { EYE, EYE_GAP, capClean, eyeAt, eyeChunks, eyeFit, eyePlace, eyePlan, eyeSpan, isWeak, slotScale } from "../src/eye.ts";

const ZONES = JSON.parse(fs.readFileSync(new URL("../src/safe-zones.json", import.meta.url), "utf8"));
const Z = ZONES.all;
// words spoken back to back, 0.3 s each; "|" marks a long pause before the next word
const say = (text) => {
  let t = 0;
  return text.split(" ").map((w) => {
    const pause = w.startsWith("|");
    if (pause) t += 1.5;
    const o = { w: w.replace("|", ""), s: t, e: t + 0.28 };
    t += 0.3;
    return o;
  });
};
const textOf = (c) => c.map((w) => capClean(w.w)).join(" ");

test("chunks are at most 4 words and 22 characters", () => {
  const ws = say("успех равно количество качественных принятых решений за единицу времени и это главное правило нашей команды");
  for (const c of eyeChunks(ws)) {
    assert.ok(c.length <= EYE.maxWords, textOf(c));
    assert.ok(textOf(c).length <= EYE.maxChars || c.length === 1, textOf(c));
  }
});

test("chunks break at punctuation first", () => {
  const cs = eyeChunks(say("Нет, я вот заметила. Выживают те"));
  assert.deepEqual(cs.map(textOf), ["Нет", "я вот заметила", "Выживают те"]);
});

test("a chunk does not end on a preposition or conjunction when it can avoid it", () => {
  const ws = say("которые научились от провала к провалу двигаться и искать какой-то свет в конце туннеля");
  const cs = eyeChunks(ws);
  for (const c of cs.slice(0, -1)) assert.ok(!isWeak(c[c.length - 1].w), `ends on a weak word: «${textOf(c)}»`);
});

test("a long pause always breaks", () => {
  const cs = eyeChunks(say("я поняла |очень такую вещь"));
  assert.equal(textOf(cs[0]), "я поняла");
});

test("the line sits under the chin, centred on the face", () => {
  const { w, h } = eyeFit(14, Z);
  const p = eyePlace({ x: 540, chin: 840, fh: 400 }, w, h, Z);
  assert.equal(p.cx, 540);
  assert.equal(p.top, 840 + 400 * EYE.below);
});

test("the line is clamped into the safe zone on every platform", () => {
  for (const [name, z] of Object.entries(ZONES).filter(([, z]) => typeof z.bottom === "number")) {
    const { w, h, size } = eyeFit(22, z);
    assert.ok(size >= 40, `${name}: size ${size}`);
    for (const anchor of [{ x: 40, chin: 100, fh: 300 }, { x: 1060, chin: 1900, fh: 300 }, { x: 900, chin: 1300, fh: 500 }]) {
      const p = eyePlace(anchor, w, h, z);
      assert.ok(p.cx - w / 2 >= z.left && p.cx + w / 2 <= 1080 - z.right, `${name}: x ${p.cx}`);
      assert.ok(p.top >= z.top && p.top + h <= 1920 - z.bottom, `${name}: y ${p.top}`);
    }
  }
});

test("a long chunk shrinks to fit the safe width", () => {
  const { size, w } = eyeFit(40, Z);
  assert.ok(size < EYE.size);
  assert.ok(w <= 1080 - Z.left - Z.right);
});

test("no face ever: 52 % of the frame height, centred", () => {
  const { w, h } = eyeFit(10, Z);
  const p = eyePlace(null, w, h, Z);
  assert.equal(p.cx, 540);
  assert.equal(p.top + h / 2, 1920 * EYE.noFace);
});

const face = (x, y, h = 300) => ({ x, y, w: h, h });

test("position is the median face over the chunk; faceless or covered chunks keep the last one", () => {
  const ws = say("Нет. Да. Ладно. Хорошо.");
  // chunk 1 has a face that jitters, one outlier frame; chunk 2 has no face; chunk 3 is under a title card
  const faceAt = (f) => (f < 9 ? face(f === 4 ? 900 : 500, 700) : f < 18 ? null : face(300, 700));
  const plan = eyePlan(ws, { fps: 30, zone: Z, faceAt, covered: (f) => f >= 18 && f < 27 });
  assert.equal(plan[0].cx, 500);
  assert.equal(plan[0].top, 700 + 150 + 300 * EYE.below);
  assert.equal(plan[1].face, false);
  assert.deepEqual([plan[1].cx, plan[1].top], [plan[0].cx, plan[0].top]);
  assert.deepEqual([plan[2].cx, plan[2].top], [plan[0].cx, plan[0].top]);
  assert.equal(plan[3].cx, 300);
});

test("key words: captionKeys and numbers only", () => {
  const plan = eyePlan(say("успех равно 5 решений"), { keys: ["Успех"], fps: 30, zone: Z, faceAt: () => face(540, 700) });
  const keys = plan.flatMap((c) => c.words.filter((_, i) => c.key[i]).map((w) => w.w));
  assert.deepEqual(keys, ["успех", "5"]);
});

test("the line glides between nearby spots and jumps on a cut", () => {
  const ws = say("один два. три четыре. пять шесть.");
  const faceAt = (f) => (f < 18 ? face(500, 700) : f < 36 ? face(560, 720) : face(200, 1000));
  const plan = eyePlan(ws, { fps: 30, zone: Z, faceAt });
  const f1 = Math.round(plan[1].s * 30);
  const mid = eyeAt(plan, f1, 30);
  assert.ok(mid.cx > plan[0].cx && mid.cx < plan[1].cx, "glides");
  assert.equal(eyeAt(plan, f1 + EYE.ease + 2, 30).cx, plan[1].cx);
  const f2 = Math.round(plan[2].s * 30);
  assert.equal(eyeAt(plan, f2, 30).cx, plan[2].cx, "jumps on a cut");
});

test("graphics keep clear of the caption line", () => {
  const plan = eyePlan(say("один два три. четыре пять."), { fps: 30, zone: Z, faceAt: () => face(540, 700) });
  const span = eyeSpan(plan, 0, 10);
  assert.equal(span.top, plan[0].top);
  assert.equal(eyeSpan(plan, 50, 60), null);
  assert.equal(eyeSpan(undefined, 0, 10), null);
  // a card in the bottom slot: fits → unscaled; too tall → its top ends EYE_GAP under the line
  const bottom = 1920 - Z.bottom - 40;
  assert.equal(slotScale(bottom - 200, bottom, 1000), 1);
  const k = slotScale(bottom - 500, bottom, 1000);
  assert.ok(Math.abs(bottom - 500 * k - (1000 + EYE_GAP)) < 1e-6);
});
