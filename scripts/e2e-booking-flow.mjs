/**
 * Full booking-lifecycle browser test on an isolated database & production server (port 3101).
 *
 * Usage:
 *   node scripts/e2e-booking-flow.mjs   (or: npm run test:e2e)
 *   E2E_SKIP_BUILD=1 node scripts/e2e-booking-flow.mjs   # reuse the existing .next build
 *
 * The script:
 *   1. Creates a brand-new SQLite file (prisma/eventguru-e2e-<runid>.db) + isolated upload dir.
 *   2. Runs Prisma migrations + seed on that DB.
 *   3. Builds the app and starts `next start -p 3101` against the isolated env.
 *      (dev-mode cold compiles made the flow flaky; production is also closer to real use)
 *   4. Drives a real browser through the entire flow:
 *        client → book package → owner approve → owner set total → client pay downpayment
 *        → owner confirm payment → owner mark complete → client rate → owner reply
 *   5. Performs DB assertions at every stage.
 *   6. Tears down server & cleans isolated artifacts.
 *
 * Exit code 0 = full flow passes; non-zero = any step failed.
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import { chromium } from '@playwright/test';
import { PrismaClient } from '@prisma/client';
import crypto from 'node:crypto';

// ── paths ──────────────────────────────────────────────────────────────
const root = process.cwd();
// Unique per run to avoid Windows file-lock issues if a previous server lingers.
const E2E_RUN_ID = Date.now().toString(36);
const E2E_DB_BASENAME = `eventguru-e2e-${E2E_RUN_ID}.db`;
const E2E_DB_FILE = path.resolve('prisma', E2E_DB_BASENAME);
const E2E_UPLOAD_DIR_BASENAME = `.eventguru-e2e-uploads-${E2E_RUN_ID}`;
const E2E_UPLOAD_DIR = path.join(root, E2E_UPLOAD_DIR_BASENAME);
const SHOTS_DIR = path.join(root, 'screenshots-e2e');
const E2E_SECRET = 'eventguru-e2e-session-secret-only';
const BASE = 'http://127.0.0.1:3101';
const PAGE_TEST_TIMEOUT_MS = 60000;
const SERVER_START_TIMEOUT_MS = 90000;
const LOAD_STATE_TIMEOUT_MS = 15000;

// ── helpers ────────────────────────────────────────────────────────────
function withTimeout(promise, ms, label) {
  let timer;
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error(`${label} exceeded its ${ms / 1000}s budget`)), ms);
    }),
  ]).finally(() => clearTimeout(timer));
}

function guardE2EArtifacts(p, label) {
  const allowed = label === 'db' ? E2E_DB_BASENAME : E2E_UPLOAD_DIR_BASENAME;
  if (path.basename(p) !== allowed) {
    throw new Error(`Refusing to touch ${p}: only isolated e2e artifacts are allowed`);
  }
}

function removeE2EArtifacts() {
  try {
    guardE2EArtifacts(E2E_DB_FILE, 'db');
    for (const suffix of ['', '-journal', '-wal', '-shm']) {
      const target = `${E2E_DB_FILE}${suffix}`;
      if (fs.existsSync(target)) {
        try { fs.rmSync(target, { force: true }); } catch (e) { console.warn('[e2e] cleanup warn:', e.message); }
      }
    }
    guardE2EArtifacts(E2E_UPLOAD_DIR, 'uploads');
    try { fs.rmSync(E2E_UPLOAD_DIR, { recursive: true, force: true }); } catch (e) { console.warn('[e2e] cleanup warn:', e.message); }
    fs.mkdirSync(E2E_UPLOAD_DIR, { recursive: true });
  } catch (e) {
    console.warn('[e2e] cleanup outer warn:', e.message);
  }
}

function e2eEnv() {
  return {
    ...process.env,
    DATABASE_URL: `file:${E2E_DB_FILE.replace(/\\/g, '/')}`,
    PRIVATE_UPLOAD_DIR: E2E_UPLOAD_DIR,
    NEXTAUTH_SECRET: E2E_SECRET,
    NEXT_TELEMETRY_DISABLED: '1',
    // seed uses these for first-login password changes
    OWNER_TEMP_PASSWORD: process.env.OWNER_TEMP_PASSWORD || 'e2e-owner-temp-password-only',
    CLIENT_TEMP_PASSWORD: process.env.CLIENT_TEMP_PASSWORD || 'e2e-client-temp-password-only',
    SUB_ADMIN_TEMP_PASSWORD: process.env.SUB_ADMIN_TEMP_PASSWORD || 'e2e-sub-admin-temp-password-only',
  };
}

function runNode(modulePath, args, env) {
  execFileSync(process.execPath, [modulePath, ...args], { cwd: root, env, stdio: ['ignore', 'pipe', 'pipe'] });
}

function prismaDeploy(env) {
  const prismaCli = path.join(root, 'node_modules', 'prisma', 'build', 'index.js');
  runNode(prismaCli, ['migrate', 'deploy'], env);
}

function seedE2EDatabase(env) {
  const tsxCli = path.join(root, 'node_modules', 'tsx', 'dist', 'cli.mjs');
  runNode(tsxCli, ['prisma/seed.ts'], env);
}

async function waitForServer(url, timeoutMs = SERVER_START_TIMEOUT_MS) {
  const deadline = Date.now() + timeoutMs;
  let lastError = null;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(url, { redirect: 'manual' });
      if (response.status > 0) return;
    } catch (error) {
      lastError = error;
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error(`E2E server never became ready at ${url}: ${lastError}`);
}

function buildE2E(env) {
  const nextBin = path.join(root, 'node_modules', 'next', 'dist', 'bin', 'next');
  execFileSync(process.execPath, [nextBin, 'build'], { cwd: root, env, stdio: ['ignore', 'inherit', 'inherit'] });
}

function startE2EServer(env) {
  const nextBin = path.join(root, 'node_modules', 'next', 'dist', 'bin', 'next');
  const child = spawn(process.execPath, [nextBin, 'start', '-p', '3101', '-H', '127.0.0.1'], {
    cwd: root,
    env,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const logPath = path.join(SHOTS_DIR, 'e2e-server.log');
  const log = fs.createWriteStream(logPath, { flags: 'w' });
  child.stdout.pipe(log);
  child.stderr.pipe(log);
  child.on('exit', (code) => log.end(`\n[e2e-server exited code=${code}]\n`));
  return child;
}

function signSessionCookie(user) {
  const payload = Buffer.from(JSON.stringify({
    id: user.id,
    email: user.email,
    role: user.role,
    firstName: user.firstName,
    lastName: user.lastName,
    mustChangePassword: false,
    isActive: true,
    exp: Math.floor(Date.now() / 1000) + 60 * 60,
    tokenVersion: user.tokenVersion,
  })).toString('base64url');
  const signature = crypto.createHmac('sha256', E2E_SECRET).update(payload).digest('base64url');
  return `${payload}.${signature}`;
}

async function main() {
  console.log('[e2e] 🧹 cleaning old e2e artifacts…');
  removeE2EArtifacts();
  fs.mkdirSync(SHOTS_DIR, { recursive: true });

  const env = e2eEnv();
  console.log('[e2e] 📦 prisma migrate deploy…');
  prismaDeploy(env);
  console.log('[e2e] 🌱 seeding e2e database…');
  seedE2EDatabase(env);

  // clear mustChangePassword so seeded accounts can sign in directly
  const prisma = new PrismaClient({ datasources: { db: { url: env.DATABASE_URL } } });
  await prisma.user.updateMany({ data: { mustChangePassword: false } });

  if (process.env.E2E_SKIP_BUILD === '1') {
    console.log('[e2e] ⏭️ skipping build (E2E_SKIP_BUILD=1)…');
  } else {
    console.log('[e2e] 🏗️ building production app…');
    buildE2E(env);
  }
  console.log('[e2e] 🚀 starting next start on port 3101…');
  const server = startE2EServer(env);
  try {
    await waitForServer(`${BASE}/login`);
  } catch (e) {
    server.kill();
    throw e;
  }

  const owner = await prisma.user.findUniqueOrThrow({ where: { email: 'e.eventguru@gmail.com' } });
  const client = await prisma.user.findFirstOrThrow({ where: { role: 'CLIENT' } });
  const subAdmin = await prisma.user.findFirstOrThrow({ where: { role: 'SUB_ADMIN' } });

  // ── helper: sign in via cookie (bypasses login page) ──────────────────
  async function setSessionCookie(page, sessionCookie) {
    await page.goto(BASE, { waitUntil: 'load' });
    await page.context().addCookies([{
      name: 'eventguru_session',
      value: sessionCookie,
      domain: '127.0.0.1',
      path: '/',
      httpOnly: true,
      secure: false,
      sameSite: 'Lax',
    }]);
  }

  // ── helper: pick the first "Open" date cell in the calendar ──────────
  async function pickFirstOpenDate(page) {
    const calendar = page.locator('section[aria-label="Event date availability"]').first();
    await calendar.waitFor({ state: 'visible' });
    // Move to next month to guarantee future, non-blocked dates.
    await calendar.locator('button[aria-label="Next month"]').click();
    await page.waitForTimeout(1500); // allow availability fetch for new month
    // Day cells expose an accessible name beginning with "<day> Open:" when available.
    const openBtn = calendar.locator('button[aria-label*="Open:"]').first();
    await openBtn.waitFor({ state: 'visible', timeout: 10000 });
    await openBtn.scrollIntoViewIfNeeded();
    await openBtn.click();
    // wait for selection to appear in the "Selected:" live region
    await page.locator('p[aria-live="polite"]:has-text("Selected:")').waitFor({ timeout: 10000 });
    const selected = await page.evaluate(() => {
      const el = document.querySelector('p[aria-live="polite"]');
      const m = el?.textContent?.match(/Selected:\s*(\d{4}-\d{2}-\d{2})/);
      return m ? m[1] : null;
    });
    console.log('[e2e] 📅 selected date:', selected);
    return selected;
  }

  let browser;
  let bookingId;
  try {
    browser = await chromium.launch(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH
      ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH }
      : { headless: true });
    // Separate contexts: cookies are per-context, so sharing one would make the
    // owner's session cookie overwrite the client's mid-flow.
    const clientContext = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    clientContext.setDefaultTimeout(PAGE_TEST_TIMEOUT_MS);
    const ownerContext = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    ownerContext.setDefaultTimeout(PAGE_TEST_TIMEOUT_MS);

    // ═════════════════════════════════════════════════════════════════════
    // 1. CLIENT books a package
    // ═════════════════════════════════════════════════════════════════════
    console.log('[e2e] 👤 client: booking a package…');
    const clientPage = await clientContext.newPage();
    clientPage.on('console', (msg) => { if (msg.type() === 'error') console.log('[browser:console]', msg.text()); });
    clientPage.on('pageerror', (err) => console.log('[browser:pageerror]', err.message));
    clientPage.on('requestfailed', (req) => console.log('[browser:requestfailed]', req.method(), req.url(), req.failure()?.errorText));
    clientPage.on('response', (res) => {
      if (res.url().includes('/api/bookings')) console.log('[browser:api/bookings]', res.request().method(), res.status());
    });
    await setSessionCookie(clientPage, signSessionCookie(client));
    // warm up the bookings API route so dev-mode cold compile can't stall the submit
    await clientPage.evaluate(async () => { try { await fetch('/api/bookings'); } catch {} });
    await clientPage.goto(`${BASE}/packages`, { waitUntil: 'load' });

    // click first package card link
    const firstPackageLink = clientPage.locator('a[href^="/packages/"]').first();
    await firstPackageLink.waitFor({ state: 'visible', timeout: 10000 });
    const pkgUrl = await firstPackageLink.getAttribute('href');
    await clientPage.goto(`${BASE}${pkgUrl}`, { waitUntil: 'load' });

    // wait for calendar + form
    await clientPage.waitForSelector('section[aria-label="Event date availability"]', { timeout: 10000 });
    await pickFirstOpenDate(clientPage);

    // venue type → first option
    const venueTypeSelect = clientPage.locator('#booking-venue-type');
    await venueTypeSelect.waitFor({ state: 'visible' });
    await venueTypeSelect.selectOption({ index: 1 }); // first real type

    // venue combobox – type a custom venue (wait for component to be ready)
    const venueInput = clientPage.locator('#booking-venue');
    await venueInput.waitFor({ state: 'visible', timeout: 10000 });
    await venueInput.click();
    await venueInput.fill('Test Grand Ballroom');
    await clientPage.keyboard.press('Enter'); // commit custom entry
    await clientPage.keyboard.press('Tab'); // blur for validation

    // theme & notes (optional but fill anyway)
    await clientPage.fill('label:has-text("Preferred theme") input', 'Sage & cream');
    await clientPage.fill('label:has-text("Notes for Mr. E") textarea', 'E2E test booking');

    // accept cancellation agreement (opens dialog → click accept)
    await clientPage.click('button:has-text("Read the cancellation agreement")');
    await clientPage.locator('[role="dialog"]').waitFor({ state: 'visible' });
    await clientPage.click('button:has-text("I understand and accept")');

    // submit (Next.js App Router uses client-side navigation, so wait on URL).
    // NOTE: do not race this against a bare '[role="alert"]' selector — the layout
    // keeps a live toast/alert region mounted, so it matches immediately with empty
    // text and fails the run before the POST has even returned.
    await clientPage.click('button:has-text("Send booking request to Mr. E")');
    try {
      await clientPage.waitForURL(/\/client\/bookings\?submitted=1/, { timeout: 60000 });
    } catch (e) {
      const alerts = await clientPage.locator('[role="alert"]').allInnerTexts();
      const bodyText = await clientPage.evaluate(() => document.body.innerText.slice(0, 2000));
      await clientPage.screenshot({ path: path.join(SHOTS_DIR, 'booking-submit-failure.png'), fullPage: true });
      throw new Error(`Booking submit did not redirect (url=${clientPage.url()}).\nAlerts: ${JSON.stringify(alerts)}\nPage text:\n${bodyText}`);
    }

    // The list is fetched client-side after navigation; read the id from the DB
    // (the POST already returned 201) and then confirm the UI renders the card.
    const created = await prisma.booking.findFirst({
      where: { clientId: client.id },
      orderBy: { createdAt: 'desc' },
    });
    if (!created) throw new Error('Booking row was not created');
    bookingId = created.id;
    if (created.status !== 'PENDING') throw new Error(`Expected PENDING booking, got ${created.status}`);
    await clientPage.waitForSelector(`a[href="/client/bookings/${bookingId}"]`, { timeout: 30000 });
    console.log(`[e2e] ✅ booking created: ${bookingId} (${String(created.eventDate).slice(0, 10)}, ${created.venue})`);

    // ═════════════════════════════════════════════════════════════════════
    // 2. OWNER approves the booking
    // ═════════════════════════════════════════════════════════════════════
    console.log('[e2e] 🛡️ owner: approving booking…');
    const ownerPage = await ownerContext.newPage();
    ownerPage.on('console', (msg) => { if (msg.type() === 'error') console.log('[owner:console]', msg.text()); });
    ownerPage.on('pageerror', (err) => console.log('[owner:pageerror]', err.message, err.stack));
    await setSessionCookie(ownerPage, signSessionCookie(owner));
    await ownerPage.goto(`${BASE}/owner/bookings`, { waitUntil: 'load' });
    await ownerPage.waitForSelector(`a[href="/owner/bookings/${bookingId}"]`, { timeout: 10000 });
    await ownerPage.goto(`${BASE}/owner/bookings/${bookingId}`, { waitUntil: 'load' });

    // click Approve Booking
    await ownerPage.click('button:has-text("Approve Booking")');
    await ownerPage.waitForSelector('text="Booking approved."', { timeout: 10000 });
    // verify status badge
    await ownerPage.waitForSelector('text="APPROVED"', { timeout: 5000 });

    // ═════════════════════════════════════════════════════════════════════
    // 3. OWNER sets agreed total (quote)
    // ═════════════════════════════════════════════════════════════════════
    console.log('[e2e] 🛡️ owner: setting agreed total…');
    await ownerPage.click('button:has-text("Edit Event Details")');
    await ownerPage.waitForSelector('input[id="edit-total-price"]', { timeout: 5000 });
    await ownerPage.fill('#edit-total-price', '10000');
    await ownerPage.click('button:has-text("Save Changes & Log History")');
    await ownerPage.waitForSelector('text="Event details saved."', { timeout: 10000 });

    // verify remaining balance shown
    await ownerPage.waitForSelector('text="₱10,000"', { timeout: 5000 });

    // ═════════════════════════════════════════════════════════════════════
    // 4. CLIENT submits downpayment (CASH_ON_VISIT → no proof required)
    // ═════════════════════════════════════════════════════════════════════
    console.log('[e2e] 👤 client: submitting downpayment…');
    await clientPage.goto(`${BASE}/client/payment/${bookingId}`, { waitUntil: 'load' });
    await clientPage.waitForSelector('button:has-text("Cash on Visit")', { timeout: 10000 });
    await clientPage.click('button:has-text("Cash on Visit")');

    // amount – default should be 30% down = 3000; use 4000
    await clientPage.fill('input[placeholder="Enter amount"]', '4000');
    await clientPage.fill('input[placeholder*="Receipt" i]', 'CASH-001');

    await clientPage.click('button:has-text("Submit Payment for Verification")');
    // substring match: the real copy is "Payment recorded successfully!"
    await clientPage.waitForSelector('text=Payment recorded successfully', { timeout: 15000 });
    // router.push after 2s; wait for URL to settle
    await clientPage.waitForURL(/\/client\/bookings\//, { timeout: 10000 }).catch(() => {});
    console.log('[e2e] ✅ downpayment submitted');

    // ═════════════════════════════════════════════════════════════════════
    // 5. OWNER confirms the payment
    // ═════════════════════════════════════════════════════════════════════
    console.log('[e2e] 🛡️ owner: confirming payment…');
    await ownerPage.goto(`${BASE}/owner/payments`, { waitUntil: 'load' });
    // The seeded DB contains other demo payments: filter down to OUR reference
    // so the click cannot confirm somebody else's downpayment.
    await ownerPage.fill('input[placeholder*="Search by reference number"]', 'CASH-001');
    await ownerPage.waitForSelector('text=CASH-001', { timeout: 10000 });
    const confirmButtons = ownerPage.locator('button:has-text("Confirm Payment")');
    await confirmButtons.first().waitFor({ state: 'visible', timeout: 10000 });
    if (await confirmButtons.count() !== 1) {
      throw new Error(`Expected exactly 1 pending payment for CASH-001, found ${await confirmButtons.count()}`);
    }
    await confirmButtons.first().click();
    await ownerPage.waitForSelector('text="Payment confirmed."', { timeout: 5000 });

    // ═════════════════════════════════════════════════════════════════════
    // 6. OWNER marks event COMPLETE
    // ═════════════════════════════════════════════════════════════════════
    console.log('[e2e] 🛡️ owner: marking event complete…');
    await ownerPage.goto(`${BASE}/owner/bookings/${bookingId}`, { waitUntil: 'load' });
    await ownerPage.waitForSelector('button:has-text("Mark Event Complete")', { timeout: 10000 });
    await ownerPage.click('button:has-text("Mark Event Complete")');
    await ownerPage.waitForSelector('text="Event marked as completed."', { timeout: 5000 });
    await ownerPage.waitForSelector('text="COMPLETED"', { timeout: 5000 });

    // ═════════════════════════════════════════════════════════════════════
    // 7. CLIENT rates the completed event
    // ═════════════════════════════════════════════════════════════════════
    console.log('[e2e] 👤 client: rating event…');
    await clientPage.goto(`${BASE}/client/bookings/${bookingId}`, { waitUntil: 'load' });
    await clientPage.waitForSelector('h3:has-text("How did your event feel?")', { timeout: 10000 });

    // click 5 stars
    await clientPage.locator('button[aria-label="5 stars"]').first().click();
    await clientPage.fill('textarea[placeholder*="Share a few words" i]', 'Wonderful experience!');
    await clientPage.click('button:has-text("Submit rating")');
    // parent onSaved triggers reload; after reload the existing-rating view shows
    await clientPage.waitForSelector('h3:has-text("Your event rating")', { timeout: 15000 });
    console.log('[e2e] ✅ rating submitted');

    // ═════════════════════════════════════════════════════════════════════
    // 8. OWNER replies to the rating
    // ═════════════════════════════════════════════════════════════════════
    console.log('[e2e] 🛡️ owner: replying to rating…');
    await ownerPage.goto(`${BASE}/owner/ratings`, { waitUntil: 'load' });
    await ownerPage.waitForSelector('input[placeholder="Write a warm public reply…"]', { timeout: 10000 });
    await ownerPage.fill('input[placeholder="Write a warm public reply…"]', 'Thank you for your kind words!');
    await ownerPage.click('button:has-text("Reply")');
    await ownerPage.waitForSelector('text="Thank you for your kind words!"', { timeout: 5000 });

    // ═════════════════════════════════════════════════════════════════════
    // 8b. CLIENT sees the reply, the confirmed downpayment and COMPLETED state
    // ═════════════════════════════════════════════════════════════════════
    console.log('[e2e] 👤 client: verifying reply, balance and completion…');
    await clientPage.goto(`${BASE}/client/bookings/${bookingId}`, { waitUntil: 'load' });
    await clientPage.waitForSelector('h3:has-text("Your event rating")', { timeout: 15000 });
    await clientPage.waitForSelector('text=Thank you for your kind words!', { timeout: 10000 });
    await clientPage.waitForSelector('text=COMPLETED', { timeout: 10000 });
    await clientPage.waitForSelector('text=₱4,000', { timeout: 10000 });
    await clientPage.waitForSelector('text=₱6,000', { timeout: 10000 });
    await clientPage.screenshot({ path: path.join(SHOTS_DIR, 'client-completed-booking.png'), fullPage: true });
    console.log('[e2e] ✅ client sees reply, ₱4,000 paid / ₱6,000 balance, COMPLETED');

    // ═════════════════════════════════════════════════════════════════════
    // 9. DB assertions
    // ═════════════════════════════════════════════════════════════════════
    console.log('[e2e] 🔎 running final DB assertions…');
    const finalBooking = await prisma.booking.findUniqueOrThrow({
      where: { id: bookingId },
      include: { payments: true, ratings: true },
    });
    if (finalBooking.status !== 'COMPLETED') throw new Error(`Expected status COMPLETED, got ${finalBooking.status}`);
    if (finalBooking.totalPrice !== 10000) throw new Error(`Expected totalPrice 10000, got ${finalBooking.totalPrice}`);
    if (finalBooking.amountPaid !== 4000) throw new Error(`Expected amountPaid 4000, got ${finalBooking.amountPaid}`);
    if (finalBooking.remainingBalance !== 6000) throw new Error(`Expected remainingBalance 6000, got ${finalBooking.remainingBalance}`);
    if (finalBooking.payments.length !== 1) throw new Error(`Expected 1 payment, got ${finalBooking.payments.length}`);
    if (finalBooking.payments[0].status !== 'CONFIRMED') throw new Error(`Expected payment CONFIRMED, got ${finalBooking.payments[0].status}`);
    if (finalBooking.ratings.length !== 1) throw new Error(`Expected 1 rating, got ${finalBooking.ratings.length}`);
    if (finalBooking.ratings[0].score !== 5) throw new Error(`Expected rating score 5, got ${finalBooking.ratings[0].score}`);
    if (finalBooking.ratings[0].comment !== 'Wonderful experience!') throw new Error(`Rating comment mismatch`);
    if (!finalBooking.ratings[0].adminReply) throw new Error('Expected adminReply to be set');
    if (finalBooking.ratings[0].adminReply !== 'Thank you for your kind words!') throw new Error('adminReply content mismatch');

    console.log('[e2e] 🎉 FULL BOOKING LIFECYCLE PASSED');
  } catch (err) {
    // Dump every open page so a failed step shows what the browser actually rendered.
    if (browser) {
      const pages = browser.contexts().flatMap((c) => c.pages());
      for (const [i, p] of pages.entries()) {
        try {
          console.log(`[e2e] 🧾 page[${i}] url=${p.url()}`);
          const txt = await p.evaluate(() => document.body.innerText.slice(0, 1500));
          console.log(`[e2e] 🧾 page[${i}] text:\n${txt}`);
          await p.screenshot({ path: path.join(SHOTS_DIR, `failure-page-${i}.png`), fullPage: true });
        } catch { /* page may already be gone */ }
      }
    }
    throw err;
  } finally {
    if (browser) await browser.close();
    console.log('[e2e] 🛑 stopping e2e server…');
    server.kill();
    console.log('[e2e] 🔌 disconnecting prisma…');
    await prisma.$disconnect().catch(() => {});
    // give Windows a moment to release file handles
    await new Promise((r) => setTimeout(r, 1500));
    console.log('[e2e] 🧹 cleaning e2e artifacts…');
    removeE2EArtifacts();
  }
}

main().catch((err) => {
  console.error('[e2e] ❌ FAILED:', err);
  process.exit(1);
});