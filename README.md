# YUZU

An Arabic and English streetwear store built with **Next.js, React, TypeScript and Supabase**. Shoppers can browse the collection, select a size, review their bag and place a cash-on-delivery order.

## How checkout works

The browser sends product IDs, sizes, quantities and delivery details. The server validates the request with Zod and recalculates totals from the catalog. The database checks stock when it records the order. If an item sells out, checkout returns a message in the shopper’s language.

- [Checkout action](src/app/actions/place-order.ts) handles validation, order submission and localized errors.
- [Pricing logic](src/lib/pricing.ts) defines cart limits and calculates totals.
- [Database migration](supabase/migrations/0001_init.sql) defines the tables and the `place_order` function.
- [Locale layout](src/app/%5Blocale%5D/layout.tsx) switches text direction for Arabic and English.

## Run locally

Use Node.js 20 or later. From the repository root, run

```sh
npm ci
npm run dev
```

Open [English](http://localhost:3000/en) or [Arabic](http://localhost:3000/ar). You can explore the storefront with the [sample catalog](src/lib/content/seed.ts) before connecting a database.

To test order placement, apply the [initial migration](supabase/migrations/0001_init.sql) to a development Supabase project, configure the Supabase variables in `.env.local` using [.env.example](.env.example), and restart the dev server. Checkout reports a configuration error when the database is unavailable.
