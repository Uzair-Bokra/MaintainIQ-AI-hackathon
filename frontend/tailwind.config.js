/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        ink: {
          DEFAULT: "#14181B",
          panel: "#1C2228",
          border: "#2A323A",
        },
        surface: "#F3F1EC",
        amber: {
          DEFAULT: "#F5A623",
          dark: "#C97F0D",
        },
        ok: "#3FB27F",
        warn: "#F5A623",
        danger: "#E5484D",
        muted: "#8B95A1",
      },
      fontFamily: {
        display: ["'Space Grotesk'", "sans-serif"],
        body: ["'Inter'", "sans-serif"],
        mono: ["'IBM Plex Mono'", "monospace"],
      },
      backgroundImage: {
        "hazard-stripe":
          "repeating-linear-gradient(45deg, #F5A623, #F5A623 10px, #14181B 10px, #14181B 20px)",
      },
    },
  },
  plugins: [],
};
