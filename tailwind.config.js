// All colors come from CSS variables set by ThemeProvider, so the whole app
// can be recolored from one place (src/theme/themes.js).
const c = (name) => `rgb(var(--c-${name}) / <alpha-value>)`;

export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        primary: c('primary'),
        secondary: c('secondary'),
        accent: c('accent'),
        sidebar: c('sidebar'),
        sidebarText: c('sidebar-text'),
        surface: c('bg'),
        card: c('card'),
        ink: c('text'),
        muted: c('muted'),
        line: c('border'),
      },
    },
  },
  plugins: [],
};
