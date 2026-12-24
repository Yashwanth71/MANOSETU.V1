import React, { useMemo } from 'react';
import { TouchableOpacity, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { useTheme } from '../../theme';
import { fontFamily } from '../../theme/typography';

/** Single-voltage bridge-blue CTA — radius 32, no shadow tier. */
export default function PrimaryButton({
  label,
  onPress,
  disabled = false,
  loading = false,
  variant = 'primary',
  style,
}) {
  const { theme } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const isGhost = variant === 'ghost';
  const isSoft = variant === 'soft';

  return (
    <TouchableOpacity
      style={[
        styles.base,
        isGhost && styles.ghost,
        isSoft && styles.soft,
        (disabled || loading) && styles.disabled,
        style,
      ]}
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.88}
      accessibilityRole="button"
    >
      {loading ? (
        <ActivityIndicator color={isGhost || isSoft ? theme.brand.primary : theme.text.onPrimary} />
      ) : (
        <Text
          style={[
            styles.label,
            isGhost && styles.ghostLabel,
            isSoft && styles.softLabel,
          ]}
        >
          {label}
        </Text>
      )}
    </TouchableOpacity>
  );
}

function createStyles(theme) {
  return StyleSheet.create({
    base: {
      backgroundColor: theme.brand.primary,
      borderRadius: theme.radius.xl,
      paddingVertical: 16,
      paddingHorizontal: 24,
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: 54,
    },
    ghost: {
      backgroundColor: 'transparent',
      borderWidth: 1.5,
      borderColor: theme.border.subtle,
    },
    soft: {
      backgroundColor: theme.brand.primarySoft,
    },
    disabled: { opacity: 0.45 },
    label: {
      fontFamily: fontFamily.bold,
      fontSize: 16,
      letterSpacing: -0.1,
      color: theme.text.onPrimary,
    },
    ghostLabel: { color: theme.text.primary },
    softLabel: { color: theme.brand.primary },
  });
}
