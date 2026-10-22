import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        obsidian: {
          950: '#060709',
          900: '#0B0D11',
          800: '#12151B',
          700: '#181D26',
        },
        carbon: {
          900: '#14171F',
          800: '#1E232E',
          700: '#282F3E',
        },
        gold: {
          DEFAULT: '#D4AF37',
          50: '#FAF6EB',
          100: '#F5EDD6',
          200: '#EBDCB0',
          300: '#E1CA89',
          400: '#D7B963',
          500: '#D4AF37',
          600: '#B89223',
          700: '#8A6D1A',
          800: '#5C4912',
          900: '#2E2409',
        },
        titanium: {
          DEFAULT: '#E2E8F0',
          muted: '#94A3B8',
          border: 'rgba(255, 255, 255, 0.08)',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        arabic: ['Cairo', 'Tajawal', 'sans-serif'],
      },
      boxShadow: {
        'glow-gold': '0 0 25px -5px rgba(212, 175, 55, 0.3)',
        'luxury-card': '0 10px 30px -10px rgba(0, 0, 0, 0.5)',
      },
    },
  },
  plugins: [],
};

export default config;
