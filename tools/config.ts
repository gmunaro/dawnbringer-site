// Site-wide settings: where the site lives, its languages, its social links, where the Android button
// leads and the press kit's pictures.

/** Public URL of the site (GitHub Pages with the custom domain in CNAME) and the path every link starts with. */
export const SITE = "https://dawnbringergame.com/";
export const BASE = "/";
export const CONTACT = "contato@dawnbringergame.com";

/**
 * The game's social accounts, shown in the footer and the press kit, in this order. Only accounts
 * marked "ok" with a link in PraiseTheCode/marca/contas.md go here (docs/RELEASE.md in the game repo);
 * add a line when the brand front opens a new one.
 */
export const SOCIALS: { name: string; url: string }[] = [
  { name: "Discord", url: "https://discord.gg/vHQMuzdb7J" },
  { name: "YouTube", url: "https://www.youtube.com/@dawnbringergame" },
  { name: "Bluesky", url: "https://bsky.app/profile/dawnbringergame.bsky.social" },
  { name: "Mastodon", url: "https://mastodon.gamedev.place/@dawnbringergame" },
  { name: "Instagram", url: "https://www.instagram.com/dawnbringergame/" },
  { name: "Threads", url: "https://www.threads.com/@dawnbringergame" },
  { name: "Reddit", url: "https://www.reddit.com/r/Dawnbringer/" },
];

/** The studio behind the game, linked in the footer ("Made by"). */
export const STUDIO = { name: "PraiseTC", url: "https://praisetc.com/" };

/** The alphabet of a language's headings, which decides the title font files a page preloads: EB Garamond
 * for Latin and Cyrillic; Chinese, Japanese and Korean use the system's serif (src/site.css). */
export type Script = "latin" | "cyrillic" | "cjk";

/**
 * The game's public code: where it is, and the page that says what others may do with it (`rights`). Null until
 * both are online; while null, no page mentions the code. Fill it in, build,
 * and the home page and the press kit say it in every language (source.* and press.source* in src/locales).
 * Those texts say that anyone may read and study the code and the art and that only gmunaro may sell the game. All rights are
 * reserved: never call the code open, free or open source. Compare the texts with that page before filling this in.
 */
export const SOURCE: { repo: string; rights: string } | null = null;

/**
 * Donations, shown beside the text about the public code (so not before SOURCE is filled in). The Pix key works only
 * in Brazilian banks, so only the page in Portuguese shows it. PATREON is the page's address; null shows nothing.
 * The text beside it (source.patreonText) says that every paid tier includes the full game for Windows, macOS, Linux and
 * Android, and the Pix line says that a donation does not: check both against the page before filling this in.
 */
export const PIX = { key: "contato@praisetc.com", locale: "pt-BR" };
export const PATREON: string | null = null;

export interface Locale {
  /** File name in src/locales and the html lang / hreflang value. */
  code: string;
  /** Output folder ("" is the site root). */
  dir: string;
  /** The language's own name, for the switcher. */
  name: string;
  /** Open Graph locale. */
  og: string;
  script: Script;
}

/** The game's 14 UI languages, in the game's order. English is the default (site root, x-default). */
export const LOCALES: Locale[] = [
  { code: "en", dir: "", name: "English", og: "en_US", script: "latin" },
  { code: "pt-BR", dir: "pt-br/", name: "Português (Brasil)", og: "pt_BR", script: "latin" },
  { code: "es", dir: "es/", name: "Español", og: "es_ES", script: "latin" },
  { code: "fr", dir: "fr/", name: "Français", og: "fr_FR", script: "latin" },
  { code: "de", dir: "de/", name: "Deutsch", og: "de_DE", script: "latin" },
  { code: "it", dir: "it/", name: "Italiano", og: "it_IT", script: "latin" },
  { code: "ru", dir: "ru/", name: "Русский", og: "ru_RU", script: "cyrillic" },
  { code: "uk", dir: "uk/", name: "Українська", og: "uk_UA", script: "cyrillic" },
  { code: "pl", dir: "pl/", name: "Polski", og: "pl_PL", script: "latin" },
  { code: "tr", dir: "tr/", name: "Türkçe", og: "tr_TR", script: "latin" },
  { code: "ja", dir: "ja/", name: "日本語", og: "ja_JP", script: "cjk" },
  { code: "ko", dir: "ko/", name: "한국어", og: "ko_KR", script: "cjk" },
  { code: "zh-CN", dir: "zh-cn/", name: "简体中文", og: "zh_CN", script: "cjk" },
  { code: "zh-TW", dir: "zh-tw/", name: "繁體中文", og: "zh_TW", script: "cjk" },
];

/**
 * Closed tests on Google Play: testers join the Google Group, then opt in on each app's test page. Set
 * to null when they close: the site drops the beta page and every link to it.
 */
export const BETA: { group: string; test: string; install: string; demoTest: string; demoInstall: string } | null = {
  group: "https://groups.google.com/g/dawnbringer-testers",
  test: "https://play.google.com/apps/testing/com.gmunaro.dawnbringer",
  install: "https://play.google.com/store/apps/details?id=com.gmunaro.dawnbringer",
  // The free demo is its own app on Play, in a closed test for the same Google Group.
  demoTest: "https://play.google.com/apps/testing/com.gmunaro.dawnbringer.demo",
  demoInstall: "https://play.google.com/store/apps/details?id=com.gmunaro.dawnbringer.demo",
};

/**
 * Gallery, in order. `id` names src/assets/shots/<id>.webp (640x360) and the locale's
 * screens.items.<id> caption and alt text; the press kit holds the same picture at 1920x1080 as
 * src/presskit/screenshots/<NN>_<id>.png (NN = position, from 01). README, "Pictures and video", says what writes both.
 */
export const SHOTS = ["night", "landlord", "battle", "stone", "risen", "rival", "board", "camp", "shop", "build", "a11y", "event"] as const;
export type ShotId = (typeof SHOTS)[number];
/**
 * Shots left out of the press kit, with their pictures deleted; the others keep their numbers. "landlord" shows a
 * line the game is rewriting: once a release has the new one, make the pictures again (README) and empty this list.
 */
export const HELD_SHOTS: readonly ShotId[] = ["landlord"];

/**
 * Where every "Play free on Android" button leads: a page of this site ("beta/", in the visitor's
 * language) while the demo is a closed test, or a full address (an .apk, the store) once it installs in
 * one step. What the button says is in the locales: play.android, play.androidSub and play.androidSteps.
 */
export const ANDROID_PLAY: string = "beta/";
