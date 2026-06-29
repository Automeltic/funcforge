/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,ts,tsx,jsx,mdx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#eef6ff',
          100: '#d9eaff',
          200: '#bcdaff',
          300: '#8ec1ff',
          400: '#599dff',
          500: '#3377ff',
          600: '#1f57f5',
          700: '#1843e1',
          800: '#1a39b6',
          900: '#1c358f',
        },
      },
    },
  },
  plugins: [],
};