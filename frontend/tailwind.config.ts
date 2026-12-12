import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        spark: {
          bg: '#0D0714',
          card: '#1B1028',
          purple: '#7C22CE',
          'deep-purple': '#350B54',
          lime: '#DFFF35',
          text: '#F8F7FC',
          muted: '#B4A9C5',
          border: '#382749',
          success: '#22C55E',
          error: '#EF4444',
          warning: '#F59E0B',
        },
      },
      fontFamily: {
        display: ['"Space Grotesk"', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};

export default config;
