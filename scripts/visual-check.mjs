/**
 * Responsive + accessibility visual verification.
 *
 * Runs against a fully isolated visual database and a local Next.js server on
 * port 3100. It never reads or writes the development database, and never
 * performs real bookings or cancellations (the cancel flow is opened and
 * dismissed with Escape only).
 *
 * Screenshots land in ./screenshots, plus an accessibility/console audit in
 * ./screenshots/visual-audit.json.
 */
import fs from 'node:fs'
import path from 'node:path'
import { spawn, execFileSync } from 'node:child_process'
import { chromium } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { PrismaClient } from '@prisma/client'
import crypto from 'node:crypto'

const root = process.cwd()
const VISUAL_DB_BASENAME = 'eventguru-visual.db'
const VISUAL_DB_FILE = path.resolve('prisma', VISUAL_DB_BASENAME)
const VISUAL_UPLOAD_DIR_BASENAME = '.eventguru-visual-uploads'
const VISUAL_UPLOAD_DIR = path.join(root, VISUAL_UPLOAD_DIR_BASENAME)
const SHOTS_DIR = path.join(root, 'screenshots')
const VISUAL_SECRET = 'eventguru-visual-session-secret-only'
const BASE = 'http://127.0.0.1:3100'
const WIDTHS = [375, 768, 1280]
// Hard budgets. The app polls every 5 seconds, so networkidle can never settle;
// readiness waits use 'load' instead, and every page capture gets a 60s budget.
const PAGE_TEST_TIMEOUT_MS = 60000
const SERVER_START_TIMEOUT_MS = 90000
const LOAD_STATE_TIMEOUT_MS = 15000

function withTimeout(promise, ms, label) {
  let timer
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error(`${label} exceeded its ${ms / 1000}s budget`)), ms)
    }),
  ]).finally(() => clearTimeout(timer))
}

function guardVisualArtifacts(p, label) {
  if (path.basename(p) !== (label === 'db' ? VISUAL_DB_BASENAME : VISUAL_UPLOAD_DIR_BASENAME)) {
    throw new Error(`Refusing to touch ${p}: only isolated visual artifacts are allowed`)
  }
}

function removeVisualArtifacts() {
  guardVisualArtifacts(VISUAL_DB_FILE, 'db')
  for (const suffix of ['', '-journal', '-wal', '-shm']) {
    const target = `${VISUAL_DB_FILE}${suffix}`
    if (fs.existsSync(target)) fs.rmSync(target, { force: true })
  }
  guardVisualArtifacts(VISUAL_UPLOAD_DIR, 'uploads')
  fs.rmSync(VISUAL_UPLOAD_DIR, { recursive: true, force: true })
  fs.mkdirSync(VISUAL_UPLOAD_DIR, { recursive: true })
}

function visualEnv() {
  return {
    ...process.env,
    DATABASE_URL: `file:${VISUAL_DB_FILE.replace(/\\/g, '/')}`,
    PRIVATE_UPLOAD_DIR: VISUAL_UPLOAD_DIR,
    NEXTAUTH_SECRET: VISUAL_SECRET,
    NEXT_TELEMETRY_DISABLED: '1',
    // Seed needs temporary passwords; the values are visual-only and never printed.
    OWNER_TEMP_PASSWORD: process.env.OWNER_TEMP_PASSWORD || 'visual-owner-temp-password-only',
    CLIENT_TEMP_PASSWORD: process.env.CLIENT_TEMP_PASSWORD || 'visual-client-temp-password-only',
    SUB_ADMIN_TEMP_PASSWORD: process.env.SUB_ADMIN_TEMP_PASSWORD || 'visual-sub-admin-temp-password-only',
  }
}

function runNode(modulePath, args, env) {
  execFileSync(process.execPath, [modulePath, ...args], { cwd: root, env, stdio: ['ignore', 'pipe', 'pipe'] })
}

function prismaDeploy(env) {
  const prismaCli = path.join(root, 'node_modules', 'prisma', 'build', 'index.js')
  runNode(prismaCli, ['migrate', 'deploy'], env)
}

function seedVisualDatabase(env) {
  const tsxCli = path.join(root, 'node_modules', 'tsx', 'dist', 'cli.mjs')
  runNode(tsxCli, ['prisma/seed.ts'], env)
}

