// Captures documentation screenshots into docs/screenshots/.
// Prerequisites: backend on :8080 with seed data, Vite dev server on :5173,
// and Playwright installed in frontend/ (`cd frontend && npm ci && npx playwright install chromium`).
// Usage: node scripts/screenshots.mjs        (optionally CHROME_PATH=/usr/bin/google-chrome)
// Read-only: it logs in and navigates, but does not join/leave/create anything.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(path.join(root, 'frontend', 'package.json'));
const { chromium } = require('@playwright/test');

const APP = process.env.E2E_BASE_URL || 'http://localhost:5173';
const API = process.env.E2E_API_URL || 'http://localhost:8080';
const OUT = path.join(root, 'docs', 'screenshots');
const PASSWORD = 'Test1234!';
const TOKEN_KEY = 'shyn.token'; // see frontend/src/api/session.js

mkdirSync(OUT, { recursive: true });

async function apiLogin(email) {
  const res = await fetch(`${API}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: PASSWORD }),
  });
  if (!res.ok) throw new Error(`Login failed for ${email}: ${res.status}`);
  return (await res.json()).token;
}

async function findTripId(title) {
  const res = await fetch(`${API}/api/trips?q=${encodeURIComponent(title)}&size=50`);
  const trip = (await res.json()).content.find((t) => t.title === title);
  if (!trip) throw new Error(`Trip not found: ${title}`);
  return trip.id;
}

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });

async function newPage({ email, viewport = { width: 1440, height: 900 }, mobile = false } = {}) {
  const context = await browser.newContext({ viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: mobile ? 2 : 1 });
  if (email) {
    const token = await apiLogin(email);
    await context.addInitScript(([k, v]) => window.localStorage.setItem(k, v), [TOKEN_KEY, token]);
  }
  return context.newPage();
}

async function settle(page) {
  await page.waitForLoadState('networkidle');
  await page.locator('[role="status"][aria-label^="Loading"], .loader').first().waitFor({ state: 'detached', timeout: 10000 }).catch(() => {});
  await page.waitForTimeout(1200); // let reveal animations finish
}

async function shot(page, name) {
  // Park the pointer (the app draws a custom cursor dot) and drop focus rings.
  const vp = page.viewportSize();
  await page.mouse.move(vp.width - 4, vp.height - 4);
  await page.evaluate(() => document.activeElement?.blur?.());
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(OUT, name), fullPage: false });
  console.log(`saved ${name}`);
}

async function capture(name, url, opts = {}, before) {
  const page = await newPage(opts);
  await page.goto(url.startsWith('http') ? url : APP + url);
  await settle(page);
  if (before) {
    await before(page);
    await settle(page);
  }
  await shot(page, name);
  await page.context().close();
}

const kolsai = await findTripId('Kolsai Lakes');

await capture('landing.png', '/');
await capture('trips.png', '/trips');
await capture('trip-detail.png', `/trips/${kolsai}`, { email: 'hiker@shyn.kz' }, async (page) => {
  // Skip past the hero art to the stats + participation panel.
  await page.evaluate(() => {
    const el = document.querySelector('.detail-grid');
    if (el) window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 120);
  });
});
await capture('my-expeditions.png', '/me', { email: 'hiker@shyn.kz' });
await capture('guide-studio.png', '/studio', { email: 'guide@shyn.kz' }, async (page) => {
  const btn = page.getByRole('button', { name: 'Participants' }).first();
  if (await btn.count()) {
    await btn.click();
    await btn.scrollIntoViewIfNeeded();
  }
});
await capture('trip-form-validation.png', '/studio/new', { email: 'guide@shyn.kz' }, async (page) => {
  await page.getByLabel('Max participants').fill('0');
  await page.getByLabel('Max altitude (m)').fill('9500');
  await page.getByRole('button', { name: 'Create trip' }).click();
  await page.getByRole('heading', { level: 1 }).scrollIntoViewIfNeeded();
});
await capture('admin.png', '/admin', { email: 'admin@shyn.kz' });
await capture('swagger.png', `${API}/swagger-ui.html`, {}, async (page) => {
  await page.locator('.opblock').first().waitFor({ timeout: 15000 });
});
await capture('mobile.png', '/trips', { email: 'hiker@shyn.kz', viewport: { width: 375, height: 812 }, mobile: true }, async (page) => {
  const toggle = page.getByRole('button', { name: 'Menu' });
  if (await toggle.isVisible()) await toggle.click();
});

await browser.close();
