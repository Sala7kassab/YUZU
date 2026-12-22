# Storefront patch only

Production on yuzu-opal-one.vercel.app includes src/app/admin and a separate checkout with promo and payment arguments. This GitHub snapshot lacks those routes. Recover the full production source before deployment. Do not replace the live database functions with this snapshot's migrations.

Port the narrow footer rules in globals.css and the expiry handling and contrast changes in Hero.tsx to the full version. Check a future drop and expiry, both locales, bag, checkout and admin in isolated staging.

Local smoke test with sample data and an expired countdown
```sh
npm ci
npm run dev -- -p 3045
# Second terminal
CHROME_PATH=/usr/bin/chromium node tests/mobile.mjs
```
