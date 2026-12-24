import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, fontFamily } from '../theme';
import BreathingSession from '../components/BreathingSession';
import { BREATHING_TECHNIQUES } from '../data/exploreCatalog';
import { bumpAnalytics } from '../storage/secureStore';
import { showAlert } from '../utils/alert';
import ScreenFade from '../components/ui/ScreenFade';

const DURATIONS = [3, 5, 7];

/**
 * Quiet focused player chrome — Figma-inspired calm session surface.
 */
export default function BreathingPracticeScreen({ navigation, route }) {
  const { theme } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const initialId = route?.params?.techniqueId || 'gentle';
  const [techniqueId, setTechniqueId] = useState(initialId);
  const [minutes, setMinutes] = useState(route?.params?.minutes || 3);

  const technique =
    BREATHING_TECHNIQUES.find((t) => t.id === techniqueId) || BREATHING_TECHNIQUES[0];

  return (
    <ScreenFade>
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={22} color={theme.brand.primary} />
          <Text style={styles.backText}>Back</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.eyebrow}>Quiet practice</Text>
        <Text style={styles.title}>{technique.name}</Text>
        <Text style={styles.subtitle}>{technique.description}</Text>

        <Text style={styles.sectionLabel}>Duration</Text>
        <View style={styles.chipRow}>
          {DURATIONS.map((m) => {
            const active = minutes === m;
            return (
              <TouchableOpacity
                key={m}
                style={[styles.chip, active && styles.chipActive]}
                onPress={() => setMinutes(m)}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{m} min</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={styles.sectionLabel}>Rhythm</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.horizontalScroll}
          contentContainerStyle={styles.techRow}
        >
          {BREATHING_TECHNIQUES.filter((t) => t.available).map((t) => {
            const active = t.id === techniqueId;
            return (
              <TouchableOpacity
                key={t.id}
                style={[styles.techChip, active && styles.techChipActive]}
                onPress={() => setTechniqueId(t.id)}
              >
                <Text style={[styles.techName, active && styles.techNameActive]}>{t.name}</Text>
                <Text style={styles.techTag}>{t.tag}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <View style={styles.sessionCard}>
          <BreathingSession
            technique={technique}
            minutes={minutes}
            onComplete={() => {
              bumpAnalytics('checkIns');
              showAlert('Well done', 'You made a little space. Come back anytime.');
            }}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
    </ScreenFade>
  );
}

function createStyles(theme) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.background.app },
    topBar: { paddingHorizontal: 12, paddingTop: 8 },
    backBtn: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, paddingHorizontal: 4 },
    backText: {
      fontFamily: fontFamily.bold,
      fontSize: 16,
      color: theme.brand.primary,
    },
    content: { paddingHorizontal: 20, paddingBottom: 40 },
    eyebrow: {
      fontFamily: fontFamily.bold,
      fontSize: 12,
      letterSpacing: 1.1,
      textTransform: 'uppercase',
      color: theme.brand.accentText,
      marginBottom: 8,
    },
    title: {
      fontFamily: fontFamily.bold,
      fontSize: 28,
      letterSpacing: -0.4,
      color: theme.text.primary,
      marginBottom: 8,
    },
    subtitle: {
      fontFamily: fontFamily.regular,
      fontSize: 15,
      color: theme.text.secondary,
      lineHeight: 22,
      marginBottom: 20,
    },
    sectionLabel: {
      fontFamily: fontFamily.bold,
      fontSize: 12,
      letterSpacing: 0.8,
      textTransform: 'uppercase',
      color: theme.text.muted,
      marginBottom: 10,
    },
    chipRow: { flexDirection: 'row', gap: 8, marginBottom: 20 },
    chip: {
      paddingHorizontal: 14,
      paddingVertical: 10,
      borderRadius: theme.radius.full,
      backgroundColor: theme.background.surface,
      borderWidth: 1,
      borderColor: theme.border.subtle,
    },
    chipActive: { backgroundColor: theme.brand.primary, borderColor: theme.brand.primary },
    chipText: {
      fontFamily: fontFamily.medium,
      color: theme.text.secondary,
    },
    chipTextActive: { color: theme.text.onPrimary },
    horizontalScroll: { flexGrow: 0, flexShrink: 0 },
    techRow: { gap: 10, paddingBottom: 8, marginBottom: 16 },
    techChip: {
      width: 148,
      padding: 14,
      borderRadius: theme.radius.md,
      backgroundColor: theme.background.surface,
      borderWidth: 1,
      borderColor: theme.border.subtle,
      marginRight: 4,
    },
    techChipActive: {
      borderColor: theme.brand.primary,
      backgroundColor: theme.brand.primarySoft,
    },
    techName: {
      fontFamily: fontFamily.bold,
      fontSize: 14,
      color: theme.text.primary,
      marginBottom: 4,
    },
    techNameActive: { color: theme.brand.primary },
    techTag: {
      fontFamily: fontFamily.medium,
      fontSize: 11,
      color: theme.text.muted,
    },
    sessionCard: {
      backgroundColor: theme.background.surface,
      borderRadius: theme.radius.xl,
      borderWidth: 1,
      borderColor: theme.border.subtle,
      padding: 16,
    },
  });
}
