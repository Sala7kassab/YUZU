// Cut the beige studio backdrop out of the floating hoodie -> transparent webp.
import sharp from "sharp";
const src = "f:/yuzu-originals/product-hoodie.png";
const { data, info } = await sharp(src).resize({ width: 1200 }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
// sample backdrop colour from the corners
const px = (x, y) => { const i = (y * info.width + x) * 4; return [data[i], data[i + 1], data[i + 2]]; };
const corners = [px(5, 5), px(info.width - 6, 5), px(5, info.height - 6), px(info.width - 6, info.height - 6)];
for (let i = 0; i < data.length; i += 4) {
  const r = data[i], g = data[i + 1], b = data[i + 2];
  // distance to the nearest backdrop sample; backdrop is warm/light, garment is dark green
  const d = Math.min(...corners.map(([cr, cg, cb]) => Math.hypot(r - cr, g - cg, b - cb)));
  const warm = r - g; // backdrop has r > g; green fabric has g >= r
  let a = (d - 28) / 40; // soft edge
  if (warm > 6 && r > 120) a = Math.min(a, (d - 40) / 40);
  data[i + 3] = Math.round(255 * Math.max(0, Math.min(1, a)));
}
await sharp(data, { raw: info }).trim().webp({ quality: 86, alphaQuality: 90 }).toFile("public/media/looks/product-hoodie-cut.webp");
console.log("ok");
