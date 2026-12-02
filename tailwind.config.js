/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{vue,js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        'black-deep': '#0A0A0A',
        'black-secondary': '#0D0D0D',
        'black-elevated': '#111111',
        'black-light': '#1A1A1A',
        gold: '#C9A227',
        'gold-vivid': '#D4AF37',
        'gold-light': '#E8C04A',
        'gold-glow': '#E6C77B',
        cream: '#F5E6D3',
        'gray-light': '#E8E6E4',
        brown: '#4A2F1D',
        orange: '#D98C4A',
      },
      fontFamily: {
        display: ['"Bebas Neue"', 'sans-serif'],
        sans: ['"DM Sans"', 'sans-serif'],
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
      },
    },
  },
  plugins: [],
};
