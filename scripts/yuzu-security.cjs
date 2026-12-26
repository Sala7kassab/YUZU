// Run once on clean full Vercel sources, after installing the secured lockfile.
const fs = require('node:fs');
const assert = require('node:assert/strict');
const config = 'next.config.ts';
const s = fs.readFileSync(config,'utf8');
assert.match(s,/async headers\(\)/);
assert.match(s,/headers: \[/);
assert.ok(!s.includes('Content-Security-Policy'));
fs.writeFileSync(config,s.replace('headers: [',`headers: [
          { key: "Content-Security-Policy", value: "object-src 'none'; base-uri 'self'; frame-ancestors 'self'" },`));
require('./yuzu-price.cjs');
