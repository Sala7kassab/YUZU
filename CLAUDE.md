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

## P2 requirements (from P1 review)
- **Buttons, not text links**: every CTA/nav action is a shaped, animated button (hover/press/focus states), not plain text.
- **Content-proof motion**: animations and 3D bind to stable ids (`product.id` / `slug`, `section.id`) — editing name, price, image or order in the dashboard must never reset or break its animation or 3D. Never key on content values, never hardcode per-product visuals.
- **3D + motion, bolder**: spring physics, scroll-linked transitions, shared-element card→product; still 60fps, lazy, `prefers-reduced-motion` fallback.
- **360° product**: drag/touch rotation on the product page (frame sequence or 3D), with static-image fallback.

## P3 database
- Apply the schema with `supabase link --project-ref <ref> && supabase db push` (or paste `supabase/migrations/0001_init.sql` into the Supabase SQL editor). It is idempotent.
- Reads go through the anon key in `src/lib/supabase/server.ts`; with no env configured, or an empty table, `src/lib/content/seed.ts` is the catalog.
- Checkout calls `place_order(customer, items)` with the anon key — it recomputes prices/stock/shipping/totals server-side, so never insert into `orders` from the client.
- Money rules exist twice and must stay identical: `src/lib/pricing.ts` and `place_order()`. Free shipping at ≥ 2000 EGP else 60 (0 for a zero subtotal), 1–20 units per line, max 40 lines, discount 0, integer EGP.
- Catalog tables are anon-readable only. `orders` / `order_items` have RLS on, no policies, and no grants to anon/authenticated; the RPC is the only writer.

## Windows env
C: drive is full. Before npm: `export npm_config_cache=f:/.npm-cache TEMP=f:/.tmp TMP=f:/.tmp`. Python = `py`.
Higgsfield CLI: `export PATH="/f/.npm-global:$PATH"` then `higgsfield ...` (workspace Private selected). Cost: nano_banana_2=2cr, gpt_image_2=7cr/image.
