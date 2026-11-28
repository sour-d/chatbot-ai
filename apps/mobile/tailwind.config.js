/** @type {import('tailwindcss').Config} */
// Colors mirror replica/design/tokens.json — keep in sync with apps/web/app/globals.css.
module.exports = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        bg: "#ffffff",
        surface: "#f6f5f4",
        "surface-2": "#eceae7",
        border: "#e0ddd9",
        input: "#8a8580",
        text: "#1b1917",
        muted: "#5c5651",
        accent: "#6d28d9",
        "accent-soft": "#efe9fc",
        "on-accent": "#ffffff",
        danger: "#b42318",
        success: "#116e3e",
        warning: "#7a4a06",
      },
      borderRadius: { sm: 8, md: 12, lg: 20, pill: 999 },
    },
  },
  plugins: [],
};
