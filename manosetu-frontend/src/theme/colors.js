/**
 * ManoSetu design tokens — Headspace-inspired system, twisted for a student
 * "bridge / calm mind" brand (not a Headspace clone).
 *
 * Foundation (from Headspace marketing system):
 *   cream canvas, warm-charcoal ink, single blue CTA voltage, flat surfaces,
 *   soft 16/24/32 radii, playful orb accents instead of clinical stock photography.
 *
 * ManoSetu twist:
 *   - Bridge-blue primary (slightly deeper than Headspace #0061ef) as the only
 *     saturated chrome voltage
 *   - Saffron spark for journal / lift moments (student energy, not spa terracotta)
 *   - Aqua peer / community accents; grass wellness; rare ultraviolet for therapy depth
 *   - Soft Manas pink reserved for companion presence, never as a second CTA
 *   - Crisis red remains semantic and separate from the orb taxonomy
 */

export const colors = {
  /** Headspace-aligned ink + surface system */
  ink: {
    strong: '#141313',
    default: '#2D2C2B',
    soft: '#44423F',
    muted: '#4B4C4D',
    meta: '#63605D',
  },
  canvas: {
    page: '#F9F4F2',
    surface: '#FFFFFF',
    hairline: '#E2DED9',
    hairlineCool: '#D2D5DE',
  },
  /** Single CTA voltage — Headspace blue twisted toward "bridge" depth */
  voltage: {
    primary: '#0B57E0',
    primaryDeep: '#083DB8',
    onPrimary: '#FFFFFF',
  },
  /**
   * Bridge orbs — Headspace orb taxonomy remapped to ManoSetu roles.
   * Do not use Headspace character IP; these are color tokens only.
   */
  orb: {
    saffron: '#FFCE00',
    pink: '#FFA1CC',
    aqua: '#00A4FF',
    grass: '#02873E',
    ultraviolet: '#3B197F',
  },
  /** Scaled ramps for charts, chips, and soft fills (derived from voltage + orbs) */
  blue: {
    50: '#EAF2FF',
    100: '#D4E5FF',
    200: '#A9CBFF',
    300: '#6FA6F7',
    400: '#3B7FF0',
    500: '#0B57E0',
    600: '#0948C2',
    700: '#083DB8',
    800: '#062E8A',
    900: '#041F5C',
  },
  orange: {
    50: '#FFF8E0',
    100: '#FFF0B8',
    200: '#FFE680',
    300: '#FFDB47',
    400: '#FFD41A',
    500: '#FFCE00',
    600: '#E0B400',
    700: '#B89100',
    800: '#8A6D00',
    900: '#5C4900',
  },
  green: {
    50: '#E6F5EC',
    100: '#C8EAD5',
    200: '#8FD4AB',
    300: '#4FB87A',
    400: '#1F9A55',
    500: '#02873E',
    600: '#027036',
    700: '#015A2C',
    800: '#014322',
    900: '#012D17',
  },
  neutral: {
    0: '#FFFFFF',
    50: '#F9F4F2',
    100: '#F0EBE7',
    200: '#E2DED9',
    300: '#C9C4BE',
    400: '#9A9590',
    500: '#63605D',
    600: '#4B4C4D',
    700: '#44423F',
    800: '#2D2C2B',
    900: '#141313',
  },
  semantic: {
    crisis: '#C53030',
    crisisSoft: '#FFF5F5',
    crisisSoftDark: '#3B1418',
    success: '#02873E',
    warning: '#E0B400',
  },
};

const shared = {
  colors,
  radius: {
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
    full: 800,
  },
  space: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
    xxl: 48,
  },
};

export function createTheme(mode = 'light') {
  const isDark = mode === 'dark';

  return {
    ...shared,
    mode,
    isDark,
    brand: {
      primary: isDark ? colors.blue[400] : colors.voltage.primary,
      primarySoft: isDark ? colors.blue[900] : colors.blue[50],
      accent: isDark ? colors.orange[400] : colors.orb.saffron,
      // Darker saffron for labels on cream/white; keep `accent` for fills and orbs.
      accentText: isDark ? colors.orange[400] : '#8A5A00',
      accentSoft: isDark ? colors.orange[900] : colors.orange[50],
      wellness: isDark ? colors.green[400] : colors.orb.grass,
      wellnessSoft: isDark ? colors.green[900] : colors.green[50],
      companion: isDark ? colors.orb.pink : colors.orb.pink,
      companionSoft: isDark ? '#4A2038' : '#FFE8F2',
      peer: isDark ? colors.orb.aqua : colors.orb.aqua,
      therapy: isDark ? '#9B7AD4' : colors.orb.ultraviolet,
    },
    background: {
      app: isDark ? '#121110' : colors.canvas.page,
      surface: isDark ? '#1C1B1A' : colors.canvas.surface,
      muted: isDark ? '#262422' : colors.neutral[100],
      elevated: isDark ? '#2A2826' : colors.canvas.surface,
    },
    text: {
      primary: isDark ? colors.neutral[50] : colors.ink.default,
      secondary: isDark ? colors.neutral[300] : colors.ink.soft,
      muted: isDark ? colors.neutral[400] : colors.ink.meta,
      inverse: isDark ? colors.neutral[900] : colors.canvas.surface,
      onPrimary: colors.voltage.onPrimary,
      link: isDark ? colors.blue[300] : colors.voltage.primaryDeep,
    },
    border: {
      subtle: isDark ? '#3A3734' : colors.canvas.hairline,
      strong: isDark ? '#524E4A' : colors.neutral[300],
    },
    chart: {
      great: colors.green[isDark ? 400 : 500],
      calm: colors.green[isDark ? 300 : 400],
      okay: colors.blue[isDark ? 400 : 500],
      low: colors.orange[isDark ? 400 : 500],
      rough: colors.orange[isDark ? 600 : 700],
      track: isDark ? '#2F2C29' : colors.canvas.hairline,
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
