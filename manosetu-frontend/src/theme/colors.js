/**
 * ManoSetu design tokens — primary palette: Blue, Orange, Green (+ shades).
 * Inspired by Calm (calm hierarchy), Wysa (warm companion UX), Amaha (care path).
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
    success: '#2A9B5B',
    warning: '#F06A1A',
  },
};

export const theme = {
  colors,
  brand: {
    primary: colors.blue[600],
    primarySoft: colors.blue[50],
    accent: colors.orange[500],
    accentSoft: colors.orange[50],
    wellness: colors.green[500],
    wellnessSoft: colors.green[50],
  },
  background: {
    app: colors.blue[50],
    surface: colors.neutral[0],
    muted: colors.neutral[100],
    elevated: colors.neutral[0],
  },
  text: {
    primary: colors.neutral[800],
    secondary: colors.neutral[600],
    muted: colors.neutral[500],
    inverse: colors.neutral[0],
    link: colors.blue[600],
  },
  border: {
    subtle: colors.neutral[200],
    strong: colors.neutral[300],
  },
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
