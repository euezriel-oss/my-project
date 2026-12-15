import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { spawn, execFileSync } from 'node:child_process'
import { chromium } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { PrismaClient } from '@prisma/client'

const root = process.cwd()
const output = path.join(root, '.impeccable', 'review')
const db = path.join(root, 'prisma', 'eventguru-landing-visual.db')
const uploads = path.join(root, '.eventguru-landing-visual-uploads')
const base = 'http://127.0.0.1:3105'
const secret = 'eventguru-landing-visual-secret-only'
fs.mkdirSync(output, { recursive: true })
for (const suffix of ['', '-journal', '-wal', '-shm']) fs.rmSync(`${db}${suffix}`, { force: true })
fs.rmSync(uploads, { recursive: true, force: true })
fs.mkdirSync(uploads, { recursive: true })

const env = {
  ...process.env,
  DATABASE_URL: `file:${db.replace(/\\/g, '/')}`,
  PRIVATE_UPLOAD_DIR: uploads,
  NEXTAUTH_SECRET: secret,
  NEXT_TELEMETRY_DISABLED: '1',
  OWNER_TEMP_PASSWORD: 'visual-owner-temp-password-only',
  CLIENT_TEMP_PASSWORD: 'visual-client-temp-password-only',
  SUB_ADMIN_TEMP_PASSWORD: 'visual-sub-admin-temp-password-only',
}
const run = (modulePath, args) => execFileSync(process.execPath, [modulePath, ...args], { cwd: root, env, stdio: ['ignore', 'pipe', 'pipe'] })
run(path.join(root, 'node_modules', 'prisma', 'build', 'index.js'), ['migrate', 'deploy'])
run(path.join(root, 'node_modules', 'tsx', 'dist', 'cli.mjs'), ['prisma/seed.ts'])

const prisma = new PrismaClient({ datasources: { db: { url: env.DATABASE_URL } } })
const nextBin = path.join(root, 'node_modules', 'next', 'dist', 'bin', 'next')
const server = spawn(process.execPath, [nextBin, 'start', '-p', '3105', '-H', '127.0.0.1'], { cwd: root, env, stdio: ['ignore', 'pipe', 'pipe'] })
const serverLog = fs.createWriteStream(path.join(output, 'server.log'), { flags: 'w' })
server.stdout.pipe(serverLog)
server.stderr.pipe(serverLog)

const audit = { widths: [375, 768, 1280], pages: [], navigation: [], consoleErrors: [], failedResponses: [], reducedMotion: null, animation: null }
let browser
let exitCode = 0

function sessionCookie(user) {
  const payload = Buffer.from(JSON.stringify({
    id: user.id, email: user.email, role: user.role, firstName: user.firstName,
    lastName: user.lastName, mustChangePassword: false, isActive: true,
  })).toString('base64url')
  const signature = crypto.createHmac('sha256', secret).update(payload).digest('base64url')
  return `${payload}.${signature}`
}

async function waitForServer() {
  const deadline = Date.now() + 90000
  let lastError
  while (Date.now() < deadline) {
    try { if ((await fetch(`${base}/login`, { redirect: 'manual' })).status > 0) return } catch (error) { lastError = error }
    await new Promise((resolve) => setTimeout(resolve, 400))
  }
  throw new Error(`Server not ready: ${lastError}`)
}

async function axeFor(page, include) {
  let builder = new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
  if (include) builder = builder.include(include)
  const result = await builder.analyze()
  return result.violations.map((violation) => ({
    id: violation.id, impact: violation.impact, help: violation.help,
    nodes: violation.nodes.map((node) => ({ target: node.target, html: node.html, failureSummary: node.failureSummary })),
  }))
}

