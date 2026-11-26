/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        ink: {
          DEFAULT: '#16233B',
          900: '#0F1930',
          700: '#233654',
          500: '#43577A',
          300: '#93A3BD',
          100: '#E4E9F1',
        },
        surface: '#F5F6F8',
        jade: {
          DEFAULT: '#0E7A5F',
          tint: '#E9F4EF',
        },
        brass: {
          DEFAULT: '#B08A2E',
          dark: '#8F6E1F',
          tint: '#F7F0DE',
        },
        danger: {
          DEFAULT: '#B42318',
          tint: '#FCEBEA',
        },
        caution: {
          DEFAULT: '#B54708',
          tint: '#FDF1E3',
        },
      },
      fontFamily: {
        display: ['"Space Grotesk"', 'sans-serif'],
        sans: ['Inter', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(15, 25, 48, 0.06)',
        pop: '0 8px 24px rgba(15, 25, 48, 0.12)',
      },
    },
  },
  plugins: [],
}
