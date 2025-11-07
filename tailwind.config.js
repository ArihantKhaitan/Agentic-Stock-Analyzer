/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
    "./public/index.html"
  ],
  theme: {
    extend: {
      colors: {
        'apple-blue': '#007AFF',
        'apple-dark-blue': '#005BB5',
      },
    },
  },
  plugins: [],
  important: true,
  corePlugins: {
    preflight: true,
  },
}

