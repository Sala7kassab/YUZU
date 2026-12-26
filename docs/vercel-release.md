# YUZU production runbook

GitHub contains a partial storefront. Do not connect automatic production deployment to this repository. The full admin and checkout sources are in the Vercel deployment. Until the original full sources have been restored, use redeploy of the full snapshot with both overrides, first targeting preview, then production after checking /en, /ar, /admin/login, /en/shop and /en/checkout. The patch runs once on the clean snapshot, never on previously patched build output. Keep the pinned commit immutable.

- Full source snapshot and rollback point dpl_8ZNuqcmt68YpYkkEFDBWyVTJvrVg
- Preview dpl_GXLjfyd92oZAgda4uP1g88mq4vDP
- Production dpl_7bSkwMB3QjcSEoGZDfcjtx2CZzJM

Install command
```sh
for f in package.json package-lock.json;do curl -fsSL https://raw.githubusercontent.com/Sala7kassab/YUZU/518f88aaaf7d629edf789f5ff1b8f0fb91a29de4/$f -o "$f" || exit 1;done; npm ci --no-fund --no-audit
```
Build command
```sh
for f in yuzu-price.cjs yuzu-security.cjs;do curl -fsSL https://raw.githubusercontent.com/Sala7kassab/YUZU/518f88aaaf7d629edf789f5ff1b8f0fb91a29de4/scripts/$f -o "$f" || exit 1;done; node yuzu-security.cjs && npm run build
```
The security script includes the prior mobile, colour and optional price fixes. Recheck the security headers and sign-in page on the public alias. A successful sign-in page does not constitute an authenticated workflow test.
