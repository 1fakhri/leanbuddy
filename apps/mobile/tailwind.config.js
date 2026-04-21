/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,jsx,ts,tsx}',
    './src/**/*.{js,jsx,ts,tsx}',
  ],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        // Brand neutrals — full palette comes with mascot work in Phase 2
        'brand-ink': '#0F172A',
        'brand-paper': '#FAFAF9',
      },
    },
  },
  plugins: [],
}
