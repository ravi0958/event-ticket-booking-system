/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        canvas: '#F8F9F7',
        surface: '#FFFFFF',
        line: '#E6E9E4',
        ink: '#1C211E',
        muted: '#66706A',
        // Change these three to re-theme the whole app.
        accent: { DEFAULT: '#2F6B55', hover: '#24543F', soft: '#EBF3EF' },
        warn: { DEFAULT: '#8A5A12', soft: '#FBF3E4' },
        off: { DEFAULT: '#626863', soft: '#EFF1EE' },
        danger: { DEFAULT: '#8F3D32', soft: '#F8EEEC' },
      },
      fontFamily: { sans: ['"Plus Jakarta Sans"', 'sans-serif'] },
      boxShadow: { lift: '0 8px 24px -12px rgba(28, 33, 30, 0.16)' },
    },
  },
  plugins: [],
};
