import classNames from './scripts/tailwind-extract.mjs';

/** @type {import('tailwindcss').Config} */
export default {
  content: {
    files: [
      "./index.html",
      "./src/**/*.{js,ts,jsx,tsx}",
      // Tutorial projects may have their own installed dependencies.
      "!./src/**/node_modules/**",
      // Megabytes with no class names of the app's own.
      "!./src/docs/**",
      "!./src/**/*.test.*",
      "!./src/data/codebaseGraph.js",
      "!./src/posts/manifest.ts",
      "!./src/labs/game-studio/runtime/dist/**",
    ],
    extract: { html: classNames, js: classNames, jsx: classNames, ts: classNames, tsx: classNames },
  },
  // Python slicing in lesson prose is not a Tailwind arbitrary CSS property.
  blocklist: ["[-3:-1]"],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: {
          50: 'rgb(var(--tw-custom-brand-50) / <alpha-value>)',
          100: 'rgb(var(--tw-custom-brand-100) / <alpha-value>)',
          200: 'rgb(var(--tw-custom-brand-200) / <alpha-value>)',
          300: 'rgb(var(--tw-custom-brand-300) / <alpha-value>)',
          400: 'rgb(var(--tw-custom-brand-400) / <alpha-value>)',
          500: 'rgb(var(--tw-custom-brand-500) / <alpha-value>)',
          600: 'rgb(var(--tw-custom-brand-600) / <alpha-value>)',
          700: 'rgb(var(--tw-custom-brand-700) / <alpha-value>)',
          800: 'rgb(var(--tw-custom-brand-800) / <alpha-value>)',
          900: 'rgb(var(--tw-custom-brand-900) / <alpha-value>)',
          950: 'rgb(var(--tw-custom-brand-950) / <alpha-value>)',
        },
        slate: {
          50: 'rgb(var(--tw-custom-slate-50) / <alpha-value>)',
          100: 'rgb(var(--tw-custom-slate-100) / <alpha-value>)',
          200: 'rgb(var(--tw-custom-slate-200) / <alpha-value>)',
          300: 'rgb(var(--tw-custom-slate-300) / <alpha-value>)',
          400: 'rgb(var(--tw-custom-slate-400) / <alpha-value>)',
          500: 'rgb(var(--tw-custom-slate-500) / <alpha-value>)',
          600: 'rgb(var(--tw-custom-slate-600) / <alpha-value>)',
          700: 'rgb(var(--tw-custom-slate-700) / <alpha-value>)',
          800: 'rgb(var(--tw-custom-slate-800) / <alpha-value>)',
          900: 'rgb(var(--tw-custom-slate-900) / <alpha-value>)',
          950: 'rgb(var(--tw-custom-slate-950) / <alpha-value>)',
        },
        sky: {
          50: 'rgb(var(--tw-custom-sky-50) / <alpha-value>)',
          100: 'rgb(var(--tw-custom-sky-100) / <alpha-value>)',
          200: 'rgb(var(--tw-custom-sky-200) / <alpha-value>)',
          300: 'rgb(var(--tw-custom-sky-300) / <alpha-value>)',
          400: 'rgb(var(--tw-custom-sky-400) / <alpha-value>)',
          500: 'rgb(var(--tw-custom-sky-500) / <alpha-value>)',
          600: 'rgb(var(--tw-custom-sky-600) / <alpha-value>)',
          700: 'rgb(var(--tw-custom-sky-700) / <alpha-value>)',
          800: 'rgb(var(--tw-custom-sky-800) / <alpha-value>)',
          900: 'rgb(var(--tw-custom-sky-900) / <alpha-value>)',
          950: 'rgb(var(--tw-custom-sky-950) / <alpha-value>)',
        },
        // The app's colours by purpose (src/styles/theme-tokens.css): bg-app-panel, text-app-muted, ...
        app: {
          bg: 'var(--app-bg)',
          panel: 'var(--app-panel)',
          sunk: 'var(--app-sunk)',
          line: 'var(--app-line)',
          'line-strong': 'var(--app-line-strong)',
          text: 'var(--app-text)',
          muted: 'var(--app-muted)',
          accent: 'var(--app-accent)',
          'on-accent': 'var(--app-on-accent)',
          'accent-soft': 'var(--app-accent-soft)',
          ok: 'var(--app-ok)',
          warn: 'var(--app-warn)',
          error: 'var(--app-error)',
          'chart-teal': 'var(--app-chart-teal)',
          'chart-orange': 'var(--app-chart-orange)',
          'chart-purple': 'var(--app-chart-purple)',
          'chart-red': 'var(--app-chart-red)',
          'chart-blue': 'var(--app-chart-blue)',
          'chart-green': 'var(--app-chart-green)',
          heading: 'var(--app-heading)',
          strong: 'var(--app-strong)',
        },
        // Semantic tokens backed by CSS variables — auto dark-mode aware
        surface:    'var(--color-surface)',
        border:     'var(--color-border)',
        'text-muted': 'var(--color-text-muted)',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
        serif: ['Georgia', 'Cambria', 'serif'],
      },
      typography: (theme) => ({
        DEFAULT: {
          css: {
            color: theme('colors.slate.800'),
            maxWidth: 'none',
          }
        },
        dark: {
          css: {
            color: theme('colors.slate.200'),
          }
        }
      })
    },
  },
  plugins: [
    // `in-wide:` applies when the nearest container is wide enough for side-by-side columns. A lab runs in a
    // window the learner can resize, so `lg:`, which measures the whole screen, is wrong inside one.
    ({ addVariant }) => addVariant('in-wide', '@container (min-width: 54rem)'),
  ],
}
