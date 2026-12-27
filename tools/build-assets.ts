import { mkdir, readdir, rm, writeFile } from "node:fs/promises";
import { basename, join } from "node:path";
import * as esbuild from "esbuild";
import * as sass from "sass";

const STYLES = "src/styles";
const CSS_OUT = "assets/css";
const JS_OUT = "assets/scripts";

async function buildStyles(): Promise<void> {
  await rm(CSS_OUT, { recursive: true, force: true });
  await mkdir(CSS_OUT, { recursive: true });
  const entries = (await readdir(STYLES)).filter((name) => name.endsWith(".scss"));
  await Promise.all(
    entries.map(async (name) => {
      const { css } = sass.compile(join(STYLES, name), { style: "compressed" });
      await writeFile(join(CSS_OUT, `${basename(name, ".scss")}.css`), css);
    }),
  );
}

async function buildScripts(): Promise<void> {
  await rm(JS_OUT, { recursive: true, force: true });
  const shared = { bundle: true, minify: true, outdir: JS_OUT, target: "es2022" } satisfies esbuild.BuildOptions;
  await Promise.all([
    esbuild.build({
      ...shared,
      entryPoints: ["src/scripts/site.ts", "src/scripts/edition.ts"],
      format: "esm",
      splitting: true,
      chunkNames: "[name]-[hash]",
    }),
    esbuild.build({ ...shared, entryPoints: ["src/scripts/theme.ts", "src/scripts/not-found.ts"], format: "iife" }),
  ]);
}

await Promise.all([buildStyles(), buildScripts()]);
