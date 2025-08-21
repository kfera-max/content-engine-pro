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
    extend: {
      colors: {
        brand: {
          bg: '#0B1220',
          surface: '#111827',
          primary: '#3B82F6',
          accent: '#A3E635',
          text: {
            primary: '#FFFFFF',
            secondary: '#D1D5DB',
            muted: '#9CA3AF'
          },
          line: '#1F2937',
          card: '#0F172A'
        }
      },
      fontFamily: {
        heading: ['Inter', 'Pretendard', 'system-ui', 'sans-serif'],
        body: ['SUIT', 'Noto Sans KR', 'system-ui', 'sans-serif']
      }
    },
  },
  plugins: [],
}