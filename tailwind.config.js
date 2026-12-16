/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        obsidian: '#0B0F19',
        surface: '#131A2A',
        surfaceHover: '#1A2337',
        borderSubtle: '#1E293B',
        tunnelBg: '#09090b',
      },
      keyframes: {
        floatUp: {
          '0%': { opacity: '1', transform: 'translateY(0) scale(0.95)' },
          '20%': { opacity: '1', transform: 'translateY(-12px) scale(1.08)' },
          '100%': { opacity: '0', transform: 'translateY(-48px) scale(1)' },
        },
        pulseGlow: {
          '0%, 100%': { boxShadow: '0 0 15px rgba(245, 158, 11, 0.35), inset 0 0 10px rgba(245, 158, 11, 0.15)' },
          '50%': { boxShadow: '0 0 28px rgba(245, 158, 11, 0.7), inset 0 0 16px rgba(245, 158, 11, 0.25)' },
        },
        bossHit: {
          '0%, 100%': { transform: 'translateX(0)' },
          '20%': { transform: 'translateX(-6px) rotate(-0.5deg)' },
          '40%': { transform: 'translateX(6px) rotate(0.5deg)' },
          '60%': { transform: 'translateX(-4px)' },
          '80%': { transform: 'translateX(4px)' },
        },
        celebrationPop: {
          '0%': { opacity: '0', transform: 'scale(0.85) translateY(8px)' },
          '60%': { opacity: '1', transform: 'scale(1.04) translateY(-2px)' },
          '100%': { opacity: '1', transform: 'scale(1) translateY(0)' },
        },
        shieldScan: {
          '0%, 100%': { opacity: '0.55', transform: 'scale(0.97)' },
          '50%': { opacity: '1', transform: 'scale(1.03)' },
        },
        gentleNudge: {
          '0%, 100%': { transform: 'translateX(0)' },
          '25%': { transform: 'translateX(-4px)' },
          '50%': { transform: 'translateX(4px)' },
          '75%': { transform: 'translateX(-2px)' },
        },
        shimmerSweep: {
          '0%': { transform: 'translateX(-100%)' },
          '100%': { transform: 'translateX(100%)' },
        }
      },
      animation: {
        'float-up': 'floatUp 1.25s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'pulse-glow': 'pulseGlow 2s infinite ease-in-out',
        'boss-hit': 'bossHit 0.35s ease-in-out',
        'celebration-pop': 'celebrationPop 0.45s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'shield-scan': 'shieldScan 1.1s ease-in-out infinite',
        'gentle-nudge': 'gentleNudge 0.35s ease-in-out',
        'shimmer-sweep': 'shimmerSweep 1.6s ease-in-out infinite',
      }
    },
  },
  plugins: [],
}