async function waitForServer(url, timeoutMs = SERVER_START_TIMEOUT_MS) {
  const deadline = Date.now() + timeoutMs
  let lastError = null
  while (Date.now() < deadline) {
    try {
      const response = await fetch(url, { redirect: 'manual' })
      if (response.status > 0) return
    } catch (error) {
      lastError = error
    }
    await new Promise((resolve) => setTimeout(resolve, 500))
  }
  throw new Error(`Visual server never became ready at ${url}: ${lastError}`)
}

function startVisualServer(env) {
  const nextBin = path.join(root, 'node_modules', 'next', 'dist', 'bin', 'next')
  const child = spawn(process.execPath, [nextBin, 'dev', '-p', '3100', '-H', '127.0.0.1'], {
    cwd: root,
    env,
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  const logPath = path.join(SHOTS_DIR, 'visual-server.log')
  const log = fs.createWriteStream(logPath, { flags: 'w' })
  child.stdout.pipe(log)
  child.stderr.pipe(log)
  child.on('exit', (code) => log.end(`\n[visual-server exited code=${code}]\n`))
  return child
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
  })).toString('base64url')
  const signature = crypto.createHmac('sha256', VISUAL_SECRET).update(payload).digest('base64url')
  return `${payload}.${signature}`
}

const PUBLIC_ROUTES = ['/', '/packages', '/about', '/gallery', '/contact', '/login']

