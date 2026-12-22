# Dawnbringer website

Static site for the game Dawnbringer, published by GitHub Pages from the root of `main` at
https://dawnbringergame.com/ (custom domain in `CNAME`; the old gmunaro.github.io/dawnbringer-site/ address redirects there). The HTML at the root is generated: edit `src/` and
`tools/`, then rebuild and commit both.

## Rebuild

```bash
bun install
bun run build      # writes index.html, <lang>/, beta/, download/, presskit/, changelog/, privacy.html, 404.html, assets/...; fails if a language page shows English (tools/i18n_check.ts)
bun run serve      # http://localhost:4173/ (prints its pid)
bun run check      # in another shell: locale keys, page metadata, every internal link answers 200; fails while src/fight.json is provisional
bun run typecheck
```

`.nojekyll` turns Jekyll off, so Pages serves the files as they are.

## Where things are

| Path | What |
|---|---|
| `src/locales/<lang>.json` | All page text, one file per language (`en.json` is the reference). Game terms follow the game's catalogs (`game/i18n` in the game repo). |
| `src/fight.json` | The fight on the home page: gold, gear, health and the timeline of each recording (see "Changing the fight"). |
| `src/privacy.md` | Privacy policy (English, `---`, Portuguese), published as `privacy.html` (the Google Play listing links to it). |
| `src/site.css`, `src/site.js` | Style (the home pages carry it inside the HTML, so they paint sooner), and the script: the fight, the origin of links (`?s=`, `?c=`), the language link, sharing the demo's address, duel codes, QR codes, the visit counter. |
| `src/assets/fight/` | The fight's clips and stills. |
| `src/assets/home/` | The home page's other pictures, 1280x720 captures of the game. |
| `src/assets/` (the rest) | Gallery, press kit clip, news pictures, key art, logo and icons, copied as they are. |
| `src/fonts/` | The title font, already cut, its source and its licence (see "Title font"). |
| `src/presskit/` | Press kit files (logo, icon, key art, 1920x1080 screenshots), zipped by the build. |
| `src/releases.json`, `latest.json` | Every release and the game's update feed, written by the game repo's release tool (see below). |
| `tools/config.ts` | Base URL, contact e-mail, social links, languages, the Android tests (`BETA`), where the Android button leads (`ANDROID_PLAY`), the press kit screenshots (`SHOTS`). |
| `tools/parts.ts` | What the pages share: head, top bar, footer, and the buttons that get the game. |
| `tools/home.ts`, `tools/fight.ts` | The home page, and the fight's data with its checks. |
| `tools/pages.ts`, `tools/build.ts` | Every other page, and the build. |
| `tools/i18n_check.ts`, `tools/i18n_allow.json` | The translation check the build runs: a language page fails if it shows a text segment identical to the English page, unless the segment is a proper name (`allow`) or a word that language spells the same (`same`, per language). |
| `tools/serve.ts` | Local server that answers like GitHub Pages (gzip, 404.html). |
| `tools/media.sh` | Key art and icons into the site's pictures (see below). |

## Home page

The first screen is a choice from the game: pay the Landlord or fight. "Fight" plays a recording that ends
in defeat; "Change gear" plays the same fight with one item swapped, which wins. Under it is the button
that gets the game for the visitor's system (a script in the head picks it before the first paint; without
JavaScript every option shows). Then the Stone of Despair, going home or onward, the hunters who rise, and
the way to play again.

Colors have jobs: gold is only for getting the game, red only for fighting, and the slanted cut only for
where two choices meet. Keep new text short and translated in all 14 languages; `bun run build` fails
otherwise.

### Changing the fight

1. Put the recordings in `src/assets/fight/`, H.264 mp4, 1280x720, no sound: `loss`, `win`, `paid`, and
   `standoff` (a short loop of both sides waiting). Each has a still with the same name in `.webp`: the
   last frame of the first three, the first frame of `standoff`.
2. Fill `src/fight.json`: the gold, both sides' health on entering
   the fight (`health`) and full bar (`max`), attack and item ids, and for each recording where it
   starts (`from`), when the result is clear (`verdict`) and its `beats`: `[second, round, hunter's health,
   Landlord's health]`, one per change, with the hunter's attack as a fifth number while an item raises it. A recording may skip rounds with plain cuts, never speed them up so
   much that hits flash more than three times a second. `focus` is the part of the picture that must stay in
   view on phones (`narrow`) and computers (`wide`), as x, y, width and height in 1280x720.