async function pageMetrics(page) {
  return page.evaluate(() => {
    const visible = (element) => {
      const style = getComputedStyle(element)
      const rect = element.getBoundingClientRect()
      return style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 0 && rect.height > 0
    }
    const targets = Array.from(document.querySelectorAll('.eg-navbar a, .eg-navbar button, .eg-hero a, .eg-final-section a'))
      .filter(visible).map((element) => {
        const rect = element.getBoundingClientRect()
        return { label: (element.getAttribute('aria-label') || element.textContent || '').trim(), width: Math.round(rect.width), height: Math.round(rect.height) }
      }).filter((item) => item.width < 44 || item.height < 44)
    const h1 = document.querySelector('h1')
    const body = getComputedStyle(document.body)
    return {
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      smallTargets: targets,
      h1: h1 ? { text: h1.textContent, fontFamily: getComputedStyle(h1).fontFamily } : null,
      bodyFont: body.fontFamily,
      heroCtas: Array.from(document.querySelectorAll('.eg-hero-actions a')).map((a) => ({ text: a.textContent.trim(), href: a.getAttribute('href'), height: Math.round(a.getBoundingClientRect().height), radius: getComputedStyle(a).borderRadius })),
      wordmarkLetters: document.querySelectorAll('.eg-hero .eg-wordmark-letter').length,
      letterColors: Array.from(document.querySelectorAll('.eg-hero .eg-wordmark-letter')).map((el) => getComputedStyle(el).color),
      glowSizes: Array.from(document.querySelectorAll('.eg-glow')).map((el) => ({ width: Math.round(el.getBoundingClientRect().width), height: Math.round(el.getBoundingClientRect().height), opacity: getComputedStyle(el).opacity })),
    }
  })
}

