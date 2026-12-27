export const LINE_WIDTH = 70;
const BYTES_PER_LINE = 16;
const BLANK: Glyph = [" ", 0];

export type Glyph = readonly [character: string, weight: number];

export function hexdumpGlyph(bytes: Uint8Array, line: number, column: number): Glyph {
  const lines = Math.max(1, Math.ceil(bytes.length / BYTES_PER_LINE));
  const offset = (line % lines) * BYTES_PER_LINE;

  if (column < 8) return [offset.toString(16).padStart(8, "0")[column] ?? " ", 0.55];
  if (column === 8) return [":", 0.55];
  if (column === 9 || column === 50 || column >= 67) return BLANK;

  if (column < 50) {
    const position = column - 10;
    const inGroup = position % 5;
    if (inGroup === 4) return BLANK;
    const byte = bytes[offset + Math.floor(position / 5) * 2 + (inGroup >> 1)];
    if (byte === undefined) return [" ", 1];
    return [byte.toString(16).padStart(2, "0")[inGroup % 2] ?? " ", 1];
  }

  const byte = bytes[offset + column - 51];
  if (byte === undefined) return BLANK;
  return [byte >= 32 && byte < 127 ? String.fromCharCode(byte) : ".", 1.25];
}
