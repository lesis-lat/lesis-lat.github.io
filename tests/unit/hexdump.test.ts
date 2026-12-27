import { describe, expect, it } from "vitest";
import { hexdumpGlyph, LINE_WIDTH } from "../../src/scripts/modules/hexdump.ts";

const bytes = new TextEncoder().encode("LESIS security research");
const line = (data: Uint8Array, index: number): string =>
  Array.from({ length: LINE_WIDTH }, (_, column) => hexdumpGlyph(data, index, column)[0]).join("");

describe("hexdumpGlyph", () => {
  it("prints the same lines as xxd", () => {
    expect(line(bytes, 0).trimEnd()).toBe("00000000: 4c45 5349 5320 7365 6375 7269 7479 2072  LESIS security r");
    expect(line(bytes, 1).trimEnd()).toBe(`${"00000010: 6573 6561 7263 68".padEnd(51)}esearch`);
  });

  it("repeats the dump when the element is taller than its text", () => {
    expect(line(bytes, 2)).toBe(line(bytes, 0));
  });

  it("shows a dot for bytes that are not printable ASCII", () => {
    expect(line(Uint8Array.of(31, 32, 126, 127, 0), 0).slice(51, 56)).toBe(". ~..");
  });

  it("handles empty content", () => {
    expect(line(new Uint8Array(), 3).trimEnd()).toBe("00000000:");
  });

  it("weighs offsets, bytes, text and gaps differently", () => {
    const weight = (column: number, index = 0): number => hexdumpGlyph(bytes, index, column)[1];
    expect([0, 7, 8, 9, 10, 14, 49, 50, 51, 66, 67].map((column) => weight(column))).toEqual([
      0.55, 0.55, 0.55, 0, 1, 0, 0, 0, 1.25, 1.25, 0,
    ]);
    expect(weight(48, 1)).toBe(1);
    expect(weight(66, 1)).toBe(0);
  });
});
