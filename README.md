# Dawnbringer website

Static site for the game Dawnbringer, published by GitHub Pages from the root of `main` at
https://dawnbringergame.com/ (custom domain in `CNAME`; the old gmunaro.github.io/dawnbringer-site/ address redirects there). The HTML at the root is generated: edit `src/` and
`tools/`, then rebuild and commit both.

## Rebuild

```bash
bun install
bun run build      # writes index.html, <lang>/, beta/, download/, presskit/, changelog/, privacy.html, 404.html, assets/...; fails if a language page shows English (tools/i18n_check.ts)
bun run serve      # http://localhost:4173/ (prints its pid)
bun run check      # in another shell: locale keys, page metadata, every internal link and every file the scripts load answers 200
bun run typecheck
```

`.nojekyll` turns Jekyll off, so Pages serves the files as they are.

## Where things are

| Path | What |
|---|---|
| `src/locales/<lang>.json` | All page text, one file per language (`en.json` is the reference), except the Pix line, only in Portuguese (`donate` in `tools/parts.ts`). Game terms follow the game's catalogs (`game/i18n` in the game repo). |
| `src/fight.json` | The fight on the home page: gold, gear, health and the timeline of each clip. Written by `tools/art/fight.py`. |
| `src/landlords.json` | The lands of the home page: who rules each one and what they say, in the 14 languages, from the game's own texts. Written by `tools/art/make.py`. |
| `src/privacy.md` | Privacy policy (English, `---`, Portuguese), published as `privacy.html` (the Google Play listing links to it). |
| `src/site.css`, `src/site.js` | Style (the home pages carry it inside the HTML, so they paint sooner), and the script every page has: the origin of links (`?s=`, `?c=`), the language link, sharing the demo's address, duel codes, QR codes, the visit counter. |
| `src/home.js`, `src/puppet.js`, `src/scene.js` | What moves on the home page: the scenes, the fight and the pause; a Landlord from its rig; the opening's painting (WebGL). |
| `src/assets/scene/` | The opening's painting, in layers, and its stills. |
| `src/assets/{fight,lands,landlords,items}/`, `risen*.webp` | The art of the home page's sections, made from the game by `tools/art/make.py`. |
| `src/assets/` (the rest) | Gallery, press kit clip, news pictures, key art, logo and icons, copied as they are. |
| `src/fonts/` | The title font, already cut, its source and its licence (see "Title font"). |
| `src/presskit/` | Press kit files (logo, icon, key art, 1920x1080 screenshots), zipped by the build. |
| `src/releases.json`, `latest.json` | Every release and the game's update feed, written by the game repo's release tool (see below). |
| `tools/config.ts` | Base URL, contact e-mail, social links, languages, the Android tests (`BETA`), the donations (`PIX`, `PATREON`; shown only once `SOURCE` is filled in), the public code and its usage rights (`SOURCE`; while null, no page mentions them), where the Android button leads (`ANDROID_PLAY`), the press kit screenshots (`SHOTS`). |
| `tools/parts.ts` | What the pages share: head, top bar, footer, and the buttons that get the game. |
| `tools/home.ts`, `tools/fight.ts` | The home page, and the fight's data with its checks. |
| `tools/pages.ts`, `tools/build.ts` | Every other page, and the build. |
| `tools/i18n_check.ts`, `tools/i18n_allow.json` | The translation check the build runs: a language page fails if it shows a text segment identical to the English page, unless the segment is a proper name (`allow`) or a word that language spells the same (`same`, per language). |
| `tools/serve.ts` | Local server that answers like GitHub Pages (gzip, 404.html). |
| `tools/media.sh` | Key art and icons into the site's pictures (see below). |

## Home page

The opening is the game's title painting: a still picture first, the moving one over it once its
layers have loaded. Then the Landlord, whom the visitor pays or fights: "Fight" plays a recording that ends in defeat, and
one item swapped wins the same fight. Then the lands with who rules each one, the dead hunter that comes back,
and the last call. The button that gets the game is the one for the visitor's system (a script in the head picks
it before the first paint; without JavaScript every option shows).

Everything that moves by itself stops with the pause button of any scene, stays still under reduced motion, and
only runs while it is on the screen. Colors have jobs: gold is only for getting the game, red only for fighting.
Keep new text short and translated in all 14 languages; `bun run build` fails otherwise.

### Making the art again

When the game's art changes, one command makes the sections again from a checkout of the game at the release the
site describes, plus what only the running game can give (the two fights and the dead hunter's walk):

```bash
pip install -r tools/art/requirements.txt       # and ffmpeg on the PATH, a Chromium in $CHROME
python tools/art/make.py --game <checkout of the game> --takes <recordings>
bun run build
```

`tools/art/make.py` says what each step reads and writes, and takes step names to run only some of them. Which
Landlords are on the page, in what order and under what light is its `LANDLORDS`; which seconds of the recordings
go in the clips is `CUTS` in `tools/art/fight.py`. Every number the page says about the fight comes from the
recordings' timelines, and the build stops if the two hunters differ by more than one item or the fights do not
end as they should. A new item needs `fight.items.<id>` in the 14 locales: `name` as in the game's catalog, and
`does`. Read `fight.alt` and `risen.alt` again too: they describe the pictures.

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

`logo-medium.webp` is `logo-large.webp` at 760 px wide, for phones; make it again when the logo changes.
