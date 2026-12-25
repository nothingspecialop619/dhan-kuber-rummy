/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        royal: {
          black: '#070709',
          obsidian: '#0D0B12',
          surface: '#14101B',
          elevated: '#1C1626',
          border: '#2F253E',
        },
        gold: {
          light: '#F5DA8A',
          DEFAULT: '#D4AF37',
          antique: '#C5A028',
          deep: '#9A7618',
          dark: '#634A0E',
        },
        emerald: {
          felt: '#0A4D38',
          bright: '#117A58',
          deep: '#052E21',
          glow: '#16A377',
        },
        imperial: {
          purple: '#2D1640',
          light: '#5A2D82',
          accent: '#8B4FC1',
        },
      },
      fontFamily: {
        display: ['"Cinzel"', '"Playfair Display"', '"Noto Serif Devanagari"', 'serif'],
        hindi: ['"Noto Serif Devanagari"', '"Yatra One"', 'serif'],
        sans: ['"Plus Jakarta Sans"', '"Noto Sans Devanagari"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        gold: '0 0 24px rgba(212, 175, 55, 0.25)',
        'gold-lg': '0 0 40px rgba(212, 175, 55, 0.35)',
        card: '0 10px 25px rgba(0, 0, 0, 0.55)',
        table: 'inset 0 0 90px rgba(0, 0, 0, 0.65), 0 20px 60px rgba(0, 0, 0, 0.75)',
      },
      backgroundImage: {
        'royal-radial':
          'radial-gradient(ellipse at top, #2D1640 0%, #0D0B12 45%, #070709 100%)',
        'gold-gradient':
          'linear-gradient(135deg, #F5DA8A 0%, #D4AF37 45%, #9A7618 100%)',
        'gold-text':
          'linear-gradient(180deg, #F8E5A7 0%, #D4AF37 55%, #A67E1E 100%)',
        'emerald-felt':
          'radial-gradient(ellipse at center, #117A58 0%, #0A4D38 55%, #052A1E 100%)',
      },
      keyframes: {
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-8px)' },
        },
        dealIn: {
          '0%': { opacity: '0', transform: 'translateY(-30px) scale(0.85) rotate(-8deg)' },
          '100%': { opacity: '1', transform: 'translateY(0) scale(1) rotate(0deg)' },
        },
        pulseGold: {
          '0%, 100%': { boxShadow: '0 0 0 0 rgba(212, 175, 55, 0.5)' },
          '50%': { boxShadow: '0 0 0 8px rgba(212, 175, 55, 0)' },
        },
      },
      animation: {
        shimmer: 'shimmer 3s linear infinite',
        float: 'float 4s ease-in-out infinite',
        dealIn: 'dealIn 0.35s cubic-bezier(0.22, 1, 0.36, 1) both',
        pulseGold: 'pulseGold 2s infinite',
      },
    },
  },
  plugins: [],
};
