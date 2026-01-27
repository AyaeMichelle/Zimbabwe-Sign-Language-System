/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: '#31ff2b',
        secondary: '#00C2C7',
      },
      backgroundImage: {
        'primary-gradient': 'linear-gradient(90deg, #fa02b2, #66FF00)',
        'secondary-gradient': 'linear-gradient(90deg, #FF6B6B, #FFD93D)',
      },
    },
  },
  plugins: [],
};
