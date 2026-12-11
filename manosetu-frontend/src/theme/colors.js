/**
 * ManoSetu design tokens — primary palette: Blue, Orange, Green (+ shades).
 * Light and dark surfaces share the same brand hues.
 */
export const colors = {
  blue: {
    50: '#EBF4FF',
    100: '#CEE3FF',
    200: '#A8CDFF',
    300: '#6BA8F5',
    400: '#3B82E0',
    500: '#1E6FD9',
    600: '#1558B0',
    700: '#0F4590',
    800: '#0A3470',
    900: '#062450',
  },
  orange: {
    50: '#FFF4EB',
    100: '#FFE4CC',
    200: '#FFC999',
    300: '#FFA866',
    400: '#FF8A3D',
    500: '#F06A1A',
    600: '#D4550F',
    700: '#B0440C',
    800: '#8A3509',
    900: '#5C2406',
  },
  green: {
    50: '#ECF9F1',
    100: '#D1F0DC',
    200: '#A8E0BC',
    300: '#6DC992',
    400: '#3DAD6E',
    500: '#2A9B5B',
    600: '#1F7A47',
    700: '#18603A',
    800: '#124A2D',
    900: '#0C3220',
  },
  neutral: {
    0: '#FFFFFF',
    50: '#F7FAFC',
    100: '#EDF2F7',
    200: '#E2E8F0',
    300: '#CBD5E0',
    400: '#A0AEC0',
    500: '#718096',
    600: '#4A5568',
    700: '#2D3748',
    800: '#1A202C',
    900: '#0F1419',
  },
  semantic: {
    crisis: '#C53030',
    crisisSoft: '#FFF5F5',
    crisisSoftDark: '#3B1418',
    success: '#2A9B5B',
    warning: '#F06A1A',
  },
};

const shared = {
  colors,
  radius: {
    sm: 8,
    md: 12,
    lg: 16,
    xl: 24,
    full: 999,
  },
  space: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
  },
};

export function createTheme(mode = 'light') {
  const isDark = mode === 'dark';

  return {
    ...shared,
    mode,
    isDark,
    brand: {
      primary: isDark ? colors.blue[400] : colors.blue[600],
      primarySoft: isDark ? colors.blue[900] : colors.blue[50],
      accent: isDark ? colors.orange[400] : colors.orange[500],
      accentSoft: isDark ? colors.orange[900] : colors.orange[50],
      wellness: isDark ? colors.green[400] : colors.green[500],
      wellnessSoft: isDark ? colors.green[900] : colors.green[50],
    },
    background: {
      app: isDark ? '#0B1220' : colors.blue[50],
      surface: isDark ? '#152033' : colors.neutral[0],
      muted: isDark ? '#1C2A40' : colors.neutral[100],
      elevated: isDark ? '#1E2F48' : colors.neutral[0],
    },
    text: {
      primary: isDark ? colors.neutral[50] : colors.neutral[800],
      secondary: isDark ? colors.neutral[300] : colors.neutral[600],
      muted: isDark ? colors.neutral[400] : colors.neutral[500],
      inverse: isDark ? colors.neutral[900] : colors.neutral[0],
      onPrimary: colors.neutral[0],
      link: isDark ? colors.blue[300] : colors.blue[600],
    },
    border: {
      subtle: isDark ? '#2A3B55' : colors.neutral[200],
      strong: isDark ? '#3A4F6E' : colors.neutral[300],
    },
    chart: {
      great: colors.green[isDark ? 400 : 500],
      calm: colors.green[isDark ? 300 : 400],
      okay: colors.blue[isDark ? 400 : 500],
      low: colors.orange[isDark ? 400 : 500],
      rough: colors.orange[isDark ? 600 : 700],
      track: isDark ? '#24344D' : colors.neutral[200],
    },
    crisis: {
      text: isDark ? '#FEB2B2' : colors.semantic.crisis,
      soft: isDark ? colors.semantic.crisisSoftDark : colors.semantic.crisisSoft,
      border: isDark ? '#742A2A' : '#FED7D7',
    },
  };
}

/** Default light theme for static imports / splash before provider mounts */
export const theme = createTheme('light');
export const darkTheme = createTheme('dark');
