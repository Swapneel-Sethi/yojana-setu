'use strict';
/* eslint-disable @typescript-eslint/no-require-imports */
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const BASE_URL = process.env.DEMO_BASE_URL || 'https://yojana-setu-ebon.vercel.app';
const OUT_DIR = path.join(__dirname, '..', 'docs', 'recording');
const SCENES = process.env.DEMO_SCENES
  ? process.env.DEMO_SCENES.split(',').map(Number)
  : [18, 34, 34, 34, 26];
const REHEARSE = process.argv.includes('--rehearse');

async function injectOverlays(page) {
  await page.evaluate(() => {
    if (document.getElementById('demo-cursor')) return;
    const cursor = document.createElement('div');
    cursor.id = 'demo-cursor';
    cursor.innerHTML = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M5 3L19 12L12 13L9 20L5 3Z" fill="white" stroke="black" stroke-width="1.5" stroke-linejoin="round"/></svg>`;
    cursor.style.cssText = 'position:fixed;z-index:999999;pointer-events:none;width:24px;height:24px;transition:left .1s,top .1s;filter:drop-shadow(1px 1px 2px rgba(0,0,0,.4));left:0;top:0';
    document.body.appendChild(cursor);
    document.addEventListener('mousemove', (e) => {
      cursor.style.left = e.clientX + 'px';
      cursor.style.top = e.clientY + 'px';
    });
    const bar = document.createElement('div');
    bar.id = 'demo-subtitle';
    bar.style.cssText = 'position:fixed;bottom:0;left:0;right:0;z-index:999998;text-align:center;padding:14px 28px;background:rgba(15,20,38,.88);color:#fff;font-family:Arial,sans-serif;font-size:19px;font-weight:600;letter-spacing:.2px;transition:opacity .3s;pointer-events:none;opacity:0';
    document.body.appendChild(bar);
  });
}

async function showSubtitle(page, text) {
  await page.evaluate((t) => {
    const bar = document.getElementById('demo-subtitle');
    if (!bar) return;
    bar.textContent = t;
    bar.style.opacity = t ? '1' : '0';
  }, text);
}

async function moveAndClick(page, selector, label, postDelay = 700) {
  const el = page.locator(selector).first();
  const visible = await el.isVisible().catch(() => false);
  if (!visible) {
    console.error(`WARNING: "${label}" not visible (${selector})`);
    return false;
  }
  await el.scrollIntoViewIfNeeded();
  await page.waitForTimeout(250);
  const box = await el.boundingBox();
  if (box) {
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 12 });
    await page.waitForTimeout(320);
  }
  await el.click();
  await page.waitForTimeout(postDelay);
  return true;
}

async function ensureVisible(page, selector, label) {
  const ok = await page.locator(selector).first().isVisible().catch(() => false);
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${label}: ${selector}`);
  return ok;
}

async function smoothScroll(page, top) {
  await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'smooth' }), top);
  await page.waitForTimeout(1200);
}

async function waitAgentDone(page) {
  await page.getByText('Action plan ready').first().waitFor({ timeout: 30000 });
  await page.waitForTimeout(600);
}

(async () => {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    recordVideo: REHEARSE ? undefined : { dir: OUT_DIR, size: { width: 1280, height: 720 } },
    acceptDownloads: true,
  });
  const page = await context.newPage();

  try {
    await page.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
    await injectOverlays(page);

    if (REHEARSE) {
      await page.getByText('Action plan ready').first().waitFor({ timeout: 30000 });
      const checks = [
        ['section[aria-label="Applicant profile"]', 'Profile panel'],
        ['section[aria-label="Agent execution console"]', 'Agent console'],
        ['section[aria-label="Matched schemes and action plan"]', 'Results panel'],
        ['button:has-text("Sunita, 34")', 'Sunita demo button'],
        ['summary:has-text("Inspect tool I/O")', 'Tool I/O details'],
        ['summary:has-text("Rule checks")', 'Rule checks details'],
        ['button:has-text("Download action pack")', 'Download pack button'],
        ['a:has-text("Official portal")', 'Official portal link'],
      ];
      let allOk = true;
      for (const [sel, label] of checks) {
        if (!(await ensureVisible(page, sel, label))) allOk = false;
      }
      if (!allOk) throw new Error('Rehearsal failed');
      console.log('REHEARSAL PASSED');
      await browser.close();
      return;
    }

    // Scene 1: problem + hero
    await showSubtitle(page, 'Eligible citizens miss welfare schemes every day');
    await page.mouse.move(640, 320, { steps: 10 });
    await page.waitForTimeout(SCENES[0] * 1000 - 800);

    // Scene 2: live agent trajectory
    await waitAgentDone(page);
    await smoothScroll(page, 420);
    await showSubtitle(page, 'Autonomous agent: discover, evaluate, verify');
    await moveAndClick(page, 'summary:has-text("Inspect tool I/O")', 'Inspect tool I/O', 600);
    await page.waitForTimeout(Math.max(0, SCENES[1] * 1000 - 3000));

    // Scene 3: grounded results + action pack
    await smoothScroll(page, 900);
    await showSubtitle(page, 'Ranked matches, rule checks, document checklist');
    await moveAndClick(page, 'summary:has-text("Rule checks")', 'Rule checks', 500);
    await moveAndClick(page, 'button:has-text("Download action pack")', 'Download action pack', 700);
    await page.waitForTimeout(Math.max(0, SCENES[2] * 1000 - 4000));

    // Scene 4: switch profile, agent re-plans
    await smoothScroll(page, 0);
    await showSubtitle(page, 'Switch citizen: agent re-plans autonomously');
    await moveAndClick(page, 'button:has-text("Sunita, 34")', 'Sunita demo', 600);
    await waitAgentDone(page);
    await smoothScroll(page, 460);
    await page.waitForTimeout(Math.max(0, SCENES[3] * 1000 - 4500));

    // Scene 5: verdict, citations, trust
    await smoothScroll(page, 740);
    await showSubtitle(page, 'Cited official sources. No sign-up. No invented rules.');
    await page.waitForTimeout(Math.max(0, SCENES[4] * 1000 - 1800));
    await showSubtitle(page, '');
  } catch (err) {
    console.error('DEMO ERROR:', err.message);
    process.exitCode = 1;
  } finally {
    await context.close();
    const video = page.video();
    if (video) {
      const src = await video.path();
      const dest = path.join(OUT_DIR, 'demo-raw.webm');
      fs.copyFileSync(src, dest);
      console.log('Video saved:', dest);
    }
    await browser.close();
  }
})();
