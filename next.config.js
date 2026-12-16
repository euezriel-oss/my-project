/** @type {import('next').NextConfig} */

// Baseline browser protections for every page and API response. The CSP here
// deliberately avoids script-src/style-src: Next.js ships inline bootstrap
// scripts, and tightening those needs a nonce-based policy.
const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  // Clickjacking protection for the owner/sub-admin action pages.
  { key: 'X-Frame-Options', value: 'DENY' },
  {
    key: 'Content-Security-Policy',
    value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'",
  },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  { key: 'Cross-Origin-Resource-Policy', value: 'same-origin' },
]

if (process.env.NODE_ENV === 'production') {
  // Ignored by browsers over plain HTTP; meaningful once the site is on HTTPS.
  securityHeaders.push({ key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' })
}

const nextConfig = {
  images: {
    // All images are local (public/images/gallery/, private-assets/flyers/).
    // No remote patterns needed.
    formats: ['image/avif', 'image/webp'],
  },
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }]
  },
}

module.exports = nextConfig
