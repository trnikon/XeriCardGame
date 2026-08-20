/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{svelte,ts}'],
  theme: {
    extend: {
      colors: {
        felt: '#1e5c3a',
        'felt-dark': '#0f3522',
        'felt-light': '#2f7a4d',
        gold: '#f7c948',
        'gold-deep': '#d4a017',
      },
      fontFamily: {
        display: ['"Baloo 2"', '"Comic Sans MS"', 'system-ui', 'sans-serif'],
        sans: ['"Nunito"', '"Trebuchet MS"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 6px 14px rgba(0,0,0,0.35), 0 2px 4px rgba(0,0,0,0.25)',
        'card-lift': '0 18px 40px rgba(0,0,0,0.5), 0 6px 14px rgba(0,0,0,0.35)',
        glow: '0 0 0 3px rgba(247,201,72,0.35), 0 0 24px rgba(247,201,72,0.5)',
      },
    },
  },
  plugins: [],
};
