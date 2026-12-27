import { readFileSync } from "node:fs";
import { glob, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { contentHash, processHtml } from "./html.ts";

const site = process.argv[2] ?? "_site";
const hashes = new Map<string, string>();

function hashOf(path: string): string {
  let hash = hashes.get(path);
  if (!hash) {
    hash = contentHash(readFileSync(join(site, path)));
    hashes.set(path, hash);
  }
  return hash;
}

let before = 0;
let after = 0;
let pages = 0;
for await (const file of glob("**/*.html", { cwd: site })) {
  const path = join(site, file);
  const source = await readFile(path, "utf8");
  const output = await processHtml(source, hashOf);
  await writeFile(path, output);
  before += source.length;
  after += output.length;
  pages += 1;
}
console.log(`Minified ${pages} pages: ${before} -> ${after} characters.`);
