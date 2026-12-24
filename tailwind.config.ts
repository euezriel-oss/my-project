import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // Base surfaces — warm-paper-walnut palette
        background: 'var(--color-background)',
        surface: 'var(--color-surface)',
        paper: 'var(--color-paper)',

        // Ink hierarchy
        ink: {
          DEFAULT: 'var(--color-ink)',
          secondary: 'var(--color-ink-secondary)',
          body: 'var(--color-ink-body)',
          note: 'var(--color-ink-note)',
          muted: 'var(--color-ink-muted)',
        },

        // Border / rule tones
        border: 'var(--color-border)',
        rule: 'var(--color-rule)',

        // Brand register — walnut accent
        brand: {
          accent: {
            DEFAULT: 'var(--color-brand-accent)',
            hover: 'var(--color-brand-accent-hover)',
            tint: 'var(--color-brand-accent-tint)',
            ink: 'var(--color-brand-accent-ink)',
          },
        },

        // Inverse (dark-band) surfaces
        inv: {
          bg: 'var(--color-inv-bg)',
          surface: 'var(--color-inv-surface)',
          ink: 'var(--color-inv-ink)',
          muted: 'var(--color-inv-muted)',
        },

        // Warm gray shades
        gray: {
          50: 'var(--color-background)',
          100: 'var(--color-paper-shade)',
          200: 'var(--color-paper-deep)',
        },
      },
      fontFamily: {
        display: ['var(--font-rethink)', 'sans-serif'],
        sans: ['var(--font-rethink)', 'sans-serif'],
      },
      borderRadius: {
        utility: 'var(--radius-utility)',
        control: 'var(--radius-control)',
        icon: 'var(--radius-icon)',
        card: 'var(--radius-card)',
        cta: 'var(--radius-cta)',
        pill: 'var(--radius-pill)',
      },
      boxShadow: {
        soft: 'var(--shadow-soft)',
        'soft-hover': 'var(--shadow-soft-hover)',
      },
      transitionDuration: {
        fast: 'var(--duration-fast)',
        base: 'var(--duration-base)',
        slow: 'var(--duration-slow)',
      },
      transitionTimingFunction: {
        'ease-out-strong': 'var(--ease-out-strong)',
        'ease-in-out-strong': 'var(--ease-in-out-strong)',
      },
    },
  },
  plugins: [],
}
export default config