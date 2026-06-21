/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        cyber: {
          bg: "#060913",         // Deep SOC space background
          card: "rgba(16, 24, 48, 0.45)", // Glassmorphic card
          border: "rgba(0, 242, 254, 0.15)", // Cyan translucent border
          cyan: "#00f2fe",       // Neon Cyan glow
          green: "#05ffc0",      // Neon Green status safe
          purple: "#9b51e0",     // Neon Purple scanner tag
          red: "#ff3b30",        // Critical alert Red
          orange: "#ff9500",     // High warning Orange
          yellow: "#ffcc00",     // Medium caution Yellow
          text: "#a5b4fc",       // High contrast text (indigo light)
        }
      },
      boxShadow: {
        'glow-cyan': '0 0 15px rgba(0, 242, 254, 0.25)',
        'glow-green': '0 0 15px rgba(5, 255, 192, 0.25)',
        'glow-red': '0 0 15px rgba(255, 59, 48, 0.35)',
      },
      backgroundImage: {
        'grid-pattern': "radial-gradient(circle, rgba(0, 242, 254, 0.08) 1px, transparent 1px)",
      }
    },
  },
  plugins: [],
}
