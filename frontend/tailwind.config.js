/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // KMY Navy (primary brand)
        navy: {
          950: '#060810',
          900: '#0A0C1A',
          800: '#0D0E18',
          700: '#13152A',
          600: '#1A1D35',
          500: '#1B3A6B',
          400: '#2A4A7F',
          300: '#4A6FA5',
          200: '#7FA3CC',
          100: '#B5CCDF',
          50:  '#E8EDF5',
        },
        // KMY Gold (accent)
        gold: {
          900: '#4A3200',
          800: '#7A5200',
          700: '#A37000',
          600: '#C9A84C',
          500: '#D4B86A',
          400: '#DFC888',
          300: '#EAD8A6',
          200: '#F2E8C8',
          100: '#F8F3E5',
          50:  '#FDFAF2',
        },
        // Semantic
        bull:  '#1D9E75',
        bear:  '#D85A30',
        high:  '#E74C3C',
        med:   '#F1C40F',
        low:   '#2ECC71',
      },
      fontFamily: {
        sans: ['DM Sans', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
        display: ['Playfair Display', 'Georgia', 'serif'],
      },
      boxShadow: {
        'card-dark': '0 4px 24px rgba(0,0,0,0.40)',
        'card-light': '0 4px 24px rgba(26,30,46,0.10)',
        'modal-dark': '0 8px 48px rgba(0,0,0,0.60)',
        'modal-light': '0 8px 48px rgba(26,30,46,0.18)',
      },
    },
  },
  plugins: [],
};
