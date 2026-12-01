# YUZU — Higgsfield generation runbook

Exact commands for the assets the site is waiting on. Run top to bottom.
CLI: `export PATH="/f/.npm-global:$PATH"` (Windows: `set PATH=F:\.npm-global;%PATH%`).

Plan budget: **GENJUTSU ×1** (hero) · **MAGI-2 ×2** (360 turntable + look loop).
Images: `nano_banana_flash` (2 cr) unless a shot needs `gpt_image_2_6` (7 cr).

---

## 1. Hero video — GENJUTSU (motion control, 1 video)

Genjutsu needs one reference image + exactly one reference video. Use the product
still as the image and a slow camera-orbit clip as the motion source.

```bash
higgsfield generate create hf_mult_motion_control \
  --image public/media/hero-start.jpg \
  --video-references ./refs/slow-orbit-5s.mp4 \
  --prompt "slow push-in on a floating forest-green hoodie, soft studio light, fabric drifting gently, cinematic product film, no text" \
  --resolution 720p --wait --wait-timeout 30m
```

No orbit clip at hand? Use MAGI-2 image-to-video instead (same 1080p, no reference video):

```bash
higgsfield generate create magi_2 \
  --start-image public/media/hero-start.jpg \
  --prompt "slow cinematic push-in on a floating forest-green hoodie against warm sand backdrop, soft daylight, fabric rippling gently, shallow depth of field, 24fps product film" \
  --aspect_ratio 16:9 --duration 5 --resolution 1080p --generate_audio false \
  --wait --wait-timeout 30m
```

Save the result to `public/media/hero.mp4` and set `sections[s-hero].data.video = "/media/hero.mp4"`.
The hero already handles the poster, autoplay/muted/loop/playsInline and reduced-motion.

---

## 2. 360° turntable — MAGI-2 (start + end frame, 1 video)

Produces the spin sequence the PDP viewer needs. Export 24 frames from the video:

```bash
# 1) generate the rotation
higgsfield generate create magi_2 \
  --start-image public/media/products/grove-hoodie.webp \
  --end-image public/media/products/grove-hoodie.webp \
  --prompt "the hoodie rotates a full 360 degrees on a turntable, seamless loop, locked camera, flat white studio background, even lighting, product photography" \
  --aspect_ratio 4:5 --duration 5 --resolution 1080p --generate_audio false \
  --wait --wait-timeout 30m

# 2) extract 24 frames (ffmpeg) -> public/media/spin/grove-hoodie/
mkdir -p public/media/spin/grove-hoodie
ffmpeg -i grove-hoodie-360.mp4 -vf "fps=24/5,crop=iw:ih" -q:v 3 public/media/spin/grove-hoodie/frame-%02d.webp
```

Then point the product at them in `src/lib/content/seed.ts`:

```ts
spin: Array.from({ length: 24 }, (_, i) =>
  `/media/spin/grove-hoodie/frame-${String(i + 1).padStart(2, "0")}.webp`),
```

`Spin360` switches from the tilt fallback to real frame rotation automatically
once `frames.length > 2` — no component change needed.

---

## 3. Look loop — MAGI-2 (1 video)

```bash
higgsfield generate create magi_2 \
  --start-image public/media/looks/look-1.webp \
  --prompt "slow orbit around a model in an oversized forest hoodie and sand cargo trousers, seamless studio backdrop, editorial streetwear film, subtle motion only" \
  --aspect_ratio 3:4 --duration 5 --resolution 1080p --generate_audio false \
  --wait --wait-timeout 30m
```

---

## Check before spending

```bash
higgsfield account status          # credits + plan
higgsfield generate cost magi_2 --prompt "x" --duration 5   # 12.5 credits
```

## Fallbacks if the trial is exhausted

| Need | Model | Notes |
|---|---|---|
| Cheapest video | `kling3_0_turbo` | Kling 3.0 Turbo, short clips |
| Cheapest video | `veo3_1_lite` | Veo 3.1 Lite |
| Image only | `nano_banana_flash` | 2 credits |
| Image, cheapest | `z_image` | drafts |
