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
          obsidian: "#1a1a2e",
          "deep-slate": "#16213e",
          "bedrock": "#0f0f23",
        },
      },
      fontFamily: {
        pixel: ['"Press Start 2P"', "monospace"],
        mono: ['"JetBrains Mono"', '"Fira Code"', "monospace"],
      },
      animation: {
        "pixel-spin": "pixel-spin 1s steps(8) infinite",
        "pixel-pulse": "pixel-pulse 0.5s steps(4) infinite",
        float: "float 3s ease-in-out infinite",
        glow: "glow 2s ease-in-out infinite alternate",
        "fade-in": "fade-in 0.4s ease-out forwards",
        "slide-up": "slide-up 0.5s ease-out forwards",
        "shimmer": "shimmer 2s linear infinite",
        "pixel-float": "pixel-float 6s ease-in-out infinite",
        "border-glow": "border-glow 2s ease-in-out infinite alternate",
        shake: "shake 0.5s ease-in-out",
      },
      keyframes: {
        "pixel-spin": {
          "0%": { transform: "rotate(0deg)" },
          "100%": { transform: "rotate(360deg)" },
        },
        "pixel-pulse": {
          "0%, 100%": { opacity: "1" },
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
        "fade-in": {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        "slide-up": {
          "0%": { opacity: "0", transform: "translateY(16px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        "pixel-float": {
          "0%, 100%": { transform: "translateY(0) scale(1)" },
          "50%": { transform: "translateY(-20px) scale(1.05)" },
        },
        "border-glow": {
          "0%": { borderColor: "#2D5A27" },
          "100%": { borderColor: "#3D7A37" },
        },
        shake: {
          "0%, 100%": { transform: "translateX(0)" },
          "10%, 30%, 50%, 70%, 90%": { transform: "translateX(-4px)" },
          "20%, 40%, 60%, 80%": { transform: "translateX(4px)" },
        },
      },
      boxShadow: {
        pixel: "4px 4px 0px 0px rgba(0, 0, 0, 0.8)",
        "pixel-sm": "2px 2px 0px 0px rgba(0, 0, 0, 0.8)",
        "pixel-inset": "inset 2px 2px 0px 0px rgba(255, 255, 255, 0.1)",
        "glow-green": "0 0 15px rgba(45, 90, 39, 0.4), 0 0 30px rgba(45, 90, 39, 0.2)",
        "glow-gold": "0 0 15px rgba(200, 164, 92, 0.3), 0 0 30px rgba(200, 164, 92, 0.15)",
        "glow-red": "0 0 15px rgba(220, 38, 38, 0.4), 0 0 30px rgba(220, 38, 38, 0.2)",
      },
      backgroundImage: {
        "pixel-grid":
          "linear-gradient(rgba(45, 90, 39, 0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(45, 90, 39, 0.03) 1px, transparent 1px)",
        "shimmer-gradient":
          "linear-gradient(90deg, transparent 0%, rgba(200, 164, 92, 0.15) 50%, transparent 100%)",
      },
      backgroundSize: {
        "pixel-grid": "16px 16px",
      },
    },
  },
  plugins: [],
};
