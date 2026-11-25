# Caption styles

Six caption styles. Pick one with `"captionStyle"` in `edit.json`; the look sets a default (`tools/looks.mjs`).
Every style fits the caption band at the bottom of the safe zone (`layout.ts`: `CAPTION_H` 230 px, long phrases shrink to fit) and is drawn over every effect, so no graphic can cover it.

All the samples are the same moment («Но лучше быстрее принять…», Codify Podcast #10) with the same `captionKeys`.

| Style | Looks like | Use for | Default in look |
|---|---|---|---|
| `stack` | ![stack](../assets/captions/stack.jpg) | expert talk, podcast: the phrase builds a stack over the chest, the thought word is big | `podcast` |
| `mix` | ![mix](../assets/captions/mix.jpg) | most reels: small sans phrase, key word in serif italic or caps, every ~3rd key word behind the person | `sell`, `brand`, `hype`, `luxury` |
| `serif` | ![serif](../assets/captions/serif.jpg) | premium, calm talk: the phrase slides up, the key word in big serif italic | — |
| `pill` | ![pill](../assets/captions/pill.jpg) | fast sales talk: 1–3 words, the spoken one on an accent chip | — |
| `word` | ![word](../assets/captions/word.jpg) | hype, news: one huge condensed word at a time, accent on key words | — |
| `clean` | ![clean](../assets/captions/clean.jpg) | teaching, parents, long explanations: one readable line on a soft strip, the spoken word underlined | `calm` |

## stack (reference: instagram.com/reel/Df2goUyz2aW)

- **Lead-in.** The words before the key word, in small white sans, right-aligned and tucked onto the key word.
- **Key word.**
  - Big, in the accent colour: condensed caps or heavy lowercase.
  - It lands from 1.45× and a blur into focus, turning from white to the accent.
- **Tail.** The words after the key word, small again, under the key word's right end.
- **Weak key words.** Only a strong key word gets blown up: a number, a word from `captionKeys`, or a word of 7+ letters. Otherwise the phrase is one plain white line, so filler words like «такую» or «равно» never shout.
- **Exit.** Blur and fade, with no jump between phrases.
- **Caption keys.** Fill `captionKeys` with the words that carry the argument (провал, тестировать, количество, решение, ошибки). Without them most phrases stay plain.
- **Words behind the head.** In the `stack` style, captions never send a word behind the head themselves. Use the `behind` effect for that.

## mix (old default)

- **Entrances.** Words come in on their own timing: they slide up through a blur, rise out of a mask, pop, or type letter by letter.
- **Words behind the person.** Every ~3rd phrase puts its key word behind the person. `captionBehind: false` keeps everything in front, which is needed when the plan already has `behind` effects nearby.

## Which word is the key

`captionKeys` comes first, then numbers, then the longest word of 5+ letters.
List the words of the thesis by hand after reading `words.json`. The plan doesn't know the argument.

## New style from a reference reel

1. Download the reel with `yt-dlp <link>`; single reel links work without a login.
2. Make a frame sheet every 0.5 s and read the sheet: sizes, line overlap, colour, how each word enters and leaves.
3. Add a component next to `StackCaptions` in `engine/src/captions.tsx`, then add the style name to `captionStyle` in `types.ts` and to `CaptionLayer` in `ProEdit.tsx`.
4. Render a still of the same moment («Но лучше быстрее принять», 44.9 s of `p10-speed2`), crop the caption band (`crop=1080:400:0:1100,scale=540:-1`) into `assets/captions/<style>.jpg`, and add a row here.
