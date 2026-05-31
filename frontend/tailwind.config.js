/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#15171a',
        pot: '#1f7a5c',
        amber: '#c47a22',
      },
    },
  },
  plugins: [],
};
