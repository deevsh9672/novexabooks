import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        obsidian: {
          DEFAULT: "#0A0A0D",
          50: "#18181F",
          100: "#121217",
          200: "#0E0E13",
          900: "#050507",
        },
        gold: {
          DEFAULT: "#D4AF37",
          light: "#F3D97E",
          dark: "#9E7E1E",
          muted: "rgba(212, 175, 55, 0.16)",
        },
        ivory: {
          DEFAULT: "#FAF8F2",
          muted: "#EFECE3",
        },
      },
      fontFamily: {
        display: ["var(--font-display)", "Georgia", "serif"],
        sans: ["var(--font-sans)", "var(--font-hindi)", "system-ui", "sans-serif"],
        hindi: ["var(--font-hindi)", "var(--font-sans)", "sans-serif"],
        mono: ["ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
      },
      backgroundImage: {
        "gold-gradient": "linear-gradient(135deg, #F3D97E 0%, #D4AF37 50%, #9E7E1E 100%)",
        "obsidian-radial":
          "radial-gradient(ellipse 80% 50% at 50% -20%, rgba(212, 175, 55, 0.16), transparent)",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(18px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "shimmer": {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        "float-slow": {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-8px)" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.65s cubic-bezier(0.16, 1, 0.3, 1) forwards",
        "shimmer": "shimmer 3s linear infinite",
        "float-slow": "float-slow 6s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