3. Every number in the fight comes from that file, and the build stops if the two hunters differ by more
   than one item or the beats do not end as they should. A new item needs `fight.items.<id>` in all 14
   locales: `name` as in the game's catalog, and `does` for the swapped items and the Landlord's. Read
   `fight.alt` again too: it describes the still.
4. Set `provisorio` to `false`. While it is `true`, `bun run check` fails, so placeholders are not published.

### Pictures in each language

`src/assets/home/<id>.webp` (`card`, `camp`, `risen`, `night`) is what every language shows. To show a
capture of the game in one language, add `<id>.<code>.webp` beside it (`card.pt-BR.webp`, `camp.ja.webp`);
the build uses it on that language's page. Same screen and framing, 1280x720: the page cuts all of them to
the same part (`.c-card`, `.c-camp`, `.c-risen` and `.c-night` in `src/site.css`).

### The Android button

It leads to `ANDROID_PLAY` in `tools/config.ts`: the guide at `beta/` while the demo is a closed test. When
the demo installs in one step, put the full address there and change `play.android`, `play.androidSub` and
`play.androidSteps` in the locales.

## Title font

Titles use EB Garamond SemiBold (SIL Open Font License); Chinese, Japanese and Korean use the system's
serif. The build only copies the two `.woff2` files of `src/fonts/`, cut to fixed ranges of characters, so
they stay the same whatever the pages say (the release tool's commit leaves `assets/fonts` out). To cut
them again (`pip install fonttools brotli`):

```bash
O="--layout-features=kern,liga,locl,ccmp,mark,mkmk --no-hinting --desubroutinize --flavor=woff2"
python -m fontTools.subset src/fonts/EBGaramond-SemiBold.ttf $O --output-file=src/fonts/eb-garamond-latin.woff2 \
  --unicodes="U+20-7E,U+A0-17F,U+218-21B,U+2010-2026,U+2030-203A,U+20AC,U+2116,U+2122,U+2212"
python -m fontTools.subset src/fonts/EBGaramond-SemiBold.ttf $O --output-file=src/fonts/eb-garamond-cyrillic.woff2 \
  --unicodes="U+400-45F,U+490-491"
```

## Social links

Add a line to `SOCIALS` in `tools/config.ts` (the footer and the press kit read it). Only an
account marked `ok` with a link in the brand's `contas.md` goes there.

## Releases, changelog and demo downloads

`src/releases.json` lists every release, newest first, and `latest.json` at the root is the feed
the game reads to tell players a new version is out. Both are written by the game repo's release
tool (`bash tools/publish/release.sh <version>`, see `docs/RELEASE.md` there), which also creates
the GitHub Release `demo-v<version>` of this repository with the demo files (Pages cannot hold
files over 100 MB), rebuilds and pushes. Do not edit them by hand. It builds in a fresh clone with
`bun install --frozen-lockfile`, so commit `bun.lock` with any change to `package.json`.

The build turns `src/releases.json` into:

- the changelog page in every language (`changelog/`, linked from the footer), each release with
  its notes in the page's language, or English when a language has none;
- the desktop demo's buttons, on every page that has them: they point to the files of the newest release
  that has the Windows, macOS and Linux demos (`platforms.<os>-demo.file`, with the size from `bytes`),
  and `download/` also links its `checksums` file. No such release, no `download/` page and no desktop
  buttons.

So a release changes the version, date, sizes and notes by itself. The fight, the home page's pictures and
the texts change only by hand.

## Pictures and video

Only needed when the game's look changes. The pictures come from the game repo:

1. Screenshots, the gallery, the press kit's screenshots and the gameplay clip:
   `python tools/github/media/make_media.py <lab run out dir> --site <this checkout> --only site` on a lab
   capture (`game/tools/capture/promo05/lab_media.sh`, `ART=svg`; `tools/github/LAUNCH.md` there).
2. Key art: `$G --path game res://tools/capture/promo05/site_key_art.tscn -- --out=<art dir>` draws it
   with the game's SVG characters (needs a window), then here `tools/media.sh <art dir> <game repo>`
   writes `src/assets/img`, the icons and the press kit's key art (needs ffmpeg).
