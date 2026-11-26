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
          950: '#050608',
          900: '#0A0C10',
          850: '#0F1217',
          800: '#101216',
          700: '#181C24',
        },
        carbon: {
          900: '#101216',
          800: '#181C24',
          700: '#222834',
          600: '#2D3545',
        },
        'racing-red': {
          DEFAULT: '#E11D2A',
          hover: '#F83B47',
          dark: '#B91C1C',
          50: '#FEF2F2',
          100: '#FEE2E2',
          500: '#E11D2A',
          600: '#DC2626',
          700: '#B91C1C',
          800: '#991B1B',
          900: '#7F1D1D',
          950: '#450A0A',
        },
        chrome: {
          DEFAULT: '#E2E8F0',
          silver: '#C0C7D0',
          pure: '#FFFFFF',
          dark: '#94A3B8',
        },
        titanium: {
          DEFAULT: '#E2E8F0',
          muted: '#94A3B8',
          subtle: '#64748B',
          border: 'rgba(255, 255, 255, 0.08)',
        },
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
        arabic: ['var(--font-cairo)', 'Cairo', 'Tajawal', 'sans-serif'],
      },
      boxShadow: {
        'glow-red': '0 0 25px -5px rgba(225, 29, 42, 0.4)',
        'glow-silver': '0 0 25px -5px rgba(226, 232, 240, 0.2)',
        'luxury-card': '0 10px 30px -10px rgba(0, 0, 0, 0.8)',
      },
    },
  },
  plugins: [],
};

export default config;
