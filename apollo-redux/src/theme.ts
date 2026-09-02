import { createTheme } from '@mui/material/styles';

declare module '@mui/material/styles' {
  interface Palette {
    custom: {
      light: string;
      main: string;
      dark: string;
      contrastText: string;
    };
  }
  interface PaletteOptions {
    custom?: {
      light: string;
      main: string;
      dark: string;
      contrastText: string;
    };
  }
}

export const colors = {
  nightMoon: '#14365d',
  mauve: '#A96762',
  deepBlue: '#2F5C8F',
  mandarin: '#d85c27',
  midnightSun: '#D10000',
  offWhite: '#FAF9F6',
  darkGrey: '#6C757D',
  darkGrey2: '#A9A9A9',
} as const;

const theme = createTheme({
  cssVariables: true,
  palette: {
    primary: {
      main: colors.nightMoon,
      light: colors.deepBlue,
      dark: colors.nightMoon,
      contrastText: '#fff',
    },
    secondary: {
      main: colors.mandarin,
      contrastText: '#fff',
    },
    background: {
      default: colors.offWhite,
      paper: '#fff',
    },
    text: {
      primary: '#333333',
      secondary: colors.darkGrey,
    },
    divider: '#e0ddd6',
    error: {
      main: colors.midnightSun,
    },
    custom: {
      light: '#D10000',
      main: '#14365d',
      dark: '#d85c27',
      contrastText: 'rgba(0, 0, 0, 0.87)',
    },
  },
  typography: {
    fontFamily: 'Roboto, Helvetica, Arial, sans-serif',
  },
  components: {
    MuiLink: {
      styleOverrides: {
        root: {
          textDecoration: 'none',
        },
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          '& fieldset': {
            borderColor: '#e0ddd6',
          },
          '&:hover fieldset': {
            borderColor: colors.deepBlue,
          },
          '&.Mui-focused fieldset': {
            borderColor: colors.nightMoon,
            borderWidth: 1,
          },
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        contained: {
          boxShadow: 'none',
          '&:hover': {
            boxShadow: 'none',
          },
        },
      },
    },
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          backgroundColor: colors.offWhite,
        },
      },
    },
  },
});

export default theme;
