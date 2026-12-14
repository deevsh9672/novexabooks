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
          DEFAULT: "#08080C",
          50: "#181822",
          100: "#111118",
          200: "#0D0D14",
          900: "#040407",
        },
        gold: {
          DEFAULT: "#E8B931",
          light: "#FBE69B",
          dark: "#B68416",
          muted: "rgba(232, 185, 49, 0.16)",
        },
        ivory: {
          DEFAULT: "#FCFBF8",
          muted: "#F3EFE6",
        },
      },
      fontFamily: {
        display: ["var(--font-display)", "Georgia", "serif"],
        sans: ["var(--font-sans)", "var(--font-hindi)", "system-ui", "sans-serif"],
        hindi: ["var(--font-hindi)", "var(--font-sans)", "sans-serif"],
        mono: ["ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
      },
      backgroundImage: {
        "gold-gradient": "linear-gradient(135deg, #FBE69B 0%, #E8B931 52%, #C9931B 100%)",
        "obsidian-radial":
          "radial-gradient(ellipse 85% 55% at 50% -15%, rgba(232, 185, 49, 0.18), transparent)",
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
