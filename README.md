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

To test order placement, apply the [migrations](supabase/migrations) in order to a development Supabase project, configure the Supabase variables in `.env.local` using [.env.example](.env.example), and restart the dev server. Checkout reports a configuration error when the database is unavailable.

## Add a product

Apply migrations 0001–0004 in order to a development Supabase project. For a project already on 0001, review and apply 0002 through 0004 in order. This replaces the order function. Compare any custom changes first. Set the public URL and anon key **before building** for the correct image host.

Use the Supabase table editor as an authorized operator or adapt [this transactional SQL example](docs/add-product.sql). It rolls back by default. Supply a unique ID (up to 64 characters), a unique URL slug such as cotton-tee, bilingual text, whole EGP price, stock, tops or bottoms, and images under /media/ or your project's public Supabase Storage. Use distinct trimmed sizes of 1–16 characters, or an empty array for one-size products. Stock is shared unless size_stock is set. Keep catalog writes restricted to operators.

Check both /en/shop and /ar/shop and open the product in each language. Featured home sections use explicit product IDs. Edit the relevant grid or rail in sections to feature the new SKU. Empty product tables remain empty. Without Supabase configuration the storefront uses demo content.

## Regression checks

Run Node 24 for the TypeScript tests. Run `node --test tests/*.test.mjs`, `npm run lint` and `npm run build`. Check an item with two sizes, reload the page and confirm both sizes at checkout. Test the migration in staging before production.

### Catalog editor and variant inventory

Use /en/catalog/new or /ar/catalog/new on a configured Supabase deployment. Apply migrations in order on staging first. 0003 replaces the checkout RPC and adds optional size_stock. 0004 requires Supabase Auth and permits insert only for an authenticated editor under the included RLS policies. Audit any extra INSERT or ALL policies on an existing project before granting INSERT. Use trusted Auth administration to assign the app_metadata field yuzu_catalog the value editor only to the designated operator. Never authorize via user_metadata. Sign in again after a role change.

Enter inventory as M:3, L:2, XL:0. Use an existing /media/ path or a public Supabase Storage URL from the configured project. The form inserts a new product immediately. It does not upload files or update existing products. For older rows set size_stock to a JSON object with exactly the listed sizes and nonnegative integer values only after a physical count. The trigger maintains total stock. NULL keeps the existing shared quantity. Use staging to test with ten concurrent one-unit orders against three M and two L units. Expect three successes, seven insufficient_stock responses and two L left.
