/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
    "./components/**/*.{js,ts,jsx,tsx}",
    "./modules/**/*.{js,ts,jsx,tsx}",
    "./contexts/**/*.{js,ts,jsx,tsx}",
    "./*.tsx"
  ],
  safelist: [
    {
      pattern: /^(bg|text|border)-(blue|fuchsia|indigo|red|green|pink|amber)-(400|500|500\/10|500\/30)$/,
    },
    {
      pattern: /^hover:border-(blue|fuchsia|indigo|red|green|pink|amber)-500$/,
    },
  ],
  theme: {
    extend: {},
  },
  plugins: [],
}