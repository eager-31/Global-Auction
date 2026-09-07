/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#0b0a08',
        elevated: '#100e0b',
        surface: '#16130d',
        'surface-2': '#1e1a12',
        hair: 'rgba(255,255,255,0.09)',
        'hair-strong': 'rgba(255,255,255,0.16)',
        ink: {
          DEFAULT: '#efe9dd',
          dim: '#a49d8d',
          mute: '#6d6656',
        },
        accent: {
          DEFAULT: '#c6a15b',
          hover: '#d8b571',
          soft: 'rgba(198,161,91,0.14)',
          line: 'rgba(198,161,91,0.35)',
        },
        live: '#d98a3d',
        danger: '#d9605a',
        ok: '#7fae76',
      },
      fontFamily: {
        serif: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
      },
      maxWidth: {
        shell: '1240px',
      },
      boxShadow: {
        lift: '0 24px 60px -28px rgba(0,0,0,0.8)',
      },
      keyframes: {
        pulse: {
          '0%': { boxShadow: '0 0 0 0 rgba(217,138,61,0.5)' },
          '70%': { boxShadow: '0 0 0 7px rgba(217,138,61,0)' },
          '100%': { boxShadow: '0 0 0 0 rgba(217,138,61,0)' },
        },
        rise: {
          from: { opacity: '0', transform: 'translateY(14px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        flash: {
          '0%': { color: '#c6a15b', textShadow: '0 0 18px rgba(198,161,91,0.14)' },
          '100%': { color: 'inherit', textShadow: 'none' },
        },
        shimmer: { to: { backgroundPosition: '-200% 0' } },
      },
      animation: {
        pulse: 'pulse 1.8s cubic-bezier(0.22,0.61,0.36,1) infinite',
        rise: 'rise 0.5s cubic-bezier(0.22,0.61,0.36,1) both',
        flash: 'flash 1s cubic-bezier(0.22,0.61,0.36,1)',
        shimmer: 'shimmer 1.4s linear infinite',
      },
    },
  },
  plugins: [],
};
