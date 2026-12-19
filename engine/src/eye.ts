// EYE captions: one short line right under the speaker's chin, where the viewer is already looking.
// Pure math, no React, so the tests can run it (tools/eye.test.mjs).
//
// Chunking: phrases break at punctuation and pauses, then each phrase is split (best split by a
// small DP) into chunks of ≤ 4 words / ≤ 22 characters, avoiding a chunk that ends on a
// preposition, conjunction or particle.
// Position: per chunk, the median face box over the chunk's time (frames under a full-screen
// effect or without a face are skipped); the line's top sits EYE.below × face height under the
// bottom of the face box, centred on the face, clamped into the safe zone. A chunk with no face
// keeps the last position (52 % of the frame height, centred, before the first face).
import type { Face, Word } from "./types";

export const EYE = {
  size: 56, // px, shrunk only if the chunk would not fit the safe width
  em: 0.62, // Montserrat 600 glyph width per em (Cyrillic, sentence case), a little generous
  line: 1.2, // line box height × size
  below: 0.26, // gap under the face box (its bottom = the chin), × face height
  maxWords: 4,
  maxChars: 22,
  ease: 5, // frames to glide to a new position
  snap: 160, // px: a bigger move (a camera cut) jumps instead of gliding
  noFace: 0.52, // line centre, × frame height, before any face was seen
  hold: 0.8, // s the last chunk of a phrase stays after its last word when nothing follows soon
};
export const EYE_GAP = 24; // min distance between the caption line and any readable graphic

// words a chunk should not end on (Russian + English function words)
const WEAK = new Set(
  (
    "в во на и а но что не ни с со к ко у по за из изо о об обо от до для при про над под без через же ли бы то это как " +
    "так или либо да чтобы если когда где который которая которые которых чем уже еще ещё вот ну мы я ты он она они вы " +
    "его её ее их мой моя мои наш наша свой свои этот эта эти тот та те все всё всех очень самый самая самые " +
    "the a an and or but of to in on at for with from by as is are that this it not no so if then than our my your"
  ).split(/\s+/),
);

