// QR codes for the links a desktop visitor has to open on a phone (the beta page, the Play test and
// store pages, the testers group). The build draws each one as inline SVG, so the site makes no
// request to a QR service. src/site.js opens and closes them; src/site.css hides them on touch screens.
import { encode } from "uqr";

/** Pulse tag added to every QR's URL, so the counter tells QR visits apart from clicks. */
const TAG = { s: "site", m: "qr" };

/** The link's absolute URL with the QR tag added to the query it already has. */
export function qrUrl(href: string, base: string): string {
  const u = new URL(href, base);
  for (const [k, v] of Object.entries(TAG)) u.searchParams.set(k, v);
  return u.href;
}

/**
 * The QR of `url` as an SVG: black modules on white, with the 4-module white margin scanners need,
 * one rectangle per run of dark modules so the markup stays small and the edges stay sharp. Drawn at
 * a whole number of pixels per module, at least 168 px wide, so cameras read clean squares. Hidden
 * from screen readers: the caption beside it says what it is for.
 */
export function qrSvg(url: string): string {
  const { data, size } = encode(url, { ecc: "M", border: 4 });
  let d = "";
  data.forEach((row, y) => {
    for (let x = 0; x < size; x++) {
      if (!row[x]) continue;
      let w = 1;
      while (x + w < size && row[x + w]) w++;
      d += `M${x} ${y}h${w}v1h-${w}z`;
      x += w - 1;
    }
  });
  const px = size * Math.ceil(168 / size);
  return `<svg class="qr-code" width="${px}" height="${px}" viewBox="0 0 ${size} ${size}" aria-hidden="true" focusable="false" shape-rendering="crispEdges"><rect width="${size}" height="${size}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
}
