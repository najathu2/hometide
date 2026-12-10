import type { Config } from 'tailwindcss';

const v = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: ['class'],
  theme: {
    extend: {
      colors: {
        bg: v('bg'), surface: v('surface'), ink: v('ink'), muted: v('muted'), line: v('line'),
        primary: v('primary'), 'on-primary': v('on-primary'), soft: v('soft'), accent: v('accent'),
        warn: v('warn'), 'warn-soft': v('warn-soft'), good: v('good'), 'good-soft': v('good-soft'),
        meal: v('meal'), 'meal-soft': v('meal-soft'), grocery: v('grocery'), 'grocery-soft': v('grocery-soft'),
        clean: v('clean'), 'clean-soft': v('clean-soft'), recipe: v('recipe'), 'recipe-soft': v('recipe-soft'),
      },
      fontFamily: {
        display: ['"Fraunces Variable"', 'Georgia', 'serif'],
        sans: ['"Inter Variable"', 'system-ui', 'sans-serif'],
      },
      borderRadius: { card: '18px' },
      boxShadow: { lift: '0 1px 2px rgb(0 0 0 / 0.04), 0 12px 32px rgb(0 0 0 / 0.10)' },
      minHeight: { tap: '44px' },
      minWidth: { tap: '44px' },
    },
  },
  plugins: [],
} satisfies Config;
