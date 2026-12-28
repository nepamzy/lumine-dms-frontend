// Colours that change in dark mode are CSS variables (see src/index.css).
const v = (name) => `rgb(var(--${name}) / <alpha-value>)`;
// Solid white is the card surface. See-through white stays white: it is only
// ever used on top of navy.
const white = ({ opacityValue }) =>
  /^0?\.\d+$/.test(opacityValue) ? `rgb(255 255 255 / ${opacityValue})` : `rgb(var(--surface) / ${opacityValue ?? 1})`;
const frost = Object.fromEntries([50, 100, 200, 300, 400].map((n) => [n, v(`frost-${n}`)]));

/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      backgroundColor: {
        white,
        frost,
        cream: { 50: v("frost-50") },
        navy: { 900: v("navy-fill"), 100: v("info-soft") },
        gold: { 100: v("gold-100") },
        status: { "success-soft": v("ok-soft"), "warning-soft": v("warn-soft"), "danger-soft": v("bad-soft"), "info-soft": v("info-soft") },
      },
      textColor: {
        navy: { 900: v("ink"), 800: v("ink"), 700: v("link") },
        gold: { 700: v("gold-ink") },
        leaf: { 700: v("leaf"), 900: v("leaf") },
        green: { 700: v("leaf") },
        lite: { 700: v("lite"), 900: v("lite") },
        status: { success: v("ok"), warning: v("warn"), danger: v("bad"), info: v("info") },
      },
      borderColor: {
        frost,
        navy: { 900: v("ink"), 700: v("link") },
      },
      textDecorationColor: { navy: { 700: v("link") } },
      // Colours are sampled from the Lumine label and bottle caps, so the site
      // and the bottle on the shelf look like the same brand.
      colors: {
        navy: {
          950: "#05143A",
          900: "#0A2357", // label navy — text and dark surfaces
          800: "#0A2357",
          700: "#1746B8", // cap blue — links, active states
          600: "#2C62DB",
          100: "#DDE7F8",
        },
        // Cold fridge light: page background, borders, quiet fills.
        frost: {
          50: "#F4F8FD",
          100: "#EAF2FB",
          200: "#D7E5F4",
          300: "#BDD2EA",
          400: "#8FAFD3",
        },
        gold: {
          100: "#FFF4D1",
          200: "#FFE7A0",
          400: "#FFD152",
          500: "#FFC42E", // price tickets and the main action
          600: "#F0AD0A",
          700: "#7A4D00", // gold as TEXT on a pale background (clears AA)
        },
        lite: { 500: "#1B86DB", 700: "#0D5BA6", 900: "#083C70" },
        leaf: { 500: "#1F8A43", 700: "#17652B", 900: "#0C451B" },
        green: { 500: "#1F8A43", 700: "#17652B" },
        cream: { 50: "#F4F8FD" },
        status: {
          success: "#17703A",
          "success-soft": "#E2F4E9",
          warning: "#8F5200",
          "warning-soft": "#FFF1D6",
          danger: "#B3261E",
          "danger-soft": "#FDEBE9",
          info: "#1746B8",
          "info-soft": "#E5EEFD",
        },
      },
      fontFamily: {
        display: ["Sansita", "Asap", "system-ui", "sans-serif"],
        body: ["Asap", "system-ui", "sans-serif"],
      },
      borderRadius: {
        card: "16px",
        ctl: "10px",
        ticket: "4px",
      },
      boxShadow: {
        // Only things that float above the page get a shadow.
        card: "none",
        float: "0 18px 50px -12px rgba(5,20,58,0.35)",
        ticket: "0 1px 0 rgba(5,20,58,0.25), 0 4px 10px -4px rgba(5,20,58,0.35)",
      },
      maxWidth: { page: "76rem" },
      transitionTimingFunction: { cap: "cubic-bezier(0.2, 1.4, 0.4, 1)" },
    },
  },
  plugins: [
    // wide: applies when the list itself has room for columns (it can sit next
    // to a side panel on a big screen), so it looks at the .fits box around it
    // and not at the screen.
    ({ addVariant }) => addVariant("wide", "@container (min-width: 700px)"),
  ],
};
