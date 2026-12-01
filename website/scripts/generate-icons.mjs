// Renders src/app/icon.svg into the PNG icons. Run: node scripts/generate-icons.mjs
import sharp from "sharp";
import { readFileSync, mkdirSync } from "node:fs";

const svg = readFileSync("src/app/icon.svg");
mkdirSync("public/icons", { recursive: true });
const png = (size) => sharp(svg, { density: 384 }).resize(size, size).png();

await png(192).toFile("public/icons/icon-192x192.png");
await png(512).toFile("public/icons/icon-512x512.png");
await png(180).toFile("src/app/apple-icon.png");
// Maskable: artwork at 80% on a full-bleed background so the safe zone keeps it intact.
await sharp({
    create: { width: 512, height: 512, channels: 4, background: "#18181b" },
})
    .composite([{ input: await png(410).toBuffer(), gravity: "center" }])
    .png()
    .toFile("public/icons/icon-maskable-512x512.png");
console.log("icons written");