function routeSlug(route) {
  return route.replace(/^\//, '').replace(/[\/:]+/g, '-') || 'home'
}

function checkTableScroll(page) {
  return page.evaluate(() => {
    const tables = Array.from(document.querySelectorAll('table'))
    return tables.map((table) => {
      const wrapper = table.closest('.overflow-x-auto, .overflow-auto, .overflow-y-auto')
      return {
        tableWidth: Math.round(table.getBoundingClientRect().width),
        parentWidth: Math.round((table.parentElement ?? document.body).getBoundingClientRect().width),
        wrapperFound: Boolean(wrapper),
        wrapperOverflowX: wrapper ? getComputedStyle(wrapper).overflowX : null,
      }
    })
  })
}

async function checkTouchTargets(page) {
  return page.evaluate(() => {
    const interactive = Array.from(document.querySelectorAll('button, [role="button"], input, select, textarea'))
      .filter((el) => {
        const style = getComputedStyle(el)
        const rect = el.getBoundingClientRect()
        return !['checkbox', 'radio', 'hidden'].includes(el.getAttribute('type')) && style.visibility !== 'hidden' && style.display !== 'none' && rect.width > 0 && rect.height > 0
      })
    return interactive.map((el) => {
      const rect = el.getBoundingClientRect()
      return {
        tag: el.tagName.toLowerCase(),
        label: (el.getAttribute('aria-label') || el.textContent || el.getAttribute('placeholder') || '').trim().slice(0, 60),
        width: Math.round(rect.width),
        height: Math.round(rect.height),
      }
    }).filter((item) => item.width < 44 || item.height < 44)
  })
}

async function main() {
  removeVisualArtifacts()
  fs.mkdirSync(SHOTS_DIR, { recursive: true })
  const env = visualEnv()
  prismaDeploy(env)
  seedVisualDatabase(env)

  const prisma = new PrismaClient({ datasources: { db: { url: env.DATABASE_URL } } })
  // Visual fixture only: seeded accounts start with temporary passwords, which
  // would redirect every portal capture to /change-password. The audit needs the
  // real portal screens, so clear the flag in the isolated visual database.
  await prisma.user.updateMany({ data: { mustChangePassword: false } })
  const server = startVisualServer(env)
  const consoleErrors = []
  const pageErrors = []
  const audit = { startedAt: new Date().toISOString(), widths: WIDTHS, pages: [], consoleErrors, pageErrors, cancelDialog: null, overflow: [], tables: [], smallTargets: [], pageTimeouts: [], motionIssues: [], motion: null }
  let exitCode = 0
  let browser
  // Hard stop: a stalled browser action must never leave the audit (and its
  // server) running indefinitely. Logs above show the last completed step.
  const watchdog = setTimeout(() => {
    console.error('Visual audit watchdog: exceeded 12 minutes; killing the visual server and exiting.')
    if (server.exitCode === null && server.signalCode === null) server.kill()
    process.exit(2)
  }, 12 * 60 * 1000)

  try {
    await waitForServer(`${BASE}/login`)

    const owner = await prisma.user.findUniqueOrThrow({ where: { email: 'e.eventguru@gmail.com' } })
    const client = await prisma.user.findFirstOrThrow({ where: { role: 'CLIENT' } })
    const sub = await prisma.user.findFirstOrThrow({ where: { role: 'SUB_ADMIN' } })
    const sampleBooking = await prisma.booking.findFirstOrThrow({ where: { clientId: client.id, status: { in: ['PENDING', 'APPROVED'] } }, orderBy: { createdAt: 'asc' } })
    const sessions = {
      owner: signSessionCookie(owner),
      client: signSessionCookie(client),
      sub: signSessionCookie(sub),
    }

    const pages = [
      ...PUBLIC_ROUTES.map((route) => ({ route, session: null })),
      { route: '/client/dashboard', session: sessions.client },
      { route: '/client/bookings', session: sessions.client },
      { route: `/client/bookings/${sampleBooking.id}`, session: sessions.client },
      { route: '/owner/dashboard', session: sessions.owner },
      { route: '/owner/calendar', session: sessions.owner },
      { route: '/owner/packages', session: sessions.owner },
      { route: '/owner/gallery', session: sessions.owner },
      { route: '/owner/venues', session: sessions.owner },
      { route: '/owner/reports', session: sessions.owner },
      { route: '/sub-admin/schedule', session: sessions.sub },
      { route: '/sub-admin/profile', session: sessions.sub },
    ]

    browser = await chromium.launch(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH
      ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH }
      : {})
    for (const width of WIDTHS) {
      const context = await browser.newContext({
        viewport: { width, height: 800 },
        reducedMotion: 'reduce',
        deviceScaleFactor: 1,
      })
      context.setDefaultTimeout(20000)
      context.setDefaultNavigationTimeout(45000)
      for (const entry of pages) {
        console.log(`Capturing ${entry.route} @${width}px`)
        const page = await context.newPage()
        if (entry.session) {
          await context.addCookies([{ name: 'eventguru_session', value: entry.session, url: BASE }])
        }
        page.on('console', (message) => {
          if (message.type() === 'error') consoleErrors.push({ route: entry.route, width, text: message.text() })
        })
        page.on('pageerror', (error) => {
          const item = { route: entry.route, width, text: String(error) }
          consoleErrors.push(item)
          pageErrors.push(item)
        })

        // Per-page hard budget: navigation, fonts, screenshot, checks and axe must
        // finish together within 60s or the capture is recorded as a failure and
        // the audit moves on instead of hanging the whole run.
        const label = `${entry.route} @${width}px`
        try {
          await withTimeout((async () => {
            await page.goto(`${BASE}${entry.route}`, { waitUntil: 'domcontentloaded' })
            // 'load', never 'networkidle': the app polls every 5 seconds, so the
            // network never idles. Bounded so a slow load can't hang the capture.
            await page.waitForLoadState('load', { timeout: LOAD_STATE_TIMEOUT_MS }).catch(() => {})
            // Wait out portal skeletons and aria-busy regions so screenshots and
            // axe see the real page, not a half-loaded (and dimmed) transient.
            await page.waitForFunction(
              () => !document.querySelector('[aria-busy="true"], [data-loading-card]'),
              undefined,
              { timeout: 25000 },
            ).catch(() => {})
            await page.evaluate(() => document.fonts.ready)
            await page.waitForTimeout(300)

            await page.screenshot({ path: path.join(SHOTS_DIR, `${routeSlug(entry.route)}-${width}.png`), fullPage: true })

            // Reduced-motion contexts: nothing may sit mid-animation or hidden
            // waiting for one. The route wrapper must be fully settled.
            const settled = await page.evaluate(() => {
              const el = document.querySelector('.route-enter')
              if (!el) return null
              const style = getComputedStyle(el)
              return { opacity: style.opacity, transform: style.transform, animation: style.animationName }
            })
            if (settled && (settled.opacity !== '1' || !['none', 'matrix(1, 0, 0, 1, 0, 0)'].includes(settled.transform))) {
              audit.motionIssues.push({ route: entry.route, width, kind: 'reduced-motion-not-settled', ...settled })
              console.error(`✗ reduced-motion page not settled on ${entry.route} @${width}px: ${JSON.stringify(settled)}`)
            }

            const horizontal = await page.evaluate(() => {
              const viewport = window.innerWidth
              // Report the elements that actually stick out, skipping anything
              // inside a local scroll region (wide tables are allowed to scroll).
              const offenders = Array.from(document.querySelectorAll('body *'))
                .filter((el) => {
                  const rect = el.getBoundingClientRect()
                  if (rect.width <= 0 || (rect.right <= viewport + 1 && rect.left >= -1)) return false
                  for (let node = el.parentElement; node; node = node.parentElement) {
                    const style = getComputedStyle(node)
                    if (['auto', 'scroll', 'hidden'].includes(style.overflowX)) return false
                  }
                  return true
                })
                .slice(0, 6)
                .map((el) => ({
                  tag: el.tagName.toLowerCase(),
                  className: String(el.getAttribute('class') || '').slice(0, 140),
                  left: Math.round(el.getBoundingClientRect().left),
                  right: Math.round(el.getBoundingClientRect().right),
                }))
              return { scrollWidth: document.documentElement.scrollWidth, innerWidth: viewport, offenders }
            })
            if (horizontal.scrollWidth > horizontal.innerWidth + 1) {
              audit.overflow.push({ route: entry.route, width, ...horizontal })
              console.log(`⚠️ horizontal overflow at ${width}px on ${entry.route}: ${horizontal.scrollWidth} > ${horizontal.innerWidth} ${JSON.stringify(horizontal.offenders)}`)
            }

            const tables = await checkTableScroll(page)
            if (tables.length) audit.tables.push({ route: entry.route, width, tables })

            const small = width < 1024 ? await checkTouchTargets(page) : []
            if (small.length) audit.smallTargets.push({ route: entry.route, width, items: small })

            const axe = await new AxeBuilder({ page })
              .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
              .analyze()
            const violations = axe.violations.map((violation) => ({
              id: violation.id,
              impact: violation.impact,
              nodes: violation.nodes.length,
              help: violation.help,
              elements: violation.nodes.map((node) => ({
                target: node.target,
                html: node.html,
                failureSummary: node.failureSummary,
              })),
            }))
            if (violations.length) {
              audit.pages.push({ route: entry.route, width, violations })
              console.log(`axe violations on ${entry.route} @${width}px: ${violations.map((v) => `${v.id}(${v.impact})x${v.nodes}`).join(', ')}`)
            }
          })(), PAGE_TEST_TIMEOUT_MS, label)
        } catch (error) {
          const item = { route: entry.route, width, error: String(error) }
          audit.pageTimeouts.push(item)
          console.error(`✗ FAILED ${label}: ${error}`)
        } finally {
          await page.close().catch(() => {})
        }
      }
      await context.close()
    }

    // Cancellation dialog behaviour at 375px (open, focus trap, Escape) without submitting.
    console.log('Probing cancellation dialog at 375px')
    const cancelContext = await browser.newContext({ viewport: { width: 375, height: 800 }, reducedMotion: 'reduce' })
    cancelContext.setDefaultTimeout(20000)
    await cancelContext.addCookies([{ name: 'eventguru_session', value: sessions.client, url: BASE }])
    const cancelPage = await cancelContext.newPage()
    try {
      await withTimeout((async () => {
        await cancelPage.goto(`${BASE}/client/bookings/${sampleBooking.id}`, { waitUntil: 'domcontentloaded' })
        await cancelPage.waitForLoadState('load', { timeout: LOAD_STATE_TIMEOUT_MS }).catch(() => {})
        const cancelTrigger = cancelPage.getByRole('button', { name: /Withdraw request|Cancel event/ })
        await cancelTrigger.waitFor({ state: 'visible', timeout: 15000 })
        const triggerText = await cancelTrigger.innerText()
        await cancelTrigger.click()
        const dialog = cancelPage.getByRole('dialog')
        await dialog.waitFor({ state: 'visible', timeout: 5000 })
        await cancelPage.screenshot({ path: path.join(SHOTS_DIR, `cancel-dialog-375.png`), fullPage: true })
        const focusedBefore = await cancelPage.evaluate(() => document.activeElement?.textContent?.trim() || '')
        await dialog.getByRole('button', { name: 'Close dialog', exact: true }).focus()
        await cancelPage.keyboard.press('Shift+Tab')
        const focusedWrapped = await cancelPage.evaluate(() => document.activeElement?.textContent?.trim() || '')
        await cancelPage.keyboard.press('Escape')
        const dialogClosed = await dialog.waitFor({ state: 'hidden', timeout: 3000 }).then(() => true).catch(() => false)
        const focusRestored = await cancelPage.evaluate((expected) => document.activeElement?.textContent?.trim() === expected, triggerText)
        audit.cancelDialog = { width: 375, initialFocus: focusedBefore, shiftTabWrappedTo: focusedWrapped, escapeClosed: dialogClosed, focusRestoredToTrigger: focusRestored }
        if (!dialogClosed || !focusRestored) {
          console.log('⚠️ cancellation dialog accessibility issue', audit.cancelDialog)
        }
      })(), PAGE_TEST_TIMEOUT_MS, 'cancellation dialog @375px')
    } catch (error) {
      audit.pageTimeouts.push({ route: 'cancel-dialog', width: 375, error: String(error) })
      console.error(`✗ FAILED cancellation dialog probe: ${error}`)
    } finally {
      await cancelContext.close().catch(() => {})
    }
    // Motion-allowed spot check (the main pass runs reduced-motion). The hero
    // ambience must actually move, and the route transition must settle.
    console.log('Spot-checking motion-enabled rendering at 1280px')
    const motionContext = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'no-preference' })
    motionContext.setDefaultTimeout(20000)
    try {
      await withTimeout((async () => {
        const motionPage = await motionContext.newPage()
        await motionPage.goto(`${BASE}/`, { waitUntil: 'domcontentloaded' })
        await motionPage.waitForLoadState('load', { timeout: LOAD_STATE_TIMEOUT_MS }).catch(() => {})
        await motionPage.evaluate(() => document.fonts.ready)
        const sample = () => motionPage.evaluate(() => {
          const photo = document.querySelector('.eg-hero-photo-img')
          const letter = document.querySelector('.eg-wordmark--animate .eg-wordmark-letter')
          const route = document.querySelector('.route-enter')
          return {
            photoAnimation: photo ? getComputedStyle(photo).animationName : 'missing',
            photoTransform: photo ? getComputedStyle(photo).transform : 'missing',
            wordmarkOpacity: letter ? getComputedStyle(letter).opacity : 'missing',
            routeOpacity: route ? getComputedStyle(route).opacity : 'missing',
          }
        })
        const before = await sample()
        await motionPage.waitForTimeout(1200)
        const after = await sample()
        await motionPage.screenshot({ path: path.join(SHOTS_DIR, 'home-motion-1280.png'), fullPage: false })
        audit.motion = { reducedMotion: 'no-preference', before, after }
        if (after.photoAnimation === 'none' || after.photoAnimation === 'missing' || before.photoTransform === after.photoTransform) {
          audit.motionIssues.push({ route: '/', width: 1280, kind: 'hero-ambience-not-animating', before, after })
          console.error(`✗ hero ambience did not animate: ${JSON.stringify(audit.motion)}`)
        }
        if (after.wordmarkOpacity !== '1' || after.routeOpacity !== '1') {
          audit.motionIssues.push({ route: '/', width: 1280, kind: 'motion-content-not-visible', before, after })
          console.error(`✗ motion-enabled content stayed hidden: ${JSON.stringify(audit.motion)}`)
        }
        await motionPage.close()
      })(), PAGE_TEST_TIMEOUT_MS, 'motion-enabled spot check')
    } catch (error) {
      audit.pageTimeouts.push({ route: 'motion-spot-check', width: 1280, error: String(error) })
      console.error(`✗ FAILED motion-enabled spot check: ${error}`)
    } finally {
      await motionContext.close().catch(() => {})
    }
    await browser.close()
    browser = null

    fs.writeFileSync(path.join(SHOTS_DIR, 'visual-audit.json'), JSON.stringify(audit, null, 2))
    const pagesWithViolations = audit.pages.length
    console.log(`\nVisual audit complete: ${WIDTHS.length * pages.length} screenshots, ${pagesWithViolations} page/width combos with axe violations, ${audit.overflow.length} overflow issues, ${audit.smallTargets.length} small-target reports, ${pageErrors.length} browser runtime errors, ${audit.pageTimeouts.length} timed-out/failed captures, ${audit.motionIssues.length} motion issues.`)
    if (pagesWithViolations || audit.overflow.length || audit.smallTargets.length || pageErrors.length || audit.pageTimeouts.length || audit.motionIssues.length) exitCode = 1
  } finally {
    clearTimeout(watchdog)
    if (browser) await browser.close().catch(() => {})
    if (server.exitCode === null && server.signalCode === null) {
      const exited = new Promise((resolve) => server.once('exit', resolve))
      server.kill()
      await exited
    }
    await prisma.$disconnect()
  }

  process.exitCode = exitCode
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
