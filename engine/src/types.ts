// edit.json — one file per clip, written by `npm run plan`, hand-tuned after.
// Every effect starts at `at` seconds (usually a word's start) and lasts `dur` seconds.

export type Face = { x: number; y: number; w: number; h: number };

export type Meta = {
  slug: string;
  duration: number;
  fps: number;
  width: number;
  height: number;
  face: Face;
  // voice loudness (LUFS), measured by prep/render; sounds and music are scaled to it
  lufs?: number;
};

// br: (eye captions) this word ends its caption line; when any word has it, lines break only there
export type Word = { w: string; s: number; e: number; br?: boolean };

// per-frame head position from the person matte: top of the head (y) and its centre (x), output pixels
export type Head = { top: number; x: number };

// sound: true = this effect gets its sound even if its kind is silent by default, false = never
type Base = { at: number; dur: number; sound?: boolean };

export type Fx =
  // giant word between the background and the person ("sold", "house")
  | (Base & { type: "behind"; text: string; kicker?: string; y?: number; color?: string; font?: "sans" | "serif" | "cond" })
  // photos that fly out from behind the shoulders
  | (Base & { type: "pop"; images: string[] })
  // glowing arc ring behind the head
  | (Base & { type: "halo"; color?: string })
  // UI card in front: thumbnail + title + green badge ("The house ✓ Sold")
  // accent: the card is an offer fact (gift, price, deadline) and gets a sound
  | (Base & { type: "card"; title: string; badge?: string; image?: string; accent?: boolean })
  // app icons orbiting the person, passing behind and in front
  | (Base & { type: "orbit"; icons: string[] })
  // zoom punch on a stressed word
  | (Base & { type: "punch"; scale?: number })
  // soft coloured light behind the person, background dims
  | (Base & { type: "backlight"; color?: string })
  // full-screen cutaway (image or video) with a caption
  // trans: how it enters and leaves: slide (from the right, default) | slide-left | up | fade | zoom
  | (Base & { type: "broll"; src: string; text?: string; trans?: "slide" | "slide-left" | "up" | "fade" | "zoom" })
  // film strip of photos behind the head with a word on it
  | (Base & { type: "film"; text: string; images: string[] })
  // search bar that types the text
  | (Base & { type: "search"; text: string })
  // light sweep / god rays from the top
  | (Base & { type: "rays"; color?: string })
  // ribbon that wraps around the person: back half under the cutout, front half over it
  | (Base & { type: "ribbon"; color?: string })
  // note card with a quote, typed in serif italic
  | (Base & { type: "quote"; text: string; author?: string })
  // 3D shake: the scene tilts in perspective and settles, with a push-in
  | (Base & { type: "shake"; scale?: number })
  // whip: the scene smears sideways with motion blur (a cut on the beat)
  // section: the whip starts a new part of the reel and gets a whoosh
  | (Base & { type: "whip"; dir?: 1 | -1; section?: boolean })
  // stat card that counts up ("TOTAL LISTINGS 165")
  | (Base & { type: "counter"; label: string; to: number; from?: number; prefix?: string; suffix?: string })
  // checklist of pills ticking one by one
  | (Base & { type: "checklist"; items: string[] })
  // chat bubble: typing dots, then the message
  | (Base & { type: "chat"; text: string; name?: string })
  // card with a segmented bar filling up ("Multiple offers")
  | (Base & { type: "progress"; title: string })
  // dot globe / dot grid behind the head
  | (Base & { type: "particles"; shape?: "globe" | "grid" })
  // a picture instead of a text card, popping next to the head on its word: src "icon:<name>" = a monochrome
  // icon drawn in glowing dots (names in src/icon-paths.json), or an image path (cut-out PNG, photo);
  // strike = seconds after the start when it greys out and gets crossed; behind = under the person
  | (Base & { type: "sticker"; src: string; pos?: StickerPos; size?: number; tilt?: number; strike?: number; label?: string; behind?: boolean })
  // line chart drawing itself, full card
  | (Base & { type: "chart"; label?: string; trend?: "up" | "down" })
  // outline around the person's silhouette: neon tube, white sticker edge or soft rim light
  | (Base & { type: "outline"; style?: "neon" | "sticker" | "rim"; color?: string })
  // full-screen title card between phrases (перебивка): curtain + glass light + metal word
  // logo: a brand mark (svg/png in public/) small above the kicker
  | (Base & { type: "title"; text: string; kicker?: string; kickerStyle?: "caps" | "serif"; path?: string[]; bg?: string; logo?: string })
  // any sound from public/sfx at a moment
  // any library sound at a moment; peak: its loudest point lands on `at`
  | (Base & { type: "sfx"; name: string; volume?: number; peak?: boolean });

export type FxType = Fx["type"];
export type StickerPos = "left" | "right" | "top-left" | "top-right" | "low-left" | "low-right";

export type Edit = {
  slug: string;
  accent: string;
  captions: boolean;
  // pill  = 1–3 words, the spoken one on an accent chip (sell, brand)
  // serif = phrase slides up, the key word in big serif italic (podcast, premium)
  // word  = one huge condensed word at a time, accent on key words (hype, news)
  // clean = one readable line on a soft strip, the spoken word underlined (teaching, parents)
  // mix   = small sans phrase + key word in serif italic or caps, words blur in / rise / pop / type,
  //         every ~3rd key word goes behind the person (default)
  // stack = the phrase builds a tight stack over the chest: small white lead-in, the key word big in
  //         the accent landing from a blur, small tail under its right end (podcast / expert default)
  // eye   = one short white line right under the speaker's chin (follows the face chunk by chunk), key
  //         word in the accent; the bottom caption band stays empty and cards drop to the safe bottom
  captionStyle?: "mix" | "stack" | "pill" | "serif" | "word" | "clean" | "eye";
  // mix: words that must carry the accent (otherwise numbers, then the longest word)
  captionKeys?: string[];
  // mix: false keeps every caption in front of the person
  captionBehind?: boolean;
  // where the reel goes: captions and cards stay out of that app's UI ("all" = union of the three)
  platform?: "reels" | "tiktok" | "shorts" | "all";
  // the look the plan was made with (tools/looks.mjs), for the record
  look?: string;
  // automatic accent sounds (false = only hand-placed `sfx` cues) and their overall level
  sfx?: boolean;
  sfxVolume?: number;
  // music bed (`mm music`): `volume` in pauses, `duck` under the voice, both 0–1 of a track levelled to the voice
  music?: {
    src: string; volume?: number; duck?: number; from?: string; start?: number;
    drop?: number; dropDuck?: number; // the chorus: from `drop` the bed under the voice sits at `dropDuck`
    dips?: { from: number; to: number; level: number }[]; // short dips, e.g. a breath before the CTA
    fadeOut?: number; // seconds, default 1
  };
  // room: the background only (the person cutout stays as graded) — dim 0–1 darker, desat 0–1 greyer,
  // blur px; podcasts and interviews: the speaker pops off a busy studio
  // end card with the brand logo after the last word (svg in public/); the reel gets `dur` seconds longer
  outro?: { logo: string; dur?: number; bg?: string; glow?: string; width?: number; accent?: string };
  // outro.accent: colour of the glint and the line under the logo (default edit.accent; Codify = white)
  grade: { contrast: number; saturate: number; brightness: number; vignette: number; room?: { dim?: number; desat?: number; blur?: number } };
  fx: Fx[];
};

export type ProEditProps = { slug: string; safe?: "reels" | "tiktok" | "shorts" | "all" };
