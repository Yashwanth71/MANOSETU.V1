/**
 * ManoSetu type scale — Plus Jakarta Sans (friendly geometric, Aperçu-adjacent).
 * Weights: 400 regular · 500 medium · 700 bold.
 */

export const fontFamily = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  bold: 'PlusJakartaSans_700Bold',
};

export function createTypography(theme) {
  const ink = theme.text;
  return {
    hero: {
      fontFamily: fontFamily.bold,
      fontSize: 34,
      lineHeight: 40,
      letterSpacing: -0.6,
      color: ink.primary,
    },
    title: {
      fontFamily: fontFamily.bold,
      fontSize: 28,
      lineHeight: 34,
      letterSpacing: -0.4,
      color: ink.primary,
    },
    section: {
      fontFamily: fontFamily.bold,
      fontSize: 20,
      lineHeight: 26,
      letterSpacing: -0.2,
      color: ink.primary,
    },
    body: {
      fontFamily: fontFamily.regular,
      fontSize: 15,
      lineHeight: 22,
      color: ink.secondary,
    },
    bodyStrong: {
      fontFamily: fontFamily.medium,
      fontSize: 15,
      lineHeight: 22,
      color: ink.primary,
    },
    label: {
      fontFamily: fontFamily.bold,
      fontSize: 12,
      lineHeight: 16,
      letterSpacing: 0.8,
      textTransform: 'uppercase',
      color: ink.muted,
    },
    meta: {
      fontFamily: fontFamily.medium,
      fontSize: 13,
      lineHeight: 18,
      color: ink.muted,
    },
    cta: {
      fontFamily: fontFamily.bold,
      fontSize: 16,
      lineHeight: 20,
      letterSpacing: -0.1,
      color: ink.onPrimary,
    },
  };
}
