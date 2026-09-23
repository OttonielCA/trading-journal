// Regenerates the chrt app mark: SVG sources + rasterized favicon/PWA icons.
// The mark is the Instrument Serif `chrt` wordmark between the font's own `[`
// and `]` glyphs — the same brackets used everywhere in the UI (see
// components/Brackets.tsx) — in the light-mode (paper) palette. Glyphs are
// converted to SVG paths at build time (scripts/assets/InstrumentSerif-Regular.ttf,
// OFL), so the standalone SVG carries no font dependency and rasterizes
// identically.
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

// Word size on the 512 canvas; brackets render at the UI's 1.12em.
const FONT_SIZE = 128;
const BRACKET_SCALE = 1.12;

// The lockup, centered in a 512 design space. `scale` shrinks the whole lockup
// toward the center to keep the maskable icon inside the safe zone.
//
// Each glyph path is built at the origin and then positioned with an SVG
// transform: opentype.js mis-serializes a path whose first glyph starts at a
// non-zero x (it emits a NaN control point), so we keep the paths at 0 and let
// the transform do the horizontal placement.
function lockup({ scale = 1 } = {}) {
  const wordScale = FONT_SIZE / font.unitsPerEm;
  const bracketSize = FONT_SIZE * BRACKET_SCALE;
  const bracketScale = bracketSize / font.unitsPerEm;

  const word = new opentype.Path();
  let x = 0;
  for (const ch of "chrt") {
    const glyph = font.charToGlyph(ch);
    word.extend(glyph.getPath(x, 0, FONT_SIZE));
    x += glyph.advanceWidth * wordScale;
  }
  const wordAdvance = x;

  const lb = font.charToGlyph("[");
  const rb = font.charToGlyph("]");
  const leftBracket = lb.getPath(0, 0, bracketSize);
  const rightBracket = rb.getPath(0, 0, bracketSize);

  const wordX = lb.advanceWidth * bracketScale;
  const rightX = wordX + wordAdvance;

  const wb = word.getBoundingBox();
  const lbb = leftBracket.getBoundingBox();
  const rbb = rightBracket.getBoundingBox();
  const x1 = Math.min(lbb.x1, wb.x1 + wordX, rbb.x1 + rightX);
  const x2 = Math.max(lbb.x2, wb.x2 + wordX, rbb.x2 + rightX);
  const y1 = Math.min(lbb.y1, wb.y1, rbb.y1);
  const y2 = Math.max(lbb.y2, wb.y2, rbb.y2);
  const dx = 256 - (x1 + x2) / 2;
  const dy = 256 - (y1 + y2) / 2;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <rect width="512" height="512" fill="${PAGE}"/>
  <g transform="translate(256 256) scale(${scale}) translate(-256 -256)">
    <g transform="translate(${dx.toFixed(2)} ${dy.toFixed(2)})">
      <g transform="translate(0 0)"><path d="${leftBracket.toPathData(2)}" fill="${DIM}"/></g>
      <g transform="translate(${wordX.toFixed(2)} 0)"><path d="${word.toPathData(2)}" fill="${INK}"/></g>
      <g transform="translate(${rightX.toFixed(2)} 0)"><path d="${rightBracket.toPathData(2)}" fill="${DIM}"/></g>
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
