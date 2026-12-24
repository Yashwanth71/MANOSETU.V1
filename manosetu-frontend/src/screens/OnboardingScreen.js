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
import { useTheme } from '../theme';
import { saveOnboardingStatus, saveGoals, saveNickname } from '../storage/secureStore';

export default function OnboardingScreen({ onComplete }) {
  const { theme } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const [step, setStep] = useState(0);
  const [nickname, setNickname] = useState('');
  const [selectedGoals, setSelectedGoals] = useState([]);

  const goals = useMemo(
    () => [
      { id: 'stress', label: 'Ease stress', color: theme.colors.blue[500], soft: theme.brand.primarySoft },
      { id: 'anxiety', label: 'Calm anxiety', color: theme.colors.green[500], soft: theme.brand.wellnessSoft },
      { id: 'sleep', label: 'Sleep better', color: theme.isDark ? theme.colors.blue[300] : theme.colors.blue[700], soft: theme.isDark ? theme.colors.blue[800] : theme.colors.blue[100] },
      { id: 'mood', label: 'Lift my mood', color: theme.brand.accentText, soft: theme.brand.accentSoft },
      { id: 'focus', label: 'Stay focused', color: theme.colors.green[600], soft: theme.isDark ? theme.colors.green[800] : theme.colors.green[100] },
      { id: 'talk', label: 'Talk it out', color: theme.colors.orange[600], soft: theme.isDark ? theme.colors.orange[800] : theme.colors.orange[100] },
    ],
    [theme]
  );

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
          <Text style={styles.headline}>A bridge to a calmer mind</Text>
          <Text style={styles.subcopy}>
            Private, judgement-free support — talk with Manas AI, join community rooms, or book a therapist when you are ready.
          </Text>
          <View style={styles.privacyChip}>
            <Text style={styles.privacyText}>Anonymous by default · No login required</Text>
          </View>
          <TouchableOpacity style={styles.primaryBtn} onPress={() => setStep(1)} activeOpacity={0.85}>
            <Text style={styles.primaryBtnText}>Begin gently</Text>
          </TouchableOpacity>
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
          <TouchableOpacity style={styles.primaryBtn} onPress={() => setStep(2)} activeOpacity={0.85}>
            <Text style={styles.primaryBtnText}>Continue</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setStep(2)}>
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
          <TouchableOpacity
            style={[styles.primaryBtn, selectedGoals.length === 0 && styles.primaryBtnMuted]}
            onPress={finish}
            activeOpacity={0.85}
          >
            <Text style={styles.primaryBtnText}>
              {selectedGoals.length ? 'See my space' : 'Continue without goals'}
            </Text>
          </TouchableOpacity>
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
      fontSize: 36,
      fontWeight: '700',
      color: theme.brand.primary,
      textAlign: 'center',
      letterSpacing: -0.5,
      marginBottom: 12,
    },
    eyebrow: {
      fontSize: 12,
      fontWeight: '700',
      letterSpacing: 1.2,
      textTransform: 'uppercase',
      color: theme.brand.accentText,
      marginBottom: 8,
    },
    headline: {
      fontSize: 28,
      fontWeight: '700',
      color: theme.text.primary,
      lineHeight: 34,
      marginBottom: 12,
    },
    subcopy: {
      fontSize: 16,
      color: theme.text.secondary,
      lineHeight: 24,
      marginBottom: 28,
    },
    privacyChip: {
      alignSelf: 'center',
      backgroundColor: theme.brand.wellnessSoft,
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: theme.radius.full,
      marginBottom: 32,
      borderWidth: 1,
      borderColor: theme.isDark ? theme.colors.green[700] : theme.colors.green[200],
    },
    privacyText: {
      fontSize: 13,
      color: theme.brand.wellness,
      fontWeight: '600',
    },
    input: {
      backgroundColor: theme.background.surface,
      borderWidth: 1.5,
      borderColor: theme.border.subtle,
      borderRadius: theme.radius.lg,
      paddingHorizontal: 18,
      paddingVertical: 16,
      fontSize: 17,
      color: theme.text.primary,
      marginBottom: 24,
    },
    goalGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 12,
      marginBottom: 28,
    },
    goalCard: {
      width: '47%',
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingVertical: 16,
      paddingHorizontal: 14,
      borderRadius: theme.radius.md,
      borderWidth: 1.5,
    },
    goalDot: { width: 10, height: 10, borderRadius: 5 },
    goalLabel: {
      fontSize: 15,
      fontWeight: '600',
      color: theme.text.primary,
      flexShrink: 1,
    },
    primaryBtn: {
      backgroundColor: theme.brand.primary,
      paddingVertical: 16,
      borderRadius: theme.radius.lg,
      alignItems: 'center',
    },
    primaryBtnMuted: { backgroundColor: theme.colors.blue[400] },
    primaryBtnText: {
      color: theme.text.onPrimary,
      fontSize: 17,
      fontWeight: '700',
    },
    skip: {
      textAlign: 'center',
      marginTop: 18,
      color: theme.text.muted,
      fontSize: 15,
      fontWeight: '500',
    },
  });
}
