# YUZU — streetwear unisex store

Full plan: `docs/PLAN.md` · asset prompts: `docs/PROMPTS.md`. Work one phase per session; each phase ends with a review gate.

## Stack
Next.js 15 App Router + TS (`src/`), Tailwind v4, motion + gsap + lenis, @react-three/fiber + drei, next-intl (ar RTL / en), Supabase (Postgres/Auth/Storage/RLS), Vercel.

## Rules
- **Everything editable from the dashboard**: no hardcoded copy, images, colors, section order, links, prices. Content comes from Supabase (`site_settings`, `sections`, etc.).
- Prices, stock, discounts, payments computed **server-side only**.
- Colors: forest `#1F3D2B`, sand `#E8DCC4`, purple `#885CF6` = **≤10%**, only alerts / sold out / live drops.
- No AI-template look: no random gradients, emoji icons, default shadcn cards. Use tokens in `globals.css`.
- Perf: LCP < 2.5s, CLS 0, 3D lazy + fallback on weak devices, respect `prefers-reduced-motion`, `100dvh` + safe-area on iOS.
- Test viewports: 360/390/430/768/1024/1440/1920.

## Windows env
C: drive is full. Before npm: `export npm_config_cache=f:/.npm-cache TEMP=f:/.tmp TMP=f:/.tmp`. Python = `py`.
Higgsfield CLI: `export PATH="/f/.npm-global:$PATH"` then `higgsfield ...` (workspace Private selected). Cost: nano_banana_2=2cr, gpt_image_2=7cr/image.
