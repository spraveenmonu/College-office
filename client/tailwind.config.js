/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#eef4ff',
          100: '#dce7ff',
          200: '#c0d4ff',
          300: '#95b6ff',
          400: '#648eff',
          500: '#3f67f8',
          600: '#2948ed',
          700: '#2035d9',
          800: '#202fb0',
          900: '#202d8a',
        },
      },
    },
  },
  plugins: [],
};
