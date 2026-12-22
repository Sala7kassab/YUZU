// Run against a local server using the default expired sample drop.
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({executablePath: process.env.CHROME_PATH});
try {
  for (const locale of ["en", "ar"]) {
    const page = await browser.newPage({viewport:{width:320,height:800},isMobile:true});
    await page.goto((process.env.TEST_URL || "http://localhost:3045")+"/"+locale);
    await page.locator("#top h1").waitFor();
    await page.evaluate(() => document.fonts.ready);
    for (const width of [320,360,390,768,1440]) {
      await page.setViewportSize({width,height:800});
      await page.waitForTimeout(300);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width,locale+" "+width);
    }
    assert.equal(await page.locator("#top").getByText("00:00:00").count(),0);
    await page.close();
  }
} finally { await browser.close(); }
