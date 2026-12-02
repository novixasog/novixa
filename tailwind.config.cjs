/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{astro,html,js,jsx,md,mdx,svelte,ts,tsx,vue}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        background: 'rgb(var(--nova-bg) / <alpha-value>)',
        surface: 'rgb(var(--nova-surface) / <alpha-value>)',
        foreground: 'rgb(var(--nova-text) / <alpha-value>)',
        muted: 'rgb(var(--nova-muted) / <alpha-value>)',
        'ui-line': 'rgb(var(--nova-line) / <alpha-value>)',
        border: 'rgb(var(--nova-border) / <alpha-value>)',
        brand: {
          blue: 'rgb(var(--nova-blue) / <alpha-value>)',
          purple: 'rgb(var(--nova-purple) / <alpha-value>)',
        },
        cta: {
          DEFAULT: '#25D366',
          hover: '#1EBE5A',
        },
      },
      fontFamily: {
        heading: ['Montserrat', 'sans-serif'],
        subheading: ['Poppins', 'sans-serif'],
        body: ['Inter', 'sans-serif'],
      },
      backgroundImage: {
        'brand-gradient': 'linear-gradient(135deg, rgb(var(--nova-gradient-start)) 0%, rgb(var(--nova-gradient-end)) 100%)',
        'brand-gradient-radial': 'radial-gradient(circle at 50% 0%, rgb(var(--nova-blue) / 0.18), transparent 60%)',
      },
      boxShadow: {
        'glow-blue': '0 0 32px 0 rgba(0, 184, 255, 0.30)',
        'glow-purple': '0 0 32px 0 rgba(138, 46, 255, 0.30)',
        'glow-cta': '0 0 24px 0 rgba(37, 211, 102, 0.35)',
      },
      borderRadius: {
        xl: '1rem',
        '2xl': '1.5rem',
      },
      animation: {
        'pulse-cta': 'pulse-cta 2.4s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'float-slow': 'float-slow 6s ease-in-out infinite',
      },
      keyframes: {
        'pulse-cta': {
          '0%, 100%': { transform: 'scale(1)', boxShadow: '0 0 0 0 rgba(37,211,102,0.45)' },
          '50%': { transform: 'scale(1.06)', boxShadow: '0 0 0 12px rgba(37,211,102,0)' },
        },
        'float-slow': {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-8px)' },
        },
      },
    },
  },
  plugins: [],
};
