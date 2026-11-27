# Prompts — توليد الأصول وتصميم الأقسام

> البراند: **YUZU** — streetwear شبابي unisex.
> `[PALETTE]` = forest green #1F3D2B, sand beige #E8DCC4 (accent electric purple #885CF6 قليل جداً).
> `[MODEL]` = نبدّل بين: young Egyptian woman, early 20s, curly dark hair / young man, early 20s, short fade / tall woman with hijab styled streetwear / young man with braids / androgynous model with buzz cut — نفس الإضاءة والكادر لكل الموديلز عشان الكاروسيل يبان متسق.
> استبدل `[PRODUCT]`. الـ prompts مكتوبة بالإنجليزي عشان أدوات التوليد بتشتغل بيه أحسن.

## أ) صور ومحتوى (Higgsfield / GPT Image / Nano Banana)

**1. موديل Try the Look (خلفية شفافة ومتسقة)**
```
Full-body studio photo of [MODEL] wearing [PRODUCT] in its exact real colors, standing relaxed, hands in pockets,
front-facing, seamless pure white background, soft diffused key light from top-left,
subtle contact shadow under feet, 85mm lens, f/8, true-to-life fabric texture,
editorial fashion catalog, consistent framing head-to-toe, no text, no logo.
```

**2. منتج طاير (Floating product) لـ Rail المنتجات**
```
[PRODUCT] floating mid-air, slight 3/4 rotation, invisible mannequin (ghost mannequin),
pale cool-grey seamless backdrop [PALETTE], soft volumetric light, crisp stitching detail,
high-end e-commerce product shot, centered, generous negative space on left for headline.
```

**3. Flat lay لطقم كامل**
```
Top-down flat lay of a complete outfit: [ITEMS], neatly arranged on textured linen,
natural window light, muted [PALETTE] tones, editorial magazine styling, no props clutter.
```

## ب) فيديو الهيرو (Seedance / Veo)

**4. لوب سينمائي للهيرو**
```
Slow cinematic dolly-in on a group of three Gen-Z models (mixed gender) wearing [PRODUCT] in an empty concrete gallery,
golden-hour light through tall windows, fabric moving gently in a soft breeze,
shallow depth of field, 24fps film grain, muted [PALETTE] grade, seamless 6-second loop,
no camera shake, no text.
```

**5. انتقال من منتج لموديل**
```
The [PRODUCT] on a ghost mannequin rotates 180 degrees and smoothly morphs into a model
wearing it on a white studio background, continuous single shot, soft studio lighting, 5s.
```

## ج) 3D (Higgsfield 3D → GLB)

**6. موديل ثلاثي الأبعاد للمنتج**
```
Clean 3D model of [PRODUCT], realistic fabric folds, PBR materials, neutral pose,
watertight mesh, centered origin, game-ready topology under 50k triangles.
```
بعد التوليد: `gltf-transform optimize in.glb out.glb --compress draco --texture-compress webp`

## د) Briefs تصميم الأقسام (بتتسلملي وقت التنفيذ)

**7. الهيرو**
```
Full-viewport hero. Oversized display headline (clamp 64–180px) split across 2 lines,
letters reveal with staggered mask on load. Background: looping hero video (prompt 4),
3D product (prompt 6) overlapping the headline and reacting to cursor/gyroscope tilt.
One primary CTA. Mobile: video poster first, 3D disabled under 4GB RAM.
```

**8. Try the Look**
```
Horizontal carousel of 6 full-body models (prompt 1). Center model in focus, side models
blurred and scaled 0.85. Pulsing hotspots on garments open the item in a right panel
(name, price, add). Bottom bar: "Complete the look" bundle price with discount.
Drag/swipe on mobile; panel becomes bottom sheet.
```

**9. Product Rail (زي Jacket Try-On)**
```
Pinned section: product name + price + Shop Now on left; floating products (prompt 2)
slide in horizontally on scroll, active one scales up, next ones peek from the right.
Mini sticky add-to-cart bar at the bottom. Progress dots.
```

**10. صفحة المنتج**
```
Shared-element transition from card image to gallery. Gallery: vertical scroll on desktop,
swipe on mobile, tap for 360/3D viewer. Right column sticky: title, price, color swatches,
size pills with stock state, size guide link, Add to Bag (spring feedback), delivery ETA
by governorate. Below: Complete the look, details accordion, reviews.
```
