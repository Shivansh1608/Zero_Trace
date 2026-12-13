/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        mono: ['"JetBrains Mono"', '"Fira Code"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        os: {
          bg: 'var(--os-bg)',
          surface: 'var(--os-surface)',
          panel: 'var(--os-panel)',
          accent: 'var(--os-accent)',
          accentDim: 'var(--os-accent-dim)',
          cyan: '#22d3ee',
          magenta: '#e879f9',
          danger: '#f43f5e',
          warn: '#f59e0b',
        },
      },
      boxShadow: {
        neon: '0 0 12px var(--os-accent-glow)',
        'neon-strong': '0 0 22px var(--os-accent-glow)',
      },
    },
  },
  plugins: [],
};
