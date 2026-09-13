// Regenerates the chrt app mark: SVG sources + rasterized favicon/PWA icons.
// Usage: node scripts/brand-icons.mjs
import sharp from "sharp";
import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const pub = path.join(root, "public");
const brandDir = path.join(pub, "brand");
const appDir = path.join(root, "app");

const FONT = "'Helvetica Neue','Helvetica','Arial',sans-serif";
const INK = "#e8e8e8";
const PAGE = "#1e1e1e";

function mark({ size, inset, fontSize, border = 6 }) {
  const mid = size / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <rect width="${size}" height="${size}" fill="${PAGE}"/>
  <rect x="${inset}" y="${inset}" width="${size - 2 * inset}" height="${size - 2 * inset}" fill="none" stroke="${INK}" stroke-width="${border}"/>
  <text x="${mid}" y="${mid}" fill="${INK}" font-family="${FONT}" font-weight="700" font-size="${fontSize}" letter-spacing="-4" text-anchor="middle" dominant-baseline="central">chrt</text>
</svg>`;
}

const regular = mark({ size: 512, inset: 26, fontSize: 172 });
const maskable = mark({ size: 512, inset: 116, fontSize: 120 });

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
