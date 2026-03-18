/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['DM Sans', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      colors: {
        background: 'hsl(222, 47%, 6%)',
        card: 'hsl(222, 47%, 9%)',
        'card-elevated': 'hsl(222, 47%, 12%)',
        border: 'hsl(222, 30%, 18%)',
        input: 'hsl(222, 30%, 14%)',
        primary: {
          DEFAULT: 'hsl(38, 92%, 50%)',
          foreground: 'hsl(222, 47%, 6%)',
        },
        secondary: {
          DEFAULT: 'hsl(217, 91%, 60%)',
          foreground: 'hsl(210, 40%, 95%)',
        },
        muted: {
          DEFAULT: 'hsl(222, 30%, 22%)',
          foreground: 'hsl(215, 20%, 55%)',
        },
        foreground: 'hsl(210, 40%, 95%)',
        destructive: 'hsl(0, 84%, 60%)',
        success: 'hsl(142, 71%, 45%)',
        warning: 'hsl(38, 92%, 50%)',
      },
      borderRadius: {
        DEFAULT: '0.75rem',
        sm: '0.5rem',
        md: '0.75rem',
        lg: '1rem',
        xl: '1.25rem',
        '2xl': '1.5rem',
      },
      animation: {
        'ball-reveal': 'ball-reveal 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) forwards',
        'pulse-glow': 'pulse-glow 2s ease-in-out infinite',
        shimmer: 'shimmer 1.5s infinite',
        'fade-in': 'fadeIn 0.3s ease forwards',
        'slide-up': 'slideUp 0.3s ease forwards',
      },
      keyframes: {
        fadeIn: {
          from: { opacity: '0', transform: 'translateY(8px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        slideUp: {
          from: { opacity: '0', transform: 'translateY(20px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
      },
    },
  },
  plugins: [require('@tailwindcss/typography')],
};