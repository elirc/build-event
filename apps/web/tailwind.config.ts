import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#17201b',
        moss: '#3b6d57',
        clay: '#c86645',
        marigold: '#e7a83f',
        paper: '#f7f4ee',
      },
      boxShadow: {
        soft: '0 12px 30px rgba(23, 32, 27, 0.08)',
      },
    },
  },
  plugins: [],
};

export default config;
