/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        stone: {
          950: "#0F0D0A",
          900: "#15130F",
          850: "#1A1712",
          800: "#1E1B16",
          700: "#262219",
          600: "#332D21",
          500: "#473F2D",
          400: "#6B5F47",
          300: "#9C8E70",
          200: "#C9BFA3",
          100: "#E4DDC8",
          50: "#F6F2EA",
        },
        vein: {
          gold: "#C9A35E",
          goldDim: "#8C753F",
          copper: "#A8623F",
          sage: "#7A8B72",
          sageDim: "#566049",
          rose: "#A8526A",
        },
        ink: {
          high: "#F3EEE3",
          DEFAULT: "#EDE8DD",
          mid: "#B9B0A0",
          low: "#7C7464",
        },
      },
      fontFamily: {
        display: ["Fraunces", "ui-serif", "Georgia", "serif"],
        body: ["Inter", "Noto Sans Arabic", "Noto Nastaliq Urdu", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["IBM Plex Mono", "ui-monospace", "SFMono-Regular", "monospace"],
        arabic: ["Noto Kufi Arabic", "Noto Sans Arabic", "Inter", "sans-serif"],
        urdu: ["Noto Nastaliq Urdu", "Noto Sans Arabic", "Inter", "sans-serif"],
      },
      backgroundImage: {
        "vein-texture":
          "radial-gradient(ellipse at 20% 0%, rgba(201,163,94,0.06), transparent 50%), radial-gradient(ellipse at 80% 100%, rgba(122,139,114,0.05), transparent 50%)",
      },
      boxShadow: {
        slab: "0 1px 0 0 rgba(243,238,227,0.04) inset, 0 8px 24px -8px rgba(0,0,0,0.5)",
      },
      animation: {
        "vein-draw": "veinDraw 1.1s ease-out forwards",
        "pulse-soft": "pulseSoft 2.2s ease-in-out infinite",
        shimmer: "shimmer 1.6s linear infinite",
      },
      keyframes: {
        veinDraw: {
          "0%": { strokeDashoffset: "1000", opacity: "0" },
          "8%": { opacity: "1" },
          "100%": { strokeDashoffset: "0", opacity: "1" },
        },
        pulseSoft: {
          "0%, 100%": { opacity: "0.55" },
          "50%": { opacity: "1" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
      },
    },
  },
  plugins: [],
};
