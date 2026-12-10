import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        "rcb-dark": "#0A0A0A",
        "rcb-maroon": "#B22222",
        "rcb-gold": "#F5C518",
      },
      maxWidth: {
        // Shared page frame. Stays 1152px on laptops (unchanged), then grows
        // on large/ultrawide monitors so content never strands in the middle,
        // capped at 1680px to keep line lengths sane.
        site: "clamp(1152px, 82vw, 1680px)",
      },
    },
  },
  plugins: [],
};
export default config;
