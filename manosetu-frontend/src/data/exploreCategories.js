/**
 * Explore Toolkit categories — Figma-style 2×2 chunking.
 * Mapped to ManoSetu orb roles (not Headspace Meditate/Sleep/Move IA).
 */

export const EXPLORE_CATEGORIES = [
  {
    id: 'wellbeing',
    label: 'Wellbeing',
    subtitle: 'Calm body & breath',
    icon: 'leaf-outline',
    orb: 'grass',
    needIds: ['calm', 'stress'],
  },
  {
    id: 'academic',
    label: 'Academic',
    subtitle: 'Exams & pressure',
    icon: 'school-outline',
    orb: 'aqua',
    needIds: ['student', 'focus', 'stress'],
  },
  {
    id: 'sleep',
    label: 'Sleep',
    subtitle: 'Wind-down rituals',
    icon: 'moon-outline',
    orb: 'ultraviolet',
    needIds: ['sleep'],
  },
  {
    id: 'focus',
    label: 'Focus',
    subtitle: 'Steady attention',
    icon: 'locate-outline',
    orb: 'saffron',
    needIds: ['focus'],
  },
];

export function categoryOrbColor(theme, orbKey) {
  const map = {
    grass: theme.brand.wellness,
    aqua: theme.brand.peer,
    ultraviolet: theme.brand.therapy,
    saffron: theme.brand.accent,
    pink: theme.brand.companion,
  };
  return map[orbKey] || theme.brand.primary;
}

export function categoryOrbSoft(theme, orbKey) {
  const map = {
    grass: theme.brand.wellnessSoft,
    aqua: theme.isDark ? '#0A3A55' : '#E5F6FF',
    ultraviolet: theme.isDark ? '#2A1848' : '#F0E8FF',
    saffron: theme.brand.accentSoft,
    pink: theme.brand.companionSoft,
  };
  return map[orbKey] || theme.brand.primarySoft;
}
