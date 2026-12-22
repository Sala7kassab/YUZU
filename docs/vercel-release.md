# YUZU mobile release

The complete storefront and admin source is held by Vercel. This repository branch contains a partial storefront and the release patch only. Avoid deploying the branch directly. Recover the full project before switching to Git deployments.

- Previous production and rollback point: dpl_E5NeccmRKxS9aHmyQ2EtyztXXfz1
- Tested preview: dpl_7uu6r3tJnWhroydB3JHggk84tcVq
- Production build requested: dpl_3aR9pS9QYvh87CKF1PhowngYU5fw

To reproduce, redeploy the previous production ID on Vercel with a per-deployment buildCommand override. Use the exact pinned script below. The override is essential until the changes are incorporated in the full source. Never apply it twice to the same working directory.

```sh
curl -fsSL https://raw.githubusercontent.com/Sala7kassab/YUZU/498b1e98de4a2b568ece46cec64557c88e2e291f/scripts/yuzu-live.cjs -o /tmp/yuzu-live.cjs && node /tmp/yuzu-live.cjs && npm run build
```

Preview first. Confirm YUZU-mobile-verified in build output and check /en, /ar, /admin/login, /en/shop and /en/checkout. Check footer width at 320, 360, 390, 768 and 1440 px. A past or missing drop deadline should hide its entire badge. No database migration required. For rollback use the previous production deployment in Vercel.
