import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        mindcare: {
          navy: "#173D78",
          blue: "#2457A6",
          soft: "#E8F0FC",
          "soft-hover": "#D8E5F8",
          bg: "#F4F7FC",
          surface: "#FFFFFF",
          text: "#263449",
          muted: "#62738C",
          border: "#D7E1EF",
        },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "Inter", "system-ui", "sans-serif"],
        heading: ["var(--font-manrope)", "Manrope", "var(--font-inter)", "Inter", "system-ui", "sans-serif"],
      },
      borderRadius: {
        card: "12px",
        control: "10px",
        lg: "12px",
        xl: "14px",
      },
      boxShadow: {
        card: "0 1px 3px rgba(23, 61, 120, 0.06), 0 1px 2px rgba(38, 52, 73, 0.04)",
        elevated: "0 10px 25px -5px rgba(23, 61, 120, 0.08), 0 4px 10px -2px rgba(38, 52, 73, 0.04)",
      },
    },
  },
  plugins: [],
};

export default config;