export const capClean = (w: string) => w.replace(/[.,!?…:;«»"“”()]+/g, "");
const bare = (w: string) => capClean(w).toLowerCase().replace(/ё/g, "е");
const charsOf = (ws: Word[]) => ws.reduce((a, w, i) => a + capClean(w.w).length + (i ? 1 : 0), 0);
export const isWeak = (w: string) => WEAK.has(bare(w));

// phrases: break after punctuation or on a long pause (short pauses are soft breaks, see splitPhrase)
const PAUSE = 0.35, LONG_PAUSE = 1;
function phrasesOf(words: Word[]) {
  const out: Word[][] = [];
  let cur: Word[] = [];
  for (const w of words) {
    const prev = cur[cur.length - 1];
    if (prev && (/[.,!?…:;]["»”)]*$/.test(prev.w) || w.s - prev.e > LONG_PAUSE)) {
      out.push(cur);
      cur = [];
    }
    cur.push(w);
  }
  if (cur.length) out.push(cur);
  return out;
}

// best split of one phrase: fewest chunks, no chunk ending on a weak word, breaks on the speaker's
// pauses, no lone short word, even lengths
function splitPhrase(ph: Word[], maxWords: number, maxChars: number): Word[][] {
  const n = ph.length;
  const best: { cost: number; from: number }[] = Array.from({ length: n + 1 }, () => ({ cost: Infinity, from: -1 }));
  best[0].cost = 0;
  for (let j = 1; j <= n; j++) {
    for (let i = j - 1; i >= 0 && j - i <= maxWords; i--) {
      const ws = ph.slice(i, j);
      const ch = charsOf(ws);
      if (ch > maxChars && ws.length > 1) break;
      let c = 10;
      if (j < n && isWeak(ws[ws.length - 1].w)) c += 8;
      if (j < n && ph[j].s - ph[j - 1].e > PAUSE) c -= 5;
      for (let k = i + 1; k < j; k++) if (ph[k].s - ph[k - 1].e > PAUSE) c += 3;
      if (ws.length === 1 && n > 1 && ch <= 3) c += 6;
      c += ((maxChars - Math.min(maxChars, ch)) / maxChars) ** 2 * 3;
      if (best[i].cost + c < best[j].cost) best[j] = { cost: best[i].cost + c, from: i };
    }
  }
  const out: Word[][] = [];
  for (let j = n; j > 0; j = best[j].from) out.unshift(ph.slice(best[j].from, j));
  return out;
}

export function eyeChunks(words: Word[], maxWords = EYE.maxWords, maxChars = EYE.maxChars): Word[][] {
  // hand-set lines: `br` on a word ends its line, and nothing else breaks
  if (words.some((w) => w.br)) {
    const out: Word[][] = [];
    let cur: Word[] = [];
    for (const w of words) {
      cur.push(w);
      if (w.br) out.push(cur), (cur = []);
    }
    if (cur.length) out.push(cur);
    return out;
  }
  return phrasesOf(words).flatMap((ph) => splitPhrase(ph, maxWords, maxChars));
}

export type Zone = { top: number; bottom: number; left: number; right: number };
export type EyeChunk = {
  words: Word[];
  key: boolean[]; // per word: accent colour
  s: number; // seconds, on screen from s to e
  e: number;
  size: number; // font px
  w: number; // estimated line width px
  h: number; // line box height px
  cx: number; // line centre x
  top: number; // line box top y
  face: boolean; // false = position carried over (no face during this chunk)
};

const median = (a: number[]) => {
  const s = [...a].sort((x, y) => x - y);
  return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
};

// font size and width of one line, so it fits the safe width
export function eyeFit(chars: number, zone: Zone, W = 1080) {
  const room = W - zone.left - zone.right - 16;
  const size = Math.min(EYE.size, Math.floor(room / (Math.max(3, chars) * EYE.em)));
  return { size, w: Math.max(3, chars) * EYE.em * size, h: size * EYE.line };
}

// line box for an anchor (face centre x, chin y, face height), clamped into the safe zone
export function eyePlace(anchor: { x: number; chin: number; fh: number } | null, w: number, h: number, zone: Zone, W = 1080, H = 1920) {
  const cx0 = anchor ? anchor.x : W / 2;
  const top0 = anchor ? anchor.chin + anchor.fh * EYE.below : H * EYE.noFace - h / 2;
  const cx = Math.min(W - zone.right - w / 2, Math.max(zone.left + w / 2, cx0));
  const top = Math.min(H - zone.bottom - h, Math.max(zone.top, top0));
  return { cx, top };
}

// the whole caption track: chunks with their fixed positions
export function eyePlan(
  words: Word[],
  opts: { keys?: string[]; fps: number; zone: Zone; faceAt: (frame: number) => Face | null; covered?: (frame: number) => boolean; frames?: number },
): EyeChunk[] {
  const keys = new Set((opts.keys ?? []).map((k) => bare(k)));
  const { fps, zone } = opts;
  const chunks = eyeChunks(words);
  let last: { x: number; chin: number; fh: number } | null = null;
  return chunks.map((ws, i) => {
    const s = ws[0].s;
    const next = chunks[i + 1]?.[0].s;
    const end = ws[ws.length - 1].e + EYE.hold;
    const e = next === undefined ? end : Math.min(next, end);
    const xs: number[] = [], chins: number[] = [], hs: number[] = [];
    const f1 = Math.max(Math.round(s * fps), Math.round(e * fps) - 1);
    for (let f = Math.round(s * fps); f <= f1; f++) {
      if (opts.frames !== undefined && f >= opts.frames) break;
      if (opts.covered?.(f)) continue;
      const fc = opts.faceAt(f);
      if (!fc) continue;
      xs.push(fc.x), chins.push(fc.y + fc.h / 2), hs.push(fc.h);
    }
    const face = xs.length > 0;
    if (face) last = { x: median(xs), chin: median(chins), fh: median(hs) };
    const { size, w, h } = eyeFit(charsOf(ws), zone);
    const { cx, top } = eyePlace(last, w, h, zone);
    return { words: ws, key: ws.map((w) => /\d/.test(w.w) || keys.has(bare(w.w))), s, e, size, w, h, cx, top, face };
  });
}

const smooth = (p: number) => p * p * (3 - 2 * p);

// the chunk on screen at a frame and where its line is (gliding from the previous chunk's spot)
export function eyeAt(plan: EyeChunk[], frame: number, fps: number) {
  const t = frame / fps;
  const i = plan.findIndex((c) => t >= c.s - 0.06 && t < c.e - 0.04);
  if (i < 0) return null;
  const c = plan[i];
  const prev = plan[i - 1];
  let { cx, top } = c;
  if (prev && Math.hypot(prev.cx - c.cx, prev.top - c.top) < EYE.snap) {
    const p = smooth(Math.min(1, Math.max(0, (frame - (c.s * fps - 2)) / EYE.ease)));
    cx = prev.cx + (c.cx - prev.cx) * p;
    top = prev.top + (c.top - prev.top) * p;
  }
  return { i, c, cx, top };
}

// the caption boxes on screen between two times (s): what graphics must keep clear of
export function eyeSpan(plan: EyeChunk[] | undefined, from: number, to: number) {
  if (!plan) return null;
  const boxes = plan
    .filter((c) => c.s - 0.06 < to && c.e > from)
    .map((c) => ({ l: c.cx - c.w / 2, r: c.cx + c.w / 2, t: c.top, b: c.top + c.h }));
  if (!boxes.length) return null;
  return { boxes, top: Math.min(...boxes.map((b) => b.t)), bottom: Math.max(...boxes.map((b) => b.b)) };
}

// scale for a bottom-anchored card so its top stays `EYE_GAP` under the caption line
export function slotScale(cardTop: number, cardBottom: number, captionBottom: number) {
  const room = cardBottom - (captionBottom + EYE_GAP);
  const h = cardBottom - cardTop;
  if (h <= 0 || room >= h) return 1;
  return Math.max(0.3, room / h);
}
