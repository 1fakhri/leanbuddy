/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,jsx,ts,tsx}',
    './src/**/*.{js,jsx,ts,tsx}',
  ],
  presets: [require('nativewind/preset')],
  // Use class-based dark mode so Phase 2 can wire a manual toggle without
  // refactoring the config; matches `prefers-color-scheme` behavior when no
  // `dark` class is present on the root.
  darkMode: 'class',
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
