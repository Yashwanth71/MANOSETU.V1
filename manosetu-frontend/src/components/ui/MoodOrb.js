import React, { useMemo } from 'react';
import { TouchableOpacity, View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme';
import { fontFamily } from '../../theme/typography';

/** Circular mood orb — first job on Home My Space. */
export default function MoodOrb({ mood, active = false, onPress, size = 64 }) {
  const { theme } = useTheme();
  const styles = useMemo(() => createStyles(theme, size), [theme, size]);
  const color = theme.chart[mood.id] || theme.brand.primary;

  return (
    <TouchableOpacity
      style={styles.wrap}
      onPress={onPress}
      activeOpacity={0.85}
      accessibilityLabel={`Mood ${mood.label}`}
      accessibilityState={{ selected: active }}
    >
      <View
        style={[
          styles.orb,
          {
            backgroundColor: active ? color : `${color}18`,
            borderColor: active ? color : `${color}44`,
          },
        ]}
      >
        <Ionicons
          name={active ? mood.activeIcon : mood.icon}
          size={Math.round(size * 0.34)}
          color={active ? theme.text.onPrimary : color}
        />
      </View>
      <Text style={[styles.label, active && { color, fontFamily: fontFamily.bold }]}>
        {mood.label}
      </Text>
    </TouchableOpacity>
  );
}

function createStyles(theme, size) {
  return StyleSheet.create({
    wrap: { alignItems: 'center', flex: 1, minWidth: 0, maxWidth: size + 12 },
    orb: {
      width: size,
      height: size,
      borderRadius: size / 2,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1.5,
      marginBottom: 6,
    },
    label: {
      fontFamily: fontFamily.medium,
      fontSize: 12,
      color: theme.text.secondary,
      textAlign: 'center',
    },
  });
}
