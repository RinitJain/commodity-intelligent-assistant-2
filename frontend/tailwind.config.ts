import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        ink: "#07111f",
        panel: "#0c182a",
        line: "#1b3148",
        mist: "#8da2b8",
        signal: "#74c0fc",
        bullish: "#22c55e",
        bearish: "#f97316",
        alert: "#fbbf24",
      },
      backgroundImage: {
        grid: "radial-gradient(circle at 1px 1px, rgba(148,163,184,0.12) 1px, transparent 0)",
      },
      boxShadow: {
        panel: "0 22px 70px rgba(2, 6, 23, 0.35)",
      },
    },
  },
  plugins: [],
};

export default config;
