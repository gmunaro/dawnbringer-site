// Serves the built site the way GitHub Pages does, under BASE, for local checks:
//   bun run serve            (port 4173; PORT=xxxx to change)
// Folders serve their index.html (a folder without the trailing slash redirects to it), missing
// paths get 404.html with status 404, text is gzipped, and paths outside the repo are refused.
import { existsSync, statSync } from "node:fs";
import { join, normalize } from "node:path";
import { BASE } from "./config.ts";

const ROOT = join(import.meta.dir, "..");
const port = Number(process.env.PORT ?? 4173);

/** A file as Pages sends it: text gzipped, everything else (pictures, fonts, video by ranges) as it is. */
async function send(req: Request, file: string, status = 200): Promise<Response> {
  const f = Bun.file(file);
  if (!/\.(html|css|js|json|xml|txt|webmanifest)$/.test(file) || !req.headers.get("accept-encoding")?.includes("gzip")) return new Response(f, { status });
  return new Response(Bun.gzipSync(await f.arrayBuffer()), { status, headers: { "content-type": f.type, "content-encoding": "gzip" } });
}

const server = Bun.serve({
  port,
  async fetch(req) {
    const url = new URL(req.url);
    if (BASE !== "/" && url.pathname === "/") return Response.redirect(BASE, 302);
    if (!url.pathname.startsWith(BASE)) return new Response("not under " + BASE, { status: 404 });
    const rel = decodeURIComponent(url.pathname.slice(BASE.length));
    const file = normalize(join(ROOT, rel));
    if (!file.startsWith(ROOT) || rel.split("/").some((s) => s.startsWith(".") && s !== ".nojekyll") || rel.startsWith("node_modules")) {
      return new Response("forbidden", { status: 403 });
    }
    if (existsSync(file) && statSync(file).isDirectory()) {
      if (!url.pathname.endsWith("/")) return Response.redirect(url.pathname + "/", 301);
      const index = join(file, "index.html");
      if (existsSync(index)) return send(req, index);
    } else if (existsSync(file)) {
      return send(req, file);
    }
    return send(req, join(ROOT, "404.html"), 404);
  },
});
console.log(`serving ${ROOT} at http://localhost:${server.port}${BASE} (pid ${process.pid})`);