try {
  await waitForServer()
  const owner = await prisma.user.findUniqueOrThrow({ where: { email: 'e.eventguru@gmail.com' } })
  const client = await prisma.user.findFirstOrThrow({ where: { role: 'CLIENT' } })
  const sub = await prisma.user.findFirstOrThrow({ where: { role: 'SUB_ADMIN' } })
  browser = await chromium.launch(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH } : {})

  for (const width of [375, 768, 1280]) {
    const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: 'no-preference', deviceScaleFactor: 1 })
    const page = await context.newPage()
    page.on('console', (message) => { if (message.type() === 'error') audit.consoleErrors.push({ width, text: message.text() }) })
    page.on('pageerror', (error) => audit.consoleErrors.push({ width, text: String(error) }))
    page.on('response', (response) => {
      if (response.status() >= 400) audit.failedResponses.push({ width, status: response.status(), url: response.url(), resource: response.request().resourceType() })
    })
    page.on('requestfailed', (request) => audit.failedResponses.push({ width, url: request.url(), resource: request.resourceType(), error: request.failure()?.errorText }))
    await page.goto(base, { waitUntil: 'domcontentloaded' })
    await page.locator('.eg-hero .eg-wordmark').waitFor()
    if (width === 375) {
      audit.animation = await page.locator('.eg-hero .eg-wordmark-letter').evaluateAll((elements) => elements.map((element) => {
        const style = getComputedStyle(element)
        return { name: style.animationName, duration: style.animationDuration, delay: style.animationDelay, opacity: style.opacity }
      }))
    }
    await page.waitForLoadState('networkidle', { timeout: 20000 }).catch(() => {})
    await page.waitForTimeout(1300)
    if (width === 375) {
      await page.getByRole('button', { name: 'Pause background animation' }).click()
      const paused = await page.locator('.eg-glow').evaluateAll((elements) => elements.every((element) => getComputedStyle(element).animationPlayState === 'paused'))
      await page.getByRole('button', { name: 'Resume background animation' }).click()
      const resumed = await page.locator('.eg-glow').evaluateAll((elements) => elements.every((element) => getComputedStyle(element).animationPlayState === 'running'))
      audit.motionControl = { paused, resumed }
      if (!paused || !resumed) exitCode = 1
    }
    const metrics = await pageMetrics(page)
    const violations = await axeFor(page)
    audit.pages.push({ width, ...metrics, violations })
    await page.screenshot({ path: path.join(output, `landing-${width}.png`), fullPage: true })
    if (
      metrics.scrollWidth > metrics.innerWidth + 1 || violations.length || metrics.wordmarkLetters !== 9 ||
      metrics.smallTargets.length || metrics.heroCtas.length !== 2 ||
      metrics.heroCtas.some((cta) => cta.height < 44 || cta.radius !== '12px') ||
      metrics.glowSizes.some((glow) => glow.width < 300 || glow.width > 400 || glow.opacity !== '0.12')
    ) exitCode = 1
    await context.close()
  }

  const reduced = await browser.newContext({ viewport: { width: 375, height: 900 }, reducedMotion: 'reduce' })
  const reducedPage = await reduced.newPage()
  await reducedPage.goto(base, { waitUntil: 'networkidle' })
  await reducedPage.locator('.eg-hero').waitFor()
  audit.reducedMotion = await reducedPage.evaluate(() => ({
    letters: Array.from(document.querySelectorAll('.eg-hero .eg-wordmark-letter')).map((element) => ({ opacity: getComputedStyle(element).opacity, transform: getComputedStyle(element).transform, animation: getComputedStyle(element).animationName })),
    glows: Array.from(document.querySelectorAll('.eg-glow')).map((element) => ({ animation: getComputedStyle(element).animationName, opacity: getComputedStyle(element).opacity })),
  }))
  await reducedPage.keyboard.press('Tab')
  const firstFocus = await reducedPage.evaluate(() => ({ tag: document.activeElement?.tagName, label: document.activeElement?.getAttribute('aria-label') || document.activeElement?.textContent?.trim(), outline: getComputedStyle(document.activeElement).outlineWidth }))
  await reducedPage.keyboard.press('Enter')
  const skipLinkTarget = await reducedPage.evaluate(() => ({ hash: window.location.hash, activeId: document.activeElement?.id }))
  await reducedPage.getByRole('button', { name: 'Open menu' }).focus()
  await reducedPage.keyboard.press('Enter')
  const menuOpened = await reducedPage.locator('#mobile-navigation').isVisible()
  await reducedPage.keyboard.press('Escape')
  const menuClosed = !(await reducedPage.locator('#mobile-navigation').isVisible().catch(() => false))
  const focusReturned = await reducedPage.getByRole('button', { name: 'Open menu' }).evaluate((element) => element === document.activeElement)
  audit.mobileKeyboard = { firstFocus, skipLinkTarget, menuOpened, menuClosed, focusReturned }
  const reducedLettersVisible = audit.reducedMotion.letters.every((letter) => letter.opacity === '1' && letter.transform === 'none' && letter.animation === 'none')
  const reducedGlowsStopped = audit.reducedMotion.glows.every((glow) => glow.animation === 'none' && glow.opacity === '0.12')
  if (!reducedLettersVisible || !reducedGlowsStopped || firstFocus.label !== 'Skip to main content' || firstFocus.outline !== '2px' || skipLinkTarget.hash !== '#main-content' || skipLinkTarget.activeId !== 'main-content' || !menuOpened || !menuClosed || !focusReturned) exitCode = 1
  await reducedPage.screenshot({ path: path.join(output, 'landing-375-reduced.png'), fullPage: true })
  await reduced.close()

  for (const [role, user, route] of [['owner', owner, '/owner/dashboard'], ['client', client, '/client/dashboard'], ['sub-admin', sub, '/sub-admin/dashboard']]) {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' })
    await context.addCookies([{ name: 'eventguru_session', value: sessionCookie(user), url: base }])
    const page = await context.newPage()
    await page.goto(`${base}${route}`, { waitUntil: 'networkidle' })
    await page.locator('.eg-navbar').waitFor()
    const labels = await page.locator('.eg-navbar nav').first().locator('a').allTextContents()
    const violations = await axeFor(page, '.eg-navbar')
    const entry = { role, labels, violations }
    if (role === 'owner') {
      await page.getByRole('button', { name: 'More' }).click()
      entry.moreVisible = await page.locator('#owner-more-menu').isVisible()
      await page.screenshot({ path: path.join(output, 'navbar-owner-1280.png'), fullPage: false })
      await page.keyboard.press('Escape')
      entry.moreClosedWithEscape = !(await page.locator('#owner-more-menu').isVisible().catch(() => false))
      entry.moreFocusReturned = await page.getByRole('button', { name: 'More' }).evaluate((element) => element === document.activeElement)
    }
    audit.navigation.push(entry)
    if (violations.length) exitCode = 1
    await context.close()
  }
} catch (error) {
  audit.fatal = String(error?.stack || error)
  exitCode = 1
} finally {
  if (audit.failedResponses.length || audit.consoleErrors.length) exitCode = 1
  if (browser) await browser.close()
  await prisma.$disconnect()
  server.kill('SIGTERM')
  serverLog.end()
  audit.completedAt = new Date().toISOString()
  fs.writeFileSync(path.join(output, 'audit.json'), JSON.stringify(audit, null, 2))
  console.log(JSON.stringify(audit, null, 2))
  process.exitCode = exitCode
}
