import React, { useMemo } from 'react';
import { View, StyleSheet } from 'react-native';
import { useTheme } from '../../theme';

/** Flat hairline surface — cream page / white card, no shadow tier. */
export default function SurfaceCard({ children, style, padded = true, radius = 'lg' }) {
  const { theme } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const r = theme.radius[radius] ?? theme.radius.lg;

  return (
    <View style={[styles.card, { borderRadius: r }, padded && styles.padded, style]}>
      {children}
    </View>
  );
}

function createStyles(theme) {
  return StyleSheet.create({
    card: {
      backgroundColor: theme.background.surface,
      borderWidth: 1,
      borderColor: theme.border.subtle,
    },
    padded: {
      padding: theme.space.md,
    },
  });
}
