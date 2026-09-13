// Regenerates the chrt app mark: SVG sources + rasterized favicon/PWA icons.
// The mark is the [chrt] bracket lockup in the light-mode (paper) palette.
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
// Light-mode (paper) palette — mirrors [data-theme="paper"] in globals.css.
const PAGE = "#e8e8e8";
const INK = "#2e2e2e";

// The [chrt] lockup, drawn in a 512 design space. `scale` shrinks the whole
// lockup toward the center to keep the maskable icon inside the safe zone.
function lockup({ scale = 1 } = {}) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <rect width="512" height="512" fill="${PAGE}"/>
  <g transform="translate(256 256) scale(${scale}) translate(-256 -256)">
    <g fill="none" stroke="${INK}" stroke-width="16" stroke-linecap="square" stroke-linejoin="miter" shape-rendering="geometricPrecision">
      <path d="M124 172 L84 172 L84 340 L124 340"/>
      <path d="M388 172 L428 172 L428 340 L388 340"/>
    </g>
    <text x="256" y="256" fill="${INK}" font-family="${FONT}" font-weight="700" font-size="132" letter-spacing="-4.6" text-anchor="middle" dominant-baseline="central">chrt</text>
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
