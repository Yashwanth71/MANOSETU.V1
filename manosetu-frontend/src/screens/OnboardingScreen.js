import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme, fontFamily } from '../theme';
import { saveOnboardingStatus, saveGoals, saveNickname } from '../storage/secureStore';
import PrimaryButton from '../components/ui/PrimaryButton';
import BreathingSession from '../components/BreathingSession';
import { BREATHING_TECHNIQUES } from '../data/exploreCatalog';

/**
 * Onboarding ≤3 steps: brand → nickname → goals.
 * Optional 60s breath is a peak-end micro-win, not a gate.
 */
export default function OnboardingScreen({ onComplete }) {
  const { theme } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const [step, setStep] = useState(0);
  const [nickname, setNickname] = useState('');
  const [selectedGoals, setSelectedGoals] = useState([]);
  const [showBreath, setShowBreath] = useState(false);

  const goals = useMemo(
    () => [
      { id: 'stress', label: 'Ease stress', color: theme.brand.primary, soft: theme.brand.primarySoft },
      { id: 'anxiety', label: 'Calm anxiety', color: theme.brand.wellness, soft: theme.brand.wellnessSoft },
      { id: 'sleep', label: 'Sleep better', color: theme.brand.therapy, soft: theme.isDark ? '#2A1848' : '#F0E8FF' },
      { id: 'mood', label: 'Lift my mood', color: theme.brand.accentText, soft: theme.brand.accentSoft },
      { id: 'focus', label: 'Stay focused', color: theme.brand.peer, soft: theme.isDark ? '#0A3A55' : '#E5F6FF' },
      { id: 'talk', label: 'Talk it out', color: theme.brand.companion, soft: theme.brand.companionSoft },
    ],
    [theme]
  );

  const gentle = BREATHING_TECHNIQUES.find((t) => t.id === 'gentle') || BREATHING_TECHNIQUES[0];

  const toggleGoal = (id) => {
    setSelectedGoals((prev) =>
      prev.includes(id) ? prev.filter((g) => g !== id) : [...prev, id]
    );
  };

  const finish = async () => {
    const name = nickname.trim() || 'Friend';
    await saveNickname(name);
    await saveGoals(selectedGoals);
    await saveOnboardingStatus('true');
    onComplete({ nickname: name, goals: selectedGoals });
  };

  if (showBreath) {
    return (
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <ScrollView
          contentContainerStyle={styles.breathBody}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.eyebrow}>Optional micro-win</Text>
          <Text style={styles.headline}>60 seconds of calm</Text>
          <Text style={styles.subcopy}>
            A peak-end gift — skip anytime. Your space is already ready.
          </Text>
          <View style={styles.breathCard}>
            <BreathingSession
              technique={gentle}
              minutes={1}
              compact
              onComplete={finish}
            />
          </View>
          <TouchableOpacity onPress={finish} style={styles.skipWrap}>
            <Text style={styles.skip}>Skip and enter My Space</Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.progressRow}>
        {[0, 1, 2].map((i) => (
          <View
            key={i}
            style={[
              styles.progressDot,
              i <= step && styles.progressDotActive,
              i < step && styles.progressDotDone,
            ]}
          />
        ))}
      </View>

      {step === 0 && (
        <View style={styles.stepBody}>
          <View style={styles.brandMark}>
            <View style={styles.brandOrbOuter}>
              <View style={styles.brandOrbInner} />
            </View>
          </View>
          <Text style={styles.brand}>ManoSetu</Text>
          <Text style={styles.headline}>A warm bridge to a calmer mind</Text>
          <Text style={styles.subcopy}>
            Cream canvas, one confident blue action, and care that stays student-paced — talk with
            Manas, explore tools, or book a therapist when you are ready.
          </Text>
          <View style={styles.privacyChip}>
            <Text style={styles.privacyText}>Anonymous by default · No login required</Text>
          </View>
          <PrimaryButton label="Begin gently" onPress={() => setStep(1)} />
        </View>
      )}

      {step === 1 && (
        <View style={styles.stepBody}>
          <Text style={styles.eyebrow}>Almost there</Text>
          <Text style={styles.headline}>What should we call you?</Text>
          <Text style={styles.subcopy}>A nickname is enough. Your real name stays yours.</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. Aria, River, Sam…"
            placeholderTextColor={theme.text.muted}
            value={nickname}
            onChangeText={setNickname}
            maxLength={24}
            autoFocus
          />
          <PrimaryButton label="Continue" onPress={() => setStep(2)} />
          <TouchableOpacity onPress={() => setStep(2)} style={styles.skipWrap}>
            <Text style={styles.skip}>Skip for now</Text>
          </TouchableOpacity>
        </View>
      )}

      {step === 2 && (
        <ScrollView contentContainerStyle={styles.stepBody} showsVerticalScrollIndicator={false}>
          <Text style={styles.eyebrow}>Personalise</Text>
          <Text style={styles.headline}>What brought you here?</Text>
          <Text style={styles.subcopy}>Pick what matters today. You can change this later.</Text>
          <View style={styles.goalGrid}>
            {goals.map((goal) => {
              const active = selectedGoals.includes(goal.id);
              return (
                <TouchableOpacity
                  key={goal.id}
                  style={[
                    styles.goalCard,
                    {
                      backgroundColor: active ? goal.soft : theme.background.surface,
                      borderColor: active ? goal.color : theme.border.subtle,
                    },
                  ]}
                  onPress={() => toggleGoal(goal.id)}
                  activeOpacity={0.8}
                >
                  <View style={[styles.goalDot, { backgroundColor: goal.color }]} />
                  <Text style={[styles.goalLabel, active && { color: goal.color }]}>{goal.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
          <PrimaryButton
            label={selectedGoals.length ? 'See my space' : 'Continue without goals'}
            onPress={finish}
            style={{ marginBottom: 12 }}
          />
          <PrimaryButton
            label="Optional: 60s breath first"
            onPress={() => setShowBreath(true)}
            variant="ghost"
          />
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

function createStyles(theme) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.background.app },
    progressRow: {
      flexDirection: 'row',
      justifyContent: 'center',
      gap: 8,
      paddingTop: 16,
      paddingBottom: 8,
    },
    progressDot: {
      width: 28,
      height: 4,
      borderRadius: 2,
      backgroundColor: theme.border.subtle,
    },
    progressDotActive: { backgroundColor: theme.brand.primary },
    progressDotDone: { backgroundColor: theme.brand.wellness },
    stepBody: {
      flexGrow: 1,
      paddingHorizontal: 28,
      paddingTop: 40,
      paddingBottom: 32,
    },
    breathBody: {
      flexGrow: 1,
      paddingHorizontal: 24,
      paddingTop: 32,
      paddingBottom: 24,
    },
    breathCard: {
      backgroundColor: theme.background.surface,
      borderRadius: theme.radius.lg,
      borderWidth: 1,
      borderColor: theme.border.subtle,
      padding: 16,
      marginTop: 8,
      marginBottom: 16,
    },
    brandMark: { alignItems: 'center', marginBottom: 20 },
    brandOrbOuter: {
      width: 88,
      height: 88,
      borderRadius: 44,
      backgroundColor: theme.brand.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    brandOrbInner: {
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: theme.brand.primary,
    },
    brand: {
      fontFamily: fontFamily.bold,
      fontSize: 36,
      color: theme.brand.primary,
      textAlign: 'center',
      letterSpacing: -0.5,
      marginBottom: 12,
    },
    eyebrow: {
      fontFamily: fontFamily.bold,
      fontSize: 12,
      letterSpacing: 1.2,
      textTransform: 'uppercase',
      color: theme.brand.accentText,
      marginBottom: 10,
    },
    headline: {
      fontFamily: fontFamily.bold,
      fontSize: 28,
      letterSpacing: -0.4,
      color: theme.text.primary,
      marginBottom: 10,
      textAlign: 'center',
    },
    subcopy: {
      fontFamily: fontFamily.regular,
      fontSize: 15,
      lineHeight: 22,
      color: theme.text.secondary,
      textAlign: 'center',
      marginBottom: 24,
    },
    privacyChip: {
      alignSelf: 'center',
      backgroundColor: theme.brand.wellnessSoft,
      borderRadius: theme.radius.full,
      paddingHorizontal: 14,
      paddingVertical: 8,
      marginBottom: 28,
      borderWidth: 1,
      borderColor: theme.border.subtle,
    },
    privacyText: {
      fontFamily: fontFamily.medium,
      fontSize: 12,
      color: theme.brand.wellness,
    },
    input: {
      backgroundColor: theme.background.surface,
      borderWidth: 1,
      borderColor: theme.border.subtle,
      borderRadius: theme.radius.md,
      paddingHorizontal: 16,
      paddingVertical: 14,
      fontFamily: fontFamily.medium,
      fontSize: 16,
      color: theme.text.primary,
      marginBottom: 20,
    },
    skipWrap: { marginTop: 16, alignItems: 'center' },
    skip: {
      fontFamily: fontFamily.bold,
      fontSize: 14,
      color: theme.text.muted,
    },
    goalGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 24 },
    goalCard: {
      width: '47.5%',
      borderRadius: theme.radius.md,
      borderWidth: 1.5,
      paddingVertical: 14,
      paddingHorizontal: 12,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    goalDot: { width: 10, height: 10, borderRadius: 5 },
    goalLabel: {
      fontFamily: fontFamily.bold,
      fontSize: 14,
      color: theme.text.primary,
      flexShrink: 1,
    },
  });
}
