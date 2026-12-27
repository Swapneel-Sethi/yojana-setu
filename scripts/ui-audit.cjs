/* eslint-disable @typescript-eslint/no-require-imports */
const { chromium } = require("playwright");
const path = require("path");
(async () => {
  const base = "https://yojana-setu-ebon.vercel.app";
  const out = path.join(__dirname, "..", "docs", "recording");
  const b = await chromium.launch({ headless: true });
  for (const [name, width, height] of [["desktop", 1440, 900], ["laptop", 1280, 800], ["tablet", 1024, 768], ["mobile", 390, 844]]) {
    const c = await b.newContext({ viewport: { width, height } });
    const p = await c.newPage();
    await p.goto(`${base}/?norun`, { waitUntil: "domcontentloaded" });
    await p.waitForTimeout(600);
    const metrics = await p.evaluate(() => ({
      overflowX: document.documentElement.scrollWidth > window.innerWidth + 1,
      height: document.documentElement.scrollHeight,
      h1: getComputedStyle(document.querySelector("h1")).fontSize,
      fontFamily: getComputedStyle(document.querySelector("h1")).fontFamily,
    }));
    console.log(name, JSON.stringify(metrics));
    await p.screenshot({ path: path.join(out, `audit2-${name}-hero.png`) });
    await p.locator('button:has-text("Ramesh, 42")').click();
    await p
      .locator('section[aria-label="Agent execution console"]')
      .getByText("Action plan ready", { exact: true })
      .waitFor({ timeout: 70000 });
    await p.waitForTimeout(600);
    for (const section of ["workspace", "method", "catalogue"]) {
      await p.evaluate((id) => document.getElementById(id).scrollIntoView({ block: "start" }), section);
      await p.waitForTimeout(450);
      await p.screenshot({ path: path.join(out, `audit2-${name}-${section}.png`) });
    }
    await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await p.waitForTimeout(450);
    await p.screenshot({ path: path.join(out, `audit2-${name}-footer.png`) });
    await c.close();
  }
  await b.close();
})();
