import { hexdumpGlyph, LINE_WIDTH } from "./hexdump.ts";

interface Source {
  element: Element;
  bytes: Uint8Array;
  row: number;
  column: number;
  blocks: number;
  photo?: { luminance: Float32Array | null; columns: number; rows: number };
}

interface Cell {
  row: number;
  column: number;
  value: number;
  source: Source;
  dark: boolean;
}

interface Brush {
  radiusX: number;
  radiusY: number;
  strength: number;
  limit: number;
}

const FONT_SIZE = 10;
const LINE_HEIGHT = 14;
const FONT = `${FONT_SIZE}px "IBM Plex Mono", ui-monospace, monospace`;
const DARK = ".band, .safe, .dark, .stats, .site-footer, .err, .mediab, .stage";
const PHOTO = ".plate .img, .band, .err, .stage";
const TEXT = "h1, h2, h3, h4, p, li, dt, dd, a, td, th, figcaption, label, button";
const TEXT_BRUSH: Brush = { radiusX: 34, radiusY: 7, strength: 0.1, limit: 0.45 };
const PHOTO_BRUSH: Brush = { radiusX: 130, radiusY: 60, strength: 0.32, limit: 1 };
const AREA_BRUSH: Brush = { radiusX: 120, radiusY: 46, strength: 0.2, limit: 1 };
const FADE = 0.945;
const MAX_COLUMNS = 4096;

const encoder = new TextEncoder();

function samplePhoto(host: Element, columns: number, rows: number, cellWidth: number): Float32Array | null {
  const image = host.querySelector<HTMLImageElement>(":scope > img, :scope > picture > img");
  if (!image?.naturalWidth) return null;
  const canvas = document.createElement("canvas");
  canvas.width = columns;
  canvas.height = rows;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return null;

  const hostBox = host.getBoundingClientRect();
  const box = image.getBoundingClientRect();
  const scale = Math.max(box.width / image.naturalWidth, box.height / image.naturalHeight);
  const width = image.naturalWidth * scale;
  const height = image.naturalHeight * scale;
  const [x = 0.5, y = 0.5] = getComputedStyle(image)
    .objectPosition.split(" ")
    .map((value) => parseFloat(value) / 100)
    .map((value) => (Number.isNaN(value) ? 0.5 : value));
  const left = box.left - hostBox.left + (box.width - width) * x;
  const top = box.top - hostBox.top + (box.height - height) * y;

  context.fillStyle = "#000";
  context.fillRect(0, 0, columns, rows);
  context.drawImage(image, left / cellWidth, top / LINE_HEIGHT, width / cellWidth, height / LINE_HEIGHT);
  const { data } = context.getImageData(0, 0, columns, rows);
  return Float32Array.from({ length: columns * rows }, (_, index) => {
    const [red = 0, green = 0, blue = 0] = data.subarray(index * 4, index * 4 + 3);
    return (red * 0.299 + green * 0.587 + blue * 0.114) / 255;
  });
}

