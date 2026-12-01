// Screenshot helper using the system Edge (no browser download).
// Usage: node scripts/shoot.mjs <url> <out.png> [width] [height] [full:0|1] [waitMs] [reduce:oa|reduce]
import { chromium } from "playwright-core";

const [url, out, w = "1440", h = "1000", full = "0", wait = "4000", motion = "no-preference"] = process.argv.slice(2);
const EDGE = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";

const browser = await chromium.launch({ executablePath: EDGE, headless: true, args: ["--no-first-run", "--hide-scrollbars"] });
try {
  const ctx = await browser.newContext({
    viewport: { width: +w, height: +h },
    deviceScaleFactor: 1,
    reducedMotion: motion === "reduce" ? "reduce" : "no-preference",
  });
  const page = await ctx.newPage();
  await page.goto(url, { waitUntil: "load", timeout: 60000 });
  await page.waitForTimeout(+wait);

  if (full === "1") {
    await page.evaluate(async () => {
      const step = window.innerHeight * 0.8;
      for (let y = 0; y < document.body.scrollHeight; y += step) {
        window.scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 150));
      }
      window.scrollTo(0, 0);
      await new Promise((r) => setTimeout(r, 500));
    });
    await page.waitForTimeout(700);
  }

  const hidden = await page.evaluate(() => {
    const out = [];
    for (const el of document.querySelectorAll("main *")) {
      const s = getComputedStyle(el);
      const text = (el.textContent || "").trim();
      if (!text || el.children.length > 0) continue;
      if (parseFloat(s.opacity) === 0) out.push({ tag: el.tagName, text: text.slice(0, 48) });
    }
    return out.slice(0, 12);
  });
  console.log("hidden-text:", JSON.stringify(hidden));

  await page.screenshot({ path: out, fullPage: full === "1" });
  console.log("saved", out);
} finally {
  await browser.close();
}
