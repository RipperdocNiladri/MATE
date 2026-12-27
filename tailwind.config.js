/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['Manrope', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['Geist Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        canvas: 'var(--bg-canvas)',
        surface: 'var(--bg-surface)',
        'surface-secondary': 'var(--bg-secondary)',
        'surface-warm': 'var(--bg-warm)',
        border: 'var(--border-color)',
        primary: {
          DEFAULT: 'var(--color-primary)',
          hover: 'var(--color-primary-hover)',
          foreground: 'var(--color-primary-fg)',
        },
        secondary: {
          DEFAULT: 'var(--color-secondary)',
          hover: 'var(--color-secondary-hover)',
          foreground: 'var(--color-secondary-fg)',
        },
        ink: {
          DEFAULT: 'var(--text-primary)',
          muted: 'var(--text-secondary)',
        },
        pastel: {
          sage: 'var(--pastel-sage)',
          'sage-soft': 'var(--pastel-sage-soft)',
          'sage-ink': 'var(--pastel-sage-ink)',
          sky: 'var(--pastel-sky)',
          'sky-soft': 'var(--pastel-sky-soft)',
          'sky-ink': 'var(--pastel-sky-ink)',
          lavender: 'var(--pastel-lavender)',
          'lavender-soft': 'var(--pastel-lavender-soft)',
          'lavender-ink': 'var(--pastel-lavender-ink)',
          peach: 'var(--pastel-peach)',
          'peach-soft': 'var(--pastel-peach-soft)',
          'peach-ink': 'var(--pastel-peach-ink)',
        },
      },
      borderRadius: {
        card: '14px',
        btn: '9px',
      },
      boxShadow: {
        subtle: '0 1px 2px rgba(32, 37, 43, 0.04)',
        popover: '0 8px 24px rgba(32, 37, 43, 0.08)',
      },
    },
  },
  plugins: [],
};
