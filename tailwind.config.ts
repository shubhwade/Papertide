import type { Config } from "tailwindcss";

// Colours are CSS variables in app/globals.css holding RGB channels, so opacity
// modifiers such as `bg-ink/10` work.
const token = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;
const names = [
  "ground", "inset", "ink", "soft", "line", "brand", "on-brand", "accent", "mark",
  "deep", "on-deep", "soft-deep", "line-deep", "hero", "on-hero", "soft-hero",
  "c1", "c2", "c3", "c4", "c5", "gain", "loss",
];

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ...Object.fromEntries(names.map((name) => [name, token(name)])),
        current: "currentColor",
      },
      opacity: { 88: "0.88" },
      fontFamily: { sans: ["var(--font-geist)", "system-ui", "sans-serif"] },
      transitionTimingFunction: { out: "cubic-bezier(0.16, 1, 0.3, 1)" },
    },
  },
  plugins: [],
};

export default config;
