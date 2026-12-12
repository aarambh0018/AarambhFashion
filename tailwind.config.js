/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ivory: '#FAF8F5',
        sand: '#F3EEE7',
        accent: {
          DEFAULT: '#7C2D12',
          hover: '#5E210C',
          light: '#F8EFEA',
          gold: '#9A6B2F',
        },
        charcoal: '#1C1917',
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        serif: ['"Playfair Display"', 'Georgia', 'serif'],
      },
    },
  },
  plugins: [],
};
