import { createHash } from "node:crypto";
import { minify } from "html-minifier-terser";

const COMMENT = /<!--([\s\S]*?)--!?>/g;
const AGENT_NOTICE = /autonomous agents|AI agents/;
const ENCODED_NOTICE = /^ [A-Za-z0-9+/]{40,}={0,2} $/;
const JSON_LD = /(<script type="application\/ld\+json">)([\s\S]*?)(<\/script\b[^>]*>)/gi;
const LOCAL_ASSET = /\b(href|src)="(\/assets\/(?:css|scripts)\/[^"?]+)(?:\?[^"]*)?"/g;

export function encodeAgentNotices(html: string): string {
  return html.replace(COMMENT, (comment, body: string) => {
    if (!AGENT_NOTICE.test(body)) return comment;
    const text = body
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .join("\n");
    return `<!-- ${Buffer.from(text, "utf8").toString("base64")} -->`;
  });
}

export function contentHash(content: string | Uint8Array): string {
  return createHash("sha256").update(content).digest("hex").slice(0, 10);
}

export function versionAssets(html: string, hashOf: (path: string) => string): string {
  return html.replace(LOCAL_ASSET, (_, attribute: string, path: string) => `${attribute}="${path}?v=${hashOf(path)}"`);
}

export function minifyJsonLd(html: string): string {
  return html.replace(JSON_LD, (_, open: string, json: string, close: string) => {
    return open + JSON.stringify(JSON.parse(json)).replaceAll("<", "\\u003c") + close;
  });
}

export function minifyHtml(html: string): Promise<string> {
  return minify(html, {
    collapseBooleanAttributes: true,
    collapseWhitespace: true,
    conservativeCollapse: true,
    decodeEntities: false,
    ignoreCustomComments: [ENCODED_NOTICE],
    minifyCSS: false,
    minifyJS: false,
    removeComments: true,
    removeRedundantAttributes: false,
  });
}

export async function processHtml(html: string, hashOf: (path: string) => string): Promise<string> {
  return minifyHtml(versionAssets(minifyJsonLd(encodeAgentNotices(html)), hashOf));
}
