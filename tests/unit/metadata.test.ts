// @vitest-environment node
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { expect, test } from "vitest";

const PRIVATE_PNG_CHUNKS = new Set(["eXIf", "iTXt", "tEXt", "tIME", "zTXt"]);
const MARKERS = /Exif\0\0|infe.{8}Exif|ns\.adobe\.com\/xap|<x:xmpmeta|application\/rdf\+xml|Photoshop 3\.0|com\.apple\.quicktime/s;

function pngChunks(file: Buffer): string[] {
  const chunks: string[] = [];
  for (let offset = 8; offset + 8 <= file.length; offset += 12 + file.readUInt32BE(offset)) {
    chunks.push(file.toString("latin1", offset + 4, offset + 8));
  }
  return chunks;
}

function hasMetadata(file: Buffer): boolean {
  if (file.toString("latin1", 1, 4) === "PNG") return pngChunks(file).some((chunk) => PRIVATE_PNG_CHUNKS.has(chunk));
  if (file.toString("latin1", 12, 16) === "VP8X" && (file.readUInt8(20) & 0b1100) !== 0) return true;
  return MARKERS.test(file.toString("latin1"));
}

test("metadata is recognised in each format", () => {
  const png = Buffer.concat([Buffer.from("\x89PNG\r\n\x1a\n", "latin1"), Buffer.from([0, 0, 0, 1]), Buffer.from("tEXtx0000")]);
  const webp = Buffer.concat([Buffer.from("RIFF0000WEBPVP8X0000"), Buffer.from([0b1000])]);
  expect([png, webp, Buffer.from("\xff\xd8\xff\xe1..Exif\0\0", "latin1")].map(hasMetadata)).toEqual([true, true, true]);
  expect(hasMetadata(Buffer.from("\xff\xd8\xff\xdb", "latin1"))).toBe(false);
});

test("no published image or video carries metadata (clean it with: exiftool -all= -overwrite_original FILE)", () => {
  const files = ["assets", "media"]
    .filter((folder) => existsSync(folder))
    .flatMap((folder) => readdirSync(folder, { recursive: true, encoding: "utf8" }).map((file) => `${folder}/${file}`))
    .filter((file) => /\.(jpe?g|png|webp|avif|mp4|mov|webm)$/i.test(file));
  expect(files.length).toBeGreaterThan(0);
  expect(files.filter((file) => hasMetadata(readFileSync(file)))).toEqual([]);
});
