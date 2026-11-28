// Builds web images from Higgsfield originals: looks (webp) + per-product crops.
import sharp from "sharp";
const L = "public/media/looks/";
const crops = {
  "grove-hoodie":  ["look-1", 458, 300, 860, 1075],
  "dune-cargo":    ["look-1", 482, 1180, 920, 1150],
  "base-tee":      ["look-2", 486, 380, 860, 1075],
  "field-cargo":   ["look-2", 436, 1080, 920, 1150],
  "drift-zip":     ["look-3", 420, 460, 960, 1200],
  "canopy-crew":   ["look-4", 450, 400, 900, 1125],
  "wash-01-denim": ["look-4", 465, 1200, 880, 1100],
};
for (const n of ["look-1", "look-2", "look-3", "look-4", "product-hoodie"])
  await sharp(L + n + ".png").resize({ width: 1200 }).webp({ quality: 84 }).toFile(L + n + ".webp");
for (const [name, [src, left, top, width, height]] of Object.entries(crops))
  await sharp(L + src + ".png").extract({ left, top, width, height }).resize({ width: 900 }).webp({ quality: 84 }).toFile(`public/media/products/${name}.webp`);
console.log("ok");
