import React, { useMemo } from 'react';
import { TouchableOpacity, Text, StyleSheet, Platform, Linking } from 'react-native';
import { useTheme } from '../../theme';
import { showAlert } from '../../utils/alert';

/**
 * Persistent crisis SOS chrome — always one tap from care surfaces
 * (Home, Manas, Therapy, Journal). Never bury crisis care.
 */
export default function SosButton({ compact = false, style }) {
  const { theme } = useTheme();
  const styles = useMemo(() => createStyles(theme, compact), [theme, compact]);

  const openCrisis = () => {
    showAlert(
      'Crisis support',
      'If you are in immediate danger, call your local emergency number. In India you can dial AASRA (91-9820466726) or iCall (9152987821). ManoSetu is support — not emergency care.',
      [
        { text: 'Close', style: 'cancel' },
        {
          text: Platform.OS === 'web' ? 'OK' : 'Call AASRA',
          onPress: () => {
            if (Platform.OS !== 'web') {
              Linking.openURL('tel:919820466726');
            }
          },
        },
      ]
    );
  };

  return (
    <TouchableOpacity
      style={[styles.btn, style]}
      onPress={openCrisis}
      accessibilityLabel="Crisis SOS"
      accessibilityRole="button"
      activeOpacity={0.85}
    >
      <Text style={styles.text}>SOS</Text>
    </TouchableOpacity>
  );
}

function createStyles(theme, compact) {
  return StyleSheet.create({
    btn: {
      backgroundColor: theme.crisis.soft,
      paddingHorizontal: compact ? 10 : 12,
      paddingVertical: compact ? 6 : 8,
      borderRadius: theme.radius.full,
      borderWidth: 1,
      borderColor: theme.crisis.border,
      minHeight: 36,
      alignItems: 'center',
      justifyContent: 'center',
    },
    text: {
      color: theme.crisis.text,
      fontWeight: '800',
      fontSize: compact ? 11 : 12,
      letterSpacing: 0.6,
    },
  });
}
