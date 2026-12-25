/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./shop.html",
    "./product.html",
    "./cart.html",
    "./collections.html",
    "./login.html",
    "./signup.html",
    "./about.html",
    "./contact.html",
    "./lookbook.html",
    "./closed.html",
    "./faq.html",
    "./shipping.html",
    "./terms.html",
    "./src/**/*.{js,ts}",
  ],
  theme: {
    extend: {
      colors: {
        paper: '#FFFFFF',
        surface: '#FAFAFA',
        ink: '#111111',
        muted: '#6B6B6B',
        line: '#EAEAEA',
        // Legacy brand tokens — remapped to the monochrome system.
        'fof-black': '#FFFFFF',
        'fof-dark': '#FAFAFA',
        'fof-white': '#111111',
        'fof-gray': '#EAEAEA',
        'fof-accent': '#111111',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Anton', 'Oswald', 'system-ui', 'sans-serif'],
        ornamental: ['Oswald', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        DEFAULT: '0px',
        sm: '0px',
        md: '0px',
        lg: '0px',
        xl: '0px',
        full: '9999px',
      },
      maxWidth: {
        xl: '1440px',
      },
      letterSpacing: {
        tightest: '-0.04em',
        widest: '0.3em',
      },
      transitionDuration: {
        DEFAULT: '400ms',
      },
    },
  },
  plugins: [],
}
