// Regenerates the chrt app mark: SVG sources + rasterized favicon/PWA icons.
// The mark is the Instrument Serif `chrt` wordmark between two hairline square
// brackets, in the light-mode (paper) palette. Glyphs are converted to SVG
// paths at build time (scripts/assets/InstrumentSerif-Regular.ttf, OFL), so the
// standalone SVG carries no font dependency and rasterizes identically.
// Usage: node scripts/brand-icons.mjs
import sharp from "sharp";
import opentype from "opentype.js";
import { readFileSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const pub = path.join(root, "public");
const brandDir = path.join(pub, "brand");
const appDir = path.join(root, "app");

const fontPath = path.join(root, "scripts", "assets", "InstrumentSerif-Regular.ttf");
const font = opentype.parse(readFileSync(fontPath).buffer);

// Light-mode (paper) palette — mirrors [data-theme="paper"] in globals.css.
const PAGE = "#e8e8e8";
const INK = "#2e2e2e";
const DIM = "#8a8a8a";

// Lockup geometry on the 512 canvas, matching components/Wordmark.tsx:
// bracket height 0.95em, width 0.3em, hairline stroke, 0.03em inner gaps.
const FONT_SIZE = 128;
const GAP = Math.round(0.03 * FONT_SIZE);
const BRACKET_W = Math.round(0.3 * FONT_SIZE);
const BRACKET_H = Math.round(0.95 * FONT_SIZE);
const STROKE = Math.max(1, Math.round(0.03 * FONT_SIZE));

// Lay the word out glyph by glyph (no kerning, no ligatures) and return one
// path plus its bounding box.
function wordPath() {
  const scale = FONT_SIZE / font.unitsPerEm;
  const combined = new opentype.Path();
  let x = 0;
  for (const ch of "chrt") {
    const glyph = font.charToGlyph(ch);
    combined.extend(glyph.getPath(x, 0, FONT_SIZE));
    x += glyph.advanceWidth * scale;
  }
  return combined;
}

// The lockup, drawn in a 512 design space. `scale` shrinks the whole lockup
// toward the center to keep the maskable icon inside the safe zone.
function lockup({ scale = 1 } = {}) {
  const glyphs = wordPath();
  const bb = glyphs.getBoundingBox();
  const dx = 256 - (bb.x1 + bb.x2) / 2;
  const dy = 256 - (bb.y1 + bb.y2) / 2;

  const innerLeft = bb.x1 + dx - GAP;
  const innerRight = bb.x2 + dx + GAP;
  const leftOuter = innerLeft - BRACKET_W;
  const rightOuter = innerRight + BRACKET_W;
  const top = 256 - BRACKET_H / 2;
  const bottom = 256 + BRACKET_H / 2;

  const left = `M${innerLeft} ${top} H${leftOuter} V${bottom} H${innerLeft}`;
  const right = `M${innerRight} ${top} H${rightOuter} V${bottom} H${innerRight}`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <rect width="512" height="512" fill="${PAGE}"/>
  <g transform="translate(256 256) scale(${scale}) translate(-256 -256)">
    <g fill="none" stroke="${DIM}" stroke-width="${STROKE}" stroke-linecap="square" stroke-linejoin="miter" shape-rendering="geometricPrecision">
      <path d="${left}"/>
      <path d="${right}"/>
    </g>
    <g transform="translate(${dx.toFixed(2)} ${dy.toFixed(2)})">
      <path d="${glyphs.toPathData(2)}" fill="${INK}"/>
    </g>
  </g>
</svg>`;
}

const regular = lockup();
const maskable = lockup({ scale: 0.8 });

async function png(svg, size, out) {
  await sharp(Buffer.from(svg)).resize(size, size).png().toFile(out);
}

await mkdir(brandDir, { recursive: true });
await writeFile(path.join(brandDir, "chrt-mark.svg"), regular);
await writeFile(path.join(brandDir, "chrt-maskable.svg"), maskable);
await writeFile(path.join(appDir, "icon.svg"), regular);

await png(regular, 512, path.join(pub, "icon-512.png"));
await png(regular, 192, path.join(pub, "icon-192.png"));
await png(maskable, 512, path.join(pub, "icon-512-maskable.png"));
await png(regular, 180, path.join(appDir, "apple-icon.png"));

console.log("chrt icons written");
