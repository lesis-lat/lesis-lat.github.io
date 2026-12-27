import { existsSync, globSync, readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { builtPages, contentPages, SITE } from "./pages.ts";

test.skip(({ isMobile }) => Boolean(isMobile), "The generated files do not depend on the device.");

const decodeNotice = (html: string): string => {
  const encoded = /<!--\s*([A-Za-z0-9+/]{40,}={0,2})\s*-->/.exec(html)?.[1] ?? "";
  return Buffer.from(encoded, "base64").toString("utf8");
};

test("every page is minified and has a strict CSP without inline code", () => {
  for (const { path, html } of builtPages()) {
    const csp = /http-equiv="Content-Security-Policy" content="([^"]*)"/.exec(html)?.[1] ?? "";
    expect.soft(csp, path).toContain("default-src 'none'");
    expect.soft(csp, path).not.toContain("unsafe-inline");
    expect.soft(html, path).not.toMatch(/<style\b|\sstyle\s*=|\son[a-z]+\s*=|<script\b(?![^>]*\s(?:src|type)\s*=)/i);
    expect.soft(html, path).not.toMatch(/\n\s*\n|\n {2,}/);
  }
});

test("every content page carries the agent notice in base64 only", () => {
  expect(contentPages.length).toBeGreaterThan(80);
  for (const { path, html } of contentPages) {
    expect.soft(decodeNotice(html), path).toContain("/agent-check/");
    expect.soft(html, path).not.toContain("autonomous agents");
  }
});

test("internal links and files exist", () => {
  const missing = new Set<string>();
  for (const { path, html } of builtPages()) {
    for (const [, url = ""] of html.matchAll(/\s(?:href|src|data-poster)="(\/[^"#?]*)/g)) {
      if (url.startsWith("//")) continue;
      const file = `${SITE}${decodeURIComponent(url)}`;
      if (!existsSync(file.endsWith("/") ? `${file}index.html` : file)) missing.add(`${path} -> ${url}`);
    }
  }
  expect([...missing]).toEqual([]);
});

test("stylesheets and scripts are minified", () => {
  for (const file of globSync(`${SITE}/assets/{css,scripts}/*.{css,js}`)) {
    expect.soft(readFileSync(file, "utf8").trim().split("\n").length, file).toBeLessThanOrEqual(2);
  }
});

test("source and tooling files are not published", () => {
  for (const name of ["src", "tools", "tests", "node_modules", "package.json", "tsconfig.json", "README.md"]) {
    expect.soft(existsSync(`${SITE}/${name}`), name).toBe(false);
  }
  expect(existsSync(`${SITE}/.well-known/security.txt`)).toBe(true);
});

test("headings never skip a level and images declare their size", () => {
  for (const { path, html } of builtPages()) {
    const levels = [...html.matchAll(/<h([1-6])[\s>]/g)].map(([, level]) => Number(level));
    const skipped = levels.filter((level, index) => level > (levels[index - 1] ?? 1) + 1);
    expect.soft(skipped, path).toEqual([]);
    const unsized = [...html.matchAll(/<img\b[^>]*>/g)].map(([tag]) => tag).filter((tag) => /\ssrc="?\//.test(tag) && !/\swidth=/.test(tag));
    expect.soft(unsized, path).toEqual([]);
  }
});