export function initScan(): void {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) return;
  canvas.className = "scan-amb";
  canvas.setAttribute("aria-hidden", "true");
  Object.assign(canvas.style, {
    position: "fixed",
    inset: "0",
    width: "100vw",
    height: "100vh",
    pointerEvents: "none",
    zIndex: "90",
  });
  document.body.append(canvas);

  const cells = new Map<number, Cell>();
  const sources = new WeakMap<Element, Source>();
  let width = 0;
  let height = 0;
  let ratio = 1;
  let cellWidth = 6;
  let frame = 0;
  let last: { x: number; y: number } | null = null;

  const resize = (): void => {
    width = window.innerWidth;
    height = window.innerHeight;
    ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    context.font = FONT;
    cellWidth = context.measureText("0").width || 6;
  };

  const place = (source: Source): Source => {
    const box = source.element.getBoundingClientRect();
    source.row = Math.floor((box.top + window.scrollY) / LINE_HEIGHT);
    source.column = Math.floor(box.left / cellWidth);
    source.blocks = Math.max(1, Math.floor(box.width / cellWidth / LINE_WIDTH));
    return source;
  };

  const photoSource = (host: Element): Source => {
    const box = host.getBoundingClientRect();
    const columns = Math.max(1, Math.floor(box.width / cellWidth));
    const rows = Math.max(1, Math.floor(box.height / LINE_HEIGHT));
    let source = sources.get(host);
    const photo = source?.photo;
    if (!source || !photo?.luminance || photo.columns !== columns || photo.rows !== rows) {
      const luminance = samplePhoto(host, columns, rows, cellWidth);
      const bytes = luminance ? Uint8Array.from(luminance, (value) => value * 255) : encoder.encode("LESIS");
      source = { element: host, bytes, row: 0, column: 0, blocks: 1, photo: { luminance, columns, rows } };
      sources.set(host, source);
    }
    return place(source);
  };

  const textSource = (element: Element): Source => {
    let source = sources.get(element);
    if (!source) {
      const text = (element.textContent ?? "").replace(/\s+/g, " ").trim();
      source = { element, bytes: encoder.encode(text || "LESIS"), row: 0, column: 0, blocks: 1 };
      sources.set(element, source);
    }
    return place(source);
  };

  const stamp = (x: number, y: number, source: Source, dark: boolean, brush: Brush): void => {
    const pageY = y + window.scrollY;
    const lastRow = Math.floor((pageY + brush.radiusY) / LINE_HEIGHT);
    const lastColumn = Math.floor((x + brush.radiusX) / cellWidth);
    for (let row = Math.floor((pageY - brush.radiusY) / LINE_HEIGHT); row <= lastRow; row++) {
      for (let column = Math.max(0, Math.floor((x - brush.radiusX) / cellWidth)); column <= lastColumn; column++) {
        const distance = Math.hypot(
          (column * cellWidth + cellWidth / 2 - x) / brush.radiusX,
          (row * LINE_HEIGHT + LINE_HEIGHT / 2 - pageY) / brush.radiusY,
        );
        if (distance >= 1) continue;
        const key = row * MAX_COLUMNS + column;
        let cell = cells.get(key);
        if (!cell) {
          cell = { row, column, value: 0, source, dark };
          cells.set(key, cell);
        } else if (cell.value < 0.05) {
          cell.source = source;
          cell.dark = dark;
        }
        cell.value = Math.min(brush.limit, cell.value + (1 - distance) ** 2 * brush.strength);
      }
    }
  };

  const drawCell = (cell: Cell, y: number): void => {
    const { source, value } = cell;
    const line = Math.max(0, cell.row - source.row);
    const offset = cell.column - source.column;
    const block = Math.max(0, Math.floor(offset / LINE_WIDTH));
    const column = ((offset % LINE_WIDTH) + LINE_WIDTH) % LINE_WIDTH;
    const [character, weight] = hexdumpGlyph(source.bytes, line * source.blocks + block, column);
    const x = cell.column * cellWidth;

    if (source.photo) {
      const { luminance, columns, rows } = source.photo;
      const photoRow = cell.row - source.row;
      const inside = offset >= 0 && photoRow >= 0 && offset < columns && photoRow < rows;
      const light = (inside ? luminance?.[photoRow * columns + offset] : undefined) ?? 0.5;
      context.fillStyle = `rgba(10,10,10,${(value * 0.5).toFixed(3)})`;
      context.fillRect(x, y - LINE_HEIGHT / 2, cellWidth + 0.5, LINE_HEIGHT);
      context.fillStyle = `rgba(244,243,239,${Math.min(1, value * weight * (0.3 + 0.9 * light)).toFixed(3)})`;
    } else {
      const alpha = Math.min(1, value * weight);
      context.fillStyle = cell.dark
        ? `rgba(244,243,239,${(alpha * 0.62).toFixed(3)})`
        : `rgba(10,10,10,${(alpha * 0.44).toFixed(3)})`;
    }
    if (weight && character !== " ") context.fillText(character, x, y);
  };

  const draw = (): void => {
    frame = 0;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, width, height);
    context.font = FONT;
    context.textBaseline = "middle";
    for (const [key, cell] of cells) {
      cell.value *= FADE;
      if (cell.value < 0.02) {
        cells.delete(key);
        continue;
      }
      const y = cell.row * LINE_HEIGHT + LINE_HEIGHT / 2 - window.scrollY;
      if (y >= -LINE_HEIGHT && y <= height + LINE_HEIGHT) drawCell(cell, y);
    }
    if (cells.size) schedule();
  };

  const schedule = (): void => {
    if (!frame) frame = requestAnimationFrame(draw);
  };

  const onMove = (event: PointerEvent): void => {
    if (event.pointerType !== "mouse" || !(event.target instanceof Element)) return;
    const { target, clientX: x, clientY: y } = event;
    const textElement = target.closest(TEXT);
    const text = textElement && (textElement.textContent ?? "").trim().length > 2 ? textElement : null;
    const host = text ? null : target.closest(PHOTO);
    const area = target.closest("section, header, footer, main") ?? document.body;
    const source = host ? photoSource(host) : textSource(text ?? area);
    const brush = text ? TEXT_BRUSH : host ? PHOTO_BRUSH : AREA_BRUSH;
    const dark = target.closest(DARK) !== null;

    const from = last ?? { x, y };
    const steps = Math.max(1, Math.ceil(Math.hypot(x - from.x, y - from.y) / 16));
    for (let step = 1; step <= steps; step++) {
      stamp(from.x + ((x - from.x) * step) / steps, from.y + ((y - from.y) * step) / steps, source, dark, brush);
    }
    last = { x, y };
    schedule();
  };

  resize();
  window.addEventListener("resize", resize);
  window.addEventListener("scroll", () => cells.size && schedule(), { passive: true });
  window.addEventListener("pointermove", onMove, { passive: true });
  document.addEventListener("pointerleave", () => {
    last = null;
  });
}
