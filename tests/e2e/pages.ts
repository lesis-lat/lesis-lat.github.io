import { globSync, readFileSync } from "node:fs";

export const SITE = "_site";

const REDIRECT = /<meta http-equiv="refresh"/;

export function builtPages(): { path: string; html: string }[] {
  return globSync("**/*.html", { cwd: SITE }).map((file) => ({
    path: `/${file.replace(/(^|\/)index\.html$/, "$1")}`,
    html: readFileSync(`${SITE}/${file}`, "utf8"),
  }));
}

export const contentPages = builtPages().filter(({ html }) => !REDIRECT.test(html));

export const TEMPLATES = [
  "/",
  "/about/",
  "/blog/",
  "/careers/",
  "/careers/2489303/",
  "/consultancy/",
  "/daybreak/",
  "/deepseek/",
  "/how-it-works/",
  "/newsletter/",
  "/newsletter/lesis-bulletin-7-ctf-victory-open-source-security-and-community/",
  "/on-premises/",
  "/partnership/",
  "/platform/",
  "/press/",
  "/pt/",
  "/es/platform/",
] as const;
