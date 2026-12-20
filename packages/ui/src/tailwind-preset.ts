export const smartQuoteTailwindPreset = {
  theme: {
    extend: {
      colors: {
        surface: {
          DEFAULT: 'var(--sq-surface)',
          card: 'var(--sq-card)',
        },
        ink: {
          DEFAULT: 'var(--sq-ink)',
          muted: 'var(--sq-ink-muted)',
        },
        line: {
          DEFAULT: 'var(--sq-line)',
        },
        accent: {
          DEFAULT: 'var(--sq-accent)',
          hover: 'var(--sq-accent-hover)',
          soft: 'var(--sq-accent-soft)',
          focus: 'var(--sq-focus)',
        },
        brand: {
          50: '#f0fdf4',
          100: '#dcfce7',
          500: '#22c55e',
          600: '#16a34a',
          700: '#15803d',
          800: '#166534',
          900: '#14532d',
        },
      },
    },
  },
  plugins: [],
};
