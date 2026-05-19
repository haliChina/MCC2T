/** @type {import('tailwindcss').Config} */

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    container: {
      center: true,
    },
    extend: {
      colors: {
        mc: {
          green: "#2D5A27",
          "green-light": "#3D7A37",
          "green-dark": "#1D4A17",
          gold: "#C8A45C",
          "gold-light": "#D8B46C",
          "gold-dark": "#A8843C",
          dirt: "#8B5A2B",
          stone: "#7D7D7D",
          "stone-dark": "#4A4A4A",
          grass: "#5D8C3E",
          sky: "#78A7FF",
        },
      },
      fontFamily: {
        pixel: ['"Press Start 2P"', "monospace"],
        mono: ['"JetBrains Mono"', '"Fira Code"', "monospace"],
      },
      animation: {
        "pixel-spin": "pixel-spin 1s steps(8) infinite",
        "pixel-pulse": "pixel-pulse 0.5s steps(4) infinite",
        "float": "float 3s ease-in-out infinite",
        "glow": "glow 2s ease-in-out infinite alternate",
      },
      keyframes: {
        "pixel-spin": {
          "0%": { transform: "rotate(0deg)" },
          "100%": { transform: "rotate(360deg)" },
        },
        "pixel-pulse": {
          "0%, "100%": { opacity: "1" },
          "50%": { opacity: "0.5" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-10px)" },
        },
        glow: {
          "0%": { boxShadow: "0 0 5px #2D5A27, 0 0 10px #2D5A27" },
          "100%": { boxShadow: "0 0 20px #2D5A27, 0 0 30px #3D7A37" },
        },
      },
      boxShadow: {
        pixel: "4px 4px 0px 0px rgba(0, 0, 0, 0.8)",
        "pixel-sm": "2px 2px 0px 0px rgba(0, 0, 0, 0.8)",
        "pixel-inset": "inset 2px 2px 0px 0px rgba(255, 255, 255, 0.1)",
      },
    },
  },
  plugins: [],
};
