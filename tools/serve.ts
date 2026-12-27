import { createReadStream } from "node:fs";
import { readFile, stat } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";

const TYPES: Readonly<Record<string, string>> = {
  ".avif": "image/avif",
  ".css": "text/css",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".js": "text/javascript",
  ".json": "application/json",
  ".mp4": "video/mp4",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".webm": "video/webm",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".xml": "application/xml",
};

const HTTPS_ONLY = /;?\s*upgrade-insecure-requests/;

const root = process.argv[2] ?? "_site";
const port = Number(process.argv[3] ?? 4173);

async function resolve(pathname: string): Promise<{ file: string; status: number }> {
  const requested = join(root, normalize(pathname));
  for (const file of [requested, join(requested, "index.html")]) {
    if ((await stat(file).catch(() => null))?.isFile()) return { file, status: 200 };
  }
  return { file: join(root, "404.html"), status: 404 };
}

createServer(async (request, response) => {
  try {
    const { pathname } = new URL(request.url ?? "/", "http://localhost");
    const { file, status } = await resolve(decodeURIComponent(pathname));
    response.writeHead(status, { "Content-Type": TYPES[extname(file)] ?? "application/octet-stream" });
    if (extname(file) === ".html") response.end((await readFile(file, "utf8")).replace(HTTPS_ONLY, ""));
    else createReadStream(file).pipe(response);
  } catch {
    response.writeHead(400).end();
  }
}).listen(port, "127.0.0.1", () => console.log(`Serving ${root} at http://127.0.0.1:${port}`));
