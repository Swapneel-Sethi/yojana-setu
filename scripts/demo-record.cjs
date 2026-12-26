'use strict';
/* eslint-disable @typescript-eslint/no-require-imports */
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const BASE_URL = process.env.DEMO_BASE_URL || 'https://yojana-setu-ebon.vercel.app';
const OUT_DIR = path.join(__dirname, '..', 'docs', 'recording');
const SCENES = process.env.DEMO_SCENES
  ? process.env.DEMO_SCENES.split(',').map(Number)
  : [22, 23, 22, 25, 13];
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

const sceneTimes = [];
const startedAt = Date.now();

async function showSubtitle(page, text) {
  if (text) sceneTimes.push(Date.now() - startedAt);
  await page.evaluate((t) => {
    const bar = document.getElementById('demo-subtitle');
    if (!bar) return;
    bar.textContent = t;
    bar.style.opacity = t ? '1' : '0';
  }, text);
}

async function moveAndClick(page, selector, label, postDelay = 650) {
  const el = page.locator(selector).first();
  const visible = await el.isVisible().catch(() => false);
  if (!visible) {
    console.error(`WARNING: "${label}" not visible (${selector})`);
    return false;
  }
  await el.scrollIntoViewIfNeeded();
  await page.waitForTimeout(220);
  const box = await el.boundingBox();
  if (box) {
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 12 });
    await page.waitForTimeout(300);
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
  await page.waitForTimeout(1100);
}

async function waitAgentDone(page) {
  await page.getByText('Action plan ready').first().waitFor({ timeout: 40000 });
  await page.waitForTimeout(500);
}

async function typeSlowly(page, selector, text, label) {
  const el = page.locator(selector).first();
  await moveAndClick(page, selector, label, 200);
  await el.fill('');
  await el.pressSequentially(text, { delay: 45 });
  await page.waitForTimeout(350);
}

function waitRemaining(sceneSeconds, spentMs) {
  const ms = Math.max(0, sceneSeconds * 1000 - spentMs);
  return pageWait(ms);
}

function pageWait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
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
    await page.goto(`${BASE_URL}/?norun`, { waitUntil: 'domcontentloaded' });
    await injectOverlays(page);

    if (REHEARSE) {
      await moveAndClick(page, 'button:has-text("Ramesh, 42")', 'Ramesh demo', 300);
      await waitAgentDone(page);
      const checks = [
        ['summary:has-text("Inspect tool I/O")', 'Tool I/O details'],
        ['summary:has-text("Rule checks")', 'Rule checks details'],
        ['button:has-text("Download action pack")', 'Download pack button'],
        ['a:has-text("Official portal")', 'Official portal link'],
        ['#p-income', 'Income field'],
        ['button:has-text("Run autonomous agent")', 'Run button'],
        ['button:has-text("Sunita, 34")', 'Sunita demo button'],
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

    // Scene 1 — hero + problem framing
    let t0 = Date.now();
    await showSubtitle(page, 'The problem: eligible citizens miss welfare schemes');
    await page.mouse.move(640, 320, { steps: 10 });
    await page.waitForTimeout(2200);
    await page.mouse.move(980, 400, { steps: 10 });
    await waitRemaining(SCENES[0], Date.now() - t0);

    // Scene 2 — user selects Ramesh, watches live agent tool calls
    t0 = Date.now();
    await showSubtitle(page, 'Step 1 - Select a profile; agent calls tools live');
    await moveAndClick(page, 'button:has-text("Ramesh, 42")', 'Ramesh demo', 500);
    await waitAgentDone(page);
    await smoothScroll(page, 420);
    await moveAndClick(page, 'summary:has-text("Inspect tool I/O")', 'Inspect tool I/O', 500);
    await waitRemaining(SCENES[1], Date.now() - t0);

    // Scene 3 — user reviews results, checks a document, downloads pack
    t0 = Date.now();
    await showSubtitle(page, 'Step 2 - Rule checks, document list, action pack');
    await smoothScroll(page, 920);
    await moveAndClick(page, 'summary:has-text("Rule checks")', 'Rule checks', 400);
    await moveAndClick(
      page,
      'section[aria-label="Matched schemes and action plan"] input[type="checkbox"]',
      'First document checkbox',
      350
    );
    await moveAndClick(page, 'button:has-text("Download action pack")', 'Download action pack', 600);
    await waitRemaining(SCENES[2], Date.now() - t0);

    // Scene 4 — user edits income, re-runs, then switches to Sunita
    t0 = Date.now();
    await showSubtitle(page, 'Step 3 - Edit income and re-run the agent');
    await smoothScroll(page, 0);
    await typeSlowly(page, '#p-income', '90000', 'Annual income field');
    await moveAndClick(page, 'button:has-text("Run autonomous agent")', 'Run autonomous agent', 500);
    await waitAgentDone(page);
    await showSubtitle(page, 'Step 4 - Switch citizen; agent plans afresh');
    await moveAndClick(page, 'button:has-text("Sunita, 34")', 'Sunita demo', 500);
    await waitAgentDone(page);
    await smoothScroll(page, 460);
    await waitRemaining(SCENES[3], Date.now() - t0);

    // Scene 5 — verdict, citations, trust
    t0 = Date.now();
    await showSubtitle(page, 'Step 5 - Cited sources, transparent verdict');
    await smoothScroll(page, 760);
    await page.waitForTimeout(Math.max(0, SCENES[4] * 1000 - 1500));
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
      fs.writeFileSync(path.join(OUT_DIR, 'scene-times.json'), JSON.stringify(sceneTimes));
    }
    await browser.close();
  }
})();
