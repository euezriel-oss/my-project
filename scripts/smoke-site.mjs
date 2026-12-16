/**
 * Whole-site HTTP smoke pass against the production build.
 *
 * Read-only: no logins, no writes, uses the existing .env database. Covers
 * every public page, every signed-out protected page, the security headers,
 * and unauthenticated API responses.
 *
 *   npm run build && node scripts/smoke-site.mjs
 */
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 3102;
const BASE = `http://127.0.0.1:${PORT}`;

const PUBLIC_PAGES = ['/', '/packages', '/gallery', '/about', '/contact', '/login', '/register'];
const PROTECTED_PAGES = [
  '/change-password',
  '/client/dashboard', '/client/bookings', '/client/custom-plan', '/client/chat',
  '/client/notifications', '/client/payment/some-booking', '/client/profile',
  '/client/receipts', '/client/schedule',
  '/owner/dashboard', '/owner/bookings', '/owner/calendar', '/owner/chat',
  '/owner/clients', '/owner/gallery', '/owner/inventory', '/owner/notifications',
  '/owner/packages', '/owner/payments', '/owner/preparation', '/owner/ratings',
  '/owner/receipts', '/owner/reports', '/owner/settings', '/owner/sub-admins', '/owner/venues',
  '/sub-admin/dashboard', '/sub-admin/schedule', '/sub-admin/notifications', '/sub-admin/profile',
];
const PRIVATE_APIS = [
  '/api/bookings', '/api/payments', '/api/receipts', '/api/chat', '/api/chat/unread',
  '/api/notifications', '/api/settings', '/api/blocked-dates', '/api/owner/dashboard',
  '/api/owner/clients', '/api/owner/inventory', '/api/owner/preparation',
  '/api/reports?type=bookings', '/api/sub-admins', '/api/sub-admin-notifications', '/api/schedule',
];
const PUBLIC_APIS = ['/api/packages', '/api/add-ons', '/api/gallery', '/api/ratings', '/api/settings/public', '/api/availability', '/api/auth/me'];

let failures = 0;
function check(label, ok, detail = '') {
  if (ok) {
    console.log(`  ✅ ${label}`);
  } else {
    failures += 1;
    console.log(`  ❌ ${label}${detail ? ` — ${detail}` : ''}`);
  }
}

async function waitForServer(timeoutMs = 90000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(`${BASE}/login`, { redirect: 'manual' });
      if (response.status > 0) return;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error('Smoke server never became ready');
}

async function main() {
  const nextBin = path.join(root, 'node_modules', 'next', 'dist', 'bin', 'next');
  const server = spawn(process.execPath, [nextBin, 'start', '-p', String(PORT), '-H', '127.0.0.1'], {
    cwd: root,
    env: process.env,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  server.stdout.on('data', () => {});
  server.stderr.on('data', (chunk) => process.stderr.write(chunk));

  try {
    console.log('[smoke] waiting for production server…');
    await waitForServer();

    console.log('\n[smoke] public pages render');
    for (const page of PUBLIC_PAGES) {
      const response = await fetch(`${BASE}${page}`);
      const html = await response.text();
      check(`${page} → 200 HTML`, response.status === 200 && html.includes('<html') && !html.includes('Application error'), `status ${response.status}`);
    }

    console.log('\n[smoke] security headers');
    const home = await fetch(`${BASE}/`);
    const h = home.headers;
    check('X-Frame-Options: DENY', h.get('x-frame-options') === 'DENY', h.get('x-frame-options') || 'missing');
    check("CSP frame-ancestors 'none'", (h.get('content-security-policy') || '').includes("frame-ancestors 'none'"), h.get('content-security-policy') || 'missing');
    check('X-Content-Type-Options: nosniff', h.get('x-content-type-options') === 'nosniff');
    check('Referrer-Policy set', h.get('referrer-policy') === 'strict-origin-when-cross-origin');
    check('Permissions-Policy set', Boolean(h.get('permissions-policy')));
    check('HSTS set on production build', Boolean(h.get('strict-transport-security')));

    console.log('\n[smoke] signed-out protected pages redirect to login');
    for (const page of PROTECTED_PAGES) {
      const response = await fetch(`${BASE}${page}`, { redirect: 'manual' });
      const location = response.headers.get('location') || '';
      check(`${page} → login redirect`, [307, 308, 302].includes(response.status) && location.includes('/login'), `status ${response.status}, location ${location || 'none'}`);
    }

    console.log('\n[smoke] private APIs reject anonymous callers');
    for (const api of PRIVATE_APIS) {
      const response = await fetch(`${BASE}${api}`);
      check(`${api} → 401`, response.status === 401, `status ${response.status}`);
    }

    console.log('\n[smoke] public APIs answer without leaking internals');
    for (const api of PUBLIC_APIS) {
      const response = await fetch(`${BASE}${api}`);
      const text = await response.text();
      check(`${api} → 200`, response.status === 200, `status ${response.status}`);
      check(`${api} has no password/SMTP secrets`, !/passwordHash|smtp_pass|SMTP_PASS/i.test(text));
    }

    console.log('\n[smoke] mutating routes require a session');
    const mutations = [
      ['/api/bookings', 'POST', {}],
      ['/api/settings', 'PATCH', { DOWN_PAYMENT_PERCENTAGE: 50 }],
      ['/api/gallery', 'POST', null],
      ['/api/blocked-dates', 'POST', { date: '2030-01-01' }],
    ];
    for (const [api, method, body] of mutations) {
      const response = await fetch(`${BASE}${api}`, {
        method,
        ...(body ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}),
      });
      check(`${method} ${api} → 401`, response.status === 401, `status ${response.status}`);
    }
  } finally {
    server.kill();
  }

  console.log(failures === 0 ? '\n[smoke] 🎉 ALL SMOKE CHECKS PASSED' : `\n[smoke] ${failures} CHECK(S) FAILED`);
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((error) => {
  console.error('[smoke] fatal:', error);
  process.exit(1);
});
