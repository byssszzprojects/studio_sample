/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    screens: {
      sm: '600px',
      md: '768px',
      lg: '1024px',
      xl: '1200px',
    },
    extend: {
      colors: {
        paper: '#F3F2F0',
        panel: '#FFFFFF',
        fill: '#EBEBEB',
        ink: '#111319',
        muted: '#8A8A8A',
        accent: '#F73326',
        inverse: '#111319',
        'accent-deep': '#B81C13',
      },
      fontFamily: {
        display: ['"Inter Tight"', 'Helvetica Neue', 'Arial', 'sans-serif'],
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
        sans: ['Inter', 'Helvetica Neue', 'Arial', 'sans-serif'],
      },
      fontSize: {
        'display-1': ['170px', { lineHeight: '0.85', letterSpacing: '-0.03em', fontWeight: '700' }],
        'display-2': ['101px', { lineHeight: '0.85', letterSpacing: '-0.03em', fontWeight: '700' }],
        'display-3': ['42px', { lineHeight: '0.95', letterSpacing: '-0.03em', fontWeight: '700' }],
        'display-1-m': ['64px', { lineHeight: '0.85', letterSpacing: '-0.03em', fontWeight: '700' }],
        'display-2-m': ['40px', { lineHeight: '0.9', letterSpacing: '-0.03em', fontWeight: '700' }],
        'display-3-m': ['28px', { lineHeight: '0.95', letterSpacing: '-0.03em', fontWeight: '700' }],
        'mono-12': ['12px', { lineHeight: '1.4', letterSpacing: '0.12em' }],
        'mono-10': ['10px', { lineHeight: '1.4', letterSpacing: '0.12em' }],
      },
      borderRadius: {
        btn: '4px',
        pill: '9999px',
      },
      spacing: {
        section: '170px',
        margin: '32px',
        gutter: '10px',
      },
      transitionTimingFunction: {
        editorial: 'cubic-bezier(0.65, 0, 0.35, 1)',
      },
      maxWidth: {
        frame: '1600px',
      },
    },
  },
  plugins: [],
}
