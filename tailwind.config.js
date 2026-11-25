/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        bronze: "#D97706",
        copper: "#B87333",
        silver: "#94A3B8",
        "silver-cyan": "#38BDF8",
        gold: "#EAB308",
        obsidian: "#09090B",
        charcoal: "#121217",
        amber: "#F59E0B",
        warm: "#FFE4B5",
      },
    },
  },
}

