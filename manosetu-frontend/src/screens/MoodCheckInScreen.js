import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Switch,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, fontFamily } from '../theme';
import {
  MOOD_OPTIONS,
  INTENSITY_LEVELS,
  EMOTION_TAGS,
  MOOD_FACTORS,
  getMoodMeta,
} from '../data/moodOptions';
import {
  saveMoodCheckIn,
  saveJournalEntry,
  getPreferences,
} from '../storage/secureStore';

export default function MoodCheckInScreen({ navigation, route }) {
  const { theme } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const initialMood = route?.params?.initialMood || null;
  const [step, setStep] = useState(initialMood ? 0 : 0);
  const [selectedMood, setSelectedMood] = useState(initialMood);
  const [intensity, setIntensity] = useState(3);
  const [emotions, setEmotions] = useState([]);
  const [factors, setFactors] = useState([]);
  const [note, setNote] = useState('');
  const [saveToJournal, setSaveToJournal] = useState(true);
  const [saving, setSaving] = useState(false);
  const savingLockRef = useRef(false);
  const [completedEntry, setCompletedEntry] = useState(null);

  useEffect(() => {
    getPreferences().then((prefs) => {
      setSaveToJournal(prefs.autoSaveMoodNoteToJournal !== false);
    });
  }, []);

  const moodMeta = getMoodMeta(selectedMood);
  const moodColor = selectedMood ? theme.chart[selectedMood] || theme.brand.primary : theme.brand.primary;

  const toggleItem = (list, setList, value) => {
    setList((prev) =>
      prev.includes(value) ? prev.filter((item) => item !== value) : [...prev, value]
    );
  };

  const handleSave = async ({ quick = false } = {}) => {
    if (!selectedMood || saving || savingLockRef.current) return;
    savingLockRef.current = true;
    setSaving(true);
    try {
      const entry = await saveMoodCheckIn({
        mood: selectedMood,
        intensity,
        emotions: quick ? [] : emotions,
        factors: quick ? [] : factors,
        note: quick ? '' : note,
      });

      const trimmedNote = quick ? '' : note.trim();
      if (trimmedNote && saveToJournal) {
        await saveJournalEntry({
          title: `Check-in: Feeling ${moodMeta?.label || selectedMood}`,
          body: trimmedNote,
          mood: selectedMood,
          prompt: moodMeta?.prompt || '',
          tags: emotions.slice(0, 3),
        });
      }
      setCompletedEntry(entry);
    } catch {
      savingLockRef.current = false;
    } finally {
      setSaving(false);
    }
  };

  const handleBack = () => {
    if (completedEntry) {
      navigation.goBack();
      return;
    }
    if (step > 0) {
      setStep((s) => s - 1);
    } else {
      navigation.goBack();
    }
  };

  if (completedEntry) {
    const isHeavy = completedEntry.mood === 'low' || completedEntry.mood === 'rough';
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.topBar}>
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
            <Ionicons name="chevron-back" size={22} color={theme.brand.primary} />
            <Text style={styles.backText}>Done</Text>
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={styles.doneContent} showsVerticalScrollIndicator={false}>
          <View style={[styles.doneOrb, { backgroundColor: `${moodColor}22`, borderColor: moodColor }]}>
            <Ionicons
              name={moodMeta?.activeIcon || 'checkmark-circle'}
              size={42}
              color={moodColor}
            />
          </View>
          <Text style={styles.doneEyebrow}>Check-in saved</Text>
          <Text style={styles.doneTitle}>
            Feeling {moodMeta?.label || completedEntry.mood}
          </Text>
          {completedEntry.intensity ? (
            <Text style={styles.doneMeta}>
              Intensity {completedEntry.intensity} / 5
              {completedEntry.factors?.length
                ? ` · ${completedEntry.factors
                    .map((fid) => MOOD_FACTORS.find((f) => f.id === fid)?.label || fid)
                    .join(', ')}`
                : ''}
            </Text>
          ) : null}
          <Text style={styles.doneSub}>
            {isHeavy
              ? 'Thank you for checking in honestly. You do not have to carry this alone — pick a gentle next step if you want one.'
              : 'Noticing how you feel builds clarity over time. Here are a few ways to keep this moment steady.'}
          </Text>

          {completedEntry.emotions?.length > 0 && (
            <View style={styles.summaryChipRow}>
              {completedEntry.emotions.map((tag) => (
                <View key={tag} style={styles.summaryChip}>
                  <Text style={styles.summaryChipText}>{tag}</Text>
                </View>
              ))}
            </View>
          )}

          <View style={styles.nextActions}>
            {isHeavy ? (
              <>
                <TouchableOpacity
                  style={[styles.nextCard, { backgroundColor: theme.brand.primarySoft }]}
                  onPress={() => {
                    navigation.goBack();
                    navigation.getParent()?.navigate('Manas');
                  }}
                >
                  <Ionicons name="chatbubbles-outline" size={22} color={theme.brand.primary} />
                  <View style={styles.nextCopy}>
                    <Text style={[styles.nextTitle, { color: theme.brand.primary }]}>
                      Talk it through with Manas
                    </Text>
                    <Text style={styles.nextSub}>Private AI support, zero judgement</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={theme.brand.primary} />
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.nextCard, { backgroundColor: theme.brand.wellnessSoft }]}
                  onPress={() =>
                    navigation.replace('BreathingPractice', { techniqueId: 'extended', minutes: 3 })
                  }
                >
                  <Ionicons name="leaf-outline" size={22} color={theme.brand.wellness} />
                  <View style={styles.nextCopy}>
                    <Text style={[styles.nextTitle, { color: theme.brand.wellness }]}>
                      Try 3-minute calming breath
                    </Text>
                    <Text style={styles.nextSub}>Longer exhale to soften tension</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={theme.brand.wellness} />
                </TouchableOpacity>
              </>
            ) : null}

            <TouchableOpacity
              style={[styles.nextCard, { backgroundColor: theme.brand.accentSoft }]}
              onPress={() =>
                navigation.replace('Journal', {
                  openComposer: true,
                  initialMood: completedEntry.mood,
                })
              }
            >
              <Ionicons name="book-outline" size={22} color={theme.brand.accentText} />
              <View style={styles.nextCopy}>
                <Text style={[styles.nextTitle, { color: theme.brand.accentText }]}>
                  Open your Journal
                </Text>
                <Text style={styles.nextSub}>
                  {completedEntry.note && saveToJournal
                    ? 'Your check-in note is saved — expand it anytime'
                    : 'Capture a fuller thought while it is fresh'}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={theme.brand.accentText} />
            </TouchableOpacity>

            {!isHeavy ? (
              <TouchableOpacity
                style={[styles.nextCard, { backgroundColor: theme.brand.wellnessSoft }]}
                onPress={() =>
                  navigation.replace('BreathingPractice', { techniqueId: 'gentle', minutes: 3 })
                }
              >
                <Ionicons name="leaf-outline" size={22} color={theme.brand.wellness} />
                <View style={styles.nextCopy}>
                  <Text style={[styles.nextTitle, { color: theme.brand.wellness }]}>
                    Keep the calm going
                  </Text>
                  <Text style={styles.nextSub}>3-minute gentle breathing rhythm</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={theme.brand.wellness} />
              </TouchableOpacity>
            ) : null}
          </View>

          <TouchableOpacity
            style={[styles.primaryBtn, styles.donePrimaryBtn]}
            onPress={() => navigation.goBack()}
          >
            <Text style={styles.primaryBtnText}>Return to space</Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.backBtn} onPress={handleBack} accessibilityLabel="Back">
          <Ionicons name="chevron-back" size={22} color={theme.brand.primary} />
          <Text style={styles.backText}>{step === 0 ? 'Back' : 'Previous'}</Text>
        </TouchableOpacity>
        <Text style={styles.stepIndicator}>Step {step + 1} of 3</Text>
      </View>

      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${((step + 1) / 3) * 100}%` }]} />
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          {step === 0 && (
            <>
              <Text style={styles.eyebrow}>Mood check-in</Text>
              <Text style={styles.title}>How are you feeling right now?</Text>
              <Text style={styles.subtitle}>
                Pick the closest fit. You can log a quick check-in or add context in the next step.
              </Text>

              <View style={styles.moodList}>
                {MOOD_OPTIONS.map((item) => {
                  const active = selectedMood === item.id;
                  const itemColor = theme.chart[item.id] || theme.brand.primary;
                  return (
                    <TouchableOpacity
                      key={item.id}
                      style={[
                        styles.moodOptionCard,
                        active && {
                          borderColor: itemColor,
                          backgroundColor: `${itemColor}14`,
                        },
                      ]}
                      onPress={() => setSelectedMood(item.id)}
                      activeOpacity={0.85}
                    >
                      <View
                        style={[
                          styles.moodIconWrap,
                          { backgroundColor: active ? itemColor : theme.background.muted },
                        ]}
                      >
                        <Ionicons
                          name={active ? item.activeIcon : item.icon}
                          size={22}
                          color={active ? theme.text.onPrimary : itemColor}
                        />
                      </View>
                      <View style={styles.moodOptionCopy}>
                        <Text
                          style={[
                            styles.moodOptionLabel,
                            active && { color: itemColor },
                          ]}
                        >
                          {item.label}
                        </Text>
                        <Text style={styles.moodOptionDesc}>{item.description}</Text>
                      </View>
                      <Ionicons
                        name={active ? 'checkmark-circle' : 'ellipse-outline'}
                        size={22}
                        color={active ? itemColor : theme.border.strong}
                      />
                    </TouchableOpacity>
                  );
                })}
              </View>

              {selectedMood ? (
                <View style={styles.intensityCard}>
                  <View style={styles.intensityHeader}>
                    <Text style={styles.intensityTitle}>How strong is this feeling?</Text>
                    <Text style={[styles.intensityBadge, { color: moodColor }]}>
                      {INTENSITY_LEVELS.find((l) => l.value === intensity)?.label}
                    </Text>
                  </View>
                  <View style={styles.intensityRow}>
                    {INTENSITY_LEVELS.map((lvl) => {
                      const active = intensity === lvl.value;
                      return (
                        <TouchableOpacity
                          key={lvl.value}
                          style={[
                            styles.intensityBtn,
                            active && { backgroundColor: moodColor, borderColor: moodColor },
                          ]}
                          onPress={() => setIntensity(lvl.value)}
                        >
                          <Text
                            style={[
                              styles.intensityNum,
                              active && { color: theme.text.onPrimary },
                            ]}
                          >
                            {lvl.value}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              ) : null}

              <View style={styles.footerActions}>
                <TouchableOpacity
                  style={[styles.primaryBtn, !selectedMood && styles.btnDisabled]}
                  disabled={!selectedMood}
                  onPress={() => setStep(1)}
                >
                  <Text style={styles.primaryBtnText}>Add context & feelings</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.secondaryBtn, !selectedMood && styles.btnDisabled]}
                  disabled={!selectedMood || saving}
                  onPress={() => handleSave({ quick: true })}
                >
                  <Text style={styles.secondaryBtnText}>
                    {saving ? 'Saving…' : 'Quick save mood only'}
                  </Text>
                </TouchableOpacity>
              </View>
            </>
          )}

          {step === 1 && (
            <>
              <Text style={styles.eyebrow}>Context</Text>
              <Text style={styles.title}>What emotions are showing up?</Text>
              <Text style={styles.subtitle}>
                Select any that resonate — naming feelings makes them easier to understand.
              </Text>

              <View style={styles.chipWrap}>
                {EMOTION_TAGS.map((tag) => {
                  const active = emotions.includes(tag);
                  return (
                    <TouchableOpacity
                      key={tag}
                      style={[
                        styles.selectChip,
                        active && { backgroundColor: moodColor, borderColor: moodColor },
                      ]}
                      onPress={() => toggleItem(emotions, setEmotions, tag)}
                    >
                      <Text
                        style={[
                          styles.selectChipText,
                          active && { color: theme.text.onPrimary },
                        ]}
                      >
                        {tag}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.blockTitle}>What’s influencing your day?</Text>
              <View style={styles.factorGrid}>
                {MOOD_FACTORS.map((f) => {
                  const active = factors.includes(f.id);
                  return (
                    <TouchableOpacity
                      key={f.id}
                      style={[
                        styles.factorCard,
                        active && {
                          backgroundColor: theme.brand.primarySoft,
                          borderColor: theme.brand.primary,
                        },
                      ]}
                      onPress={() => toggleItem(factors, setFactors, f.id)}
                    >
                      <Ionicons
                        name={f.icon}
                        size={18}
                        color={active ? theme.brand.primary : theme.text.secondary}
                      />
                      <Text
                        style={[
                          styles.factorLabel,
                          active && { color: theme.brand.primary },
                        ]}
                      >
                        {f.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <View style={styles.footerActions}>
                <TouchableOpacity style={styles.primaryBtn} onPress={() => setStep(2)}>
                  <Text style={styles.primaryBtnText}>Continue to reflection</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.secondaryBtn}
                  disabled={saving}
                  onPress={() => handleSave({ quick: false })}
                >
                  <Text style={styles.secondaryBtnText}>
                    {saving ? 'Saving…' : 'Save check-in now'}
                  </Text>
                </TouchableOpacity>
              </View>
            </>
          )}

          {step === 2 && (
            <>
              <Text style={styles.eyebrow}>Reflection</Text>
              <Text style={styles.title}>Want to leave a quick note?</Text>
              <Text style={styles.subtitle}>
                {moodMeta?.prompt || 'Write a sentence or two for yourself. Completely optional.'}
              </Text>

              <TextInput
                style={styles.noteInput}
                multiline
                textAlignVertical="top"
                placeholder="Write freely — stays private on your device…"
                placeholderTextColor={theme.text.muted}
                value={note}
                onChangeText={setNote}
                maxLength={500}
              />
              <Text style={styles.charCount}>{note.length} / 500</Text>

              <View style={styles.toggleRow}>
                <View style={styles.toggleCopy}>
                  <Text style={styles.toggleTitle}>Save note to Journal</Text>
                  <Text style={styles.toggleSub}>
                    Keep this reflection in your Journal timeline too
                  </Text>
                </View>
                <Switch
                  value={saveToJournal}
                  onValueChange={setSaveToJournal}
                  trackColor={{ false: theme.border.strong, true: theme.colors.blue[400] }}
                  thumbColor={saveToJournal ? theme.brand.primary : theme.background.surface}
                />
              </View>

              <View style={styles.footerActions}>
                <TouchableOpacity
                  style={[styles.primaryBtn, saving && styles.btnDisabled]}
                  disabled={saving}
                  onPress={() => handleSave({ quick: false })}
                >
                  <Text style={styles.primaryBtnText}>
                    {saving ? 'Saving check-in…' : 'Save check-in'}
                  </Text>
                </TouchableOpacity>
              </View>
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function createStyles(theme) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.background.app },
    flex: { flex: 1 },
    topBar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 14,
      paddingVertical: 10,
    },
    backBtn: { flexDirection: 'row', alignItems: 'center', paddingVertical: 4, paddingRight: 8 },
    backText: { fontSize: 16, fontFamily: fontFamily.medium,
      fontWeight: '600', color: theme.brand.primary },
    stepIndicator: { fontSize: 13, fontFamily: fontFamily.bold,
      fontWeight: '700', color: theme.text.muted },
    progressTrack: {
      height: 5,
      marginHorizontal: 20,
      backgroundColor: theme.border.subtle,
      borderRadius: 3,
      overflow: 'hidden',
      marginBottom: 8,
    },
    progressFill: {
      height: '100%',
      backgroundColor: theme.brand.wellness,
      borderRadius: 3,
    },
    content: { padding: 20, paddingBottom: 40 },
    eyebrow: {
      fontSize: 12,
      fontFamily: fontFamily.bold,
      fontWeight: '700',
      letterSpacing: 1.1,
      textTransform: 'uppercase',
      color: theme.brand.accentText,
      marginBottom: 6,
    },
    title: {
      fontSize: 26,
      fontFamily: fontFamily.bold,
      fontWeight: '700',
      color: theme.text.primary,
      lineHeight: 32,
      marginBottom: 8,
    },
    subtitle: { fontSize: 14, color: theme.text.secondary, lineHeight: 21, marginBottom: 20 },
    moodList: { gap: 10, marginBottom: 18 },
    moodOptionCard: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: theme.background.surface,
      borderRadius: theme.radius.lg,
      padding: 14,
      borderWidth: 1.5,
      borderColor: theme.border.subtle,
      gap: 12,
    },
    moodIconWrap: {
      width: 44,
      height: 44,
      borderRadius: 22,
      alignItems: 'center',
      justifyContent: 'center',
    },
    moodOptionCopy: { flex: 1 },
    moodOptionLabel: { fontSize: 16, fontFamily: fontFamily.bold,
      fontWeight: '700', color: theme.text.primary },
    moodOptionDesc: { fontSize: 13, color: theme.text.secondary, marginTop: 2 },
    intensityCard: {
      backgroundColor: theme.background.surface,
      borderRadius: theme.radius.lg,
      padding: 16,
      borderWidth: 1,
      borderColor: theme.border.subtle,
      marginBottom: 20,
    },
    intensityHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 12,
    },
    intensityTitle: { fontSize: 14, fontFamily: fontFamily.bold,
      fontWeight: '700', color: theme.text.primary },
    intensityBadge: { fontSize: 13, fontFamily: fontFamily.bold,
      fontWeight: '700' },
    intensityRow: { flexDirection: 'row', gap: 10 },
    intensityBtn: {
      flex: 1,
      paddingVertical: 11,
      borderRadius: theme.radius.md,
      backgroundColor: theme.background.app,
      borderWidth: 1.5,
      borderColor: theme.border.subtle,
      alignItems: 'center',
    },
    intensityNum: { fontSize: 15, fontFamily: fontFamily.bold,
      fontWeight: '700', color: theme.text.primary },
    chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 24 },
    selectChip: {
      paddingHorizontal: 14,
      paddingVertical: 10,
      borderRadius: theme.radius.full,
      backgroundColor: theme.background.surface,
      borderWidth: 1.5,
      borderColor: theme.border.subtle,
    },
    selectChipText: { fontSize: 14, fontFamily: fontFamily.medium,
      fontWeight: '600', color: theme.text.primary },
    blockTitle: {
      fontSize: 13,
      fontFamily: fontFamily.bold,
      fontWeight: '700',
      letterSpacing: 0.8,
      textTransform: 'uppercase',
      color: theme.text.muted,
      marginBottom: 12,
    },
    factorGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 24 },
    factorCard: {
      width: '48%',
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      backgroundColor: theme.background.surface,
      borderRadius: theme.radius.md,
      paddingHorizontal: 12,
      paddingVertical: 13,
      borderWidth: 1.5,
      borderColor: theme.border.subtle,
    },
    factorLabel: { fontSize: 14, fontFamily: fontFamily.medium,
      fontWeight: '600', color: theme.text.primary, flexShrink: 1 },
    noteInput: {
      minHeight: 140,
      backgroundColor: theme.background.surface,
      borderRadius: theme.radius.lg,
      borderWidth: 1.5,
      borderColor: theme.border.subtle,
      padding: 16,
      fontSize: 15,
      lineHeight: 22,
      color: theme.text.primary,
      ...(Platform.OS === 'web' ? { outlineStyle: 'none' } : {}),
    },
    charCount: {
      fontSize: 12,
      color: theme.text.muted,
      textAlign: 'right',
      marginTop: 6,
      marginBottom: 16,
    },
    toggleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: theme.background.surface,
      borderRadius: theme.radius.lg,
      padding: 16,
      borderWidth: 1,
      borderColor: theme.border.subtle,
      marginBottom: 24,
    },
    toggleCopy: { flex: 1, paddingRight: 12 },
    toggleTitle: { fontSize: 15, fontFamily: fontFamily.bold,
      fontWeight: '700', color: theme.text.primary },
    toggleSub: { fontSize: 13, color: theme.text.muted, marginTop: 2 },
    footerActions: { gap: 10 },
    primaryBtn: {
      backgroundColor: theme.brand.primary,
      paddingVertical: 15,
      borderRadius: theme.radius.lg,
      alignItems: 'center',
    },
    primaryBtnText: { color: theme.text.onPrimary, fontSize: 16, fontFamily: fontFamily.bold,
      fontWeight: '700' },
    secondaryBtn: {
      backgroundColor: theme.background.surface,
      paddingVertical: 14,
      borderRadius: theme.radius.lg,
      borderWidth: 1.5,
      borderColor: theme.border.subtle,
      alignItems: 'center',
    },
    secondaryBtnText: { color: theme.text.primary, fontSize: 15, fontFamily: fontFamily.medium,
      fontWeight: '600' },
    btnDisabled: { opacity: 0.45 },
    doneContent: { padding: 24, alignItems: 'center', paddingBottom: 40 },
    doneOrb: {
      width: 88,
      height: 88,
      borderRadius: 44,
      borderWidth: 2,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 12,
      marginBottom: 18,
    },
    doneEyebrow: {
      fontSize: 12,
      fontFamily: fontFamily.bold,
      fontWeight: '700',
      letterSpacing: 1,
      textTransform: 'uppercase',
      color: theme.brand.wellness,
      marginBottom: 6,
    },
    doneTitle: {
      fontSize: 28,
      fontFamily: fontFamily.bold,
      fontWeight: '700',
      color: theme.text.primary,
      marginBottom: 6,
      textAlign: 'center',
    },
    doneMeta: {
      fontSize: 13,
      fontFamily: fontFamily.medium,
      fontWeight: '600',
      color: theme.text.muted,
      marginBottom: 10,
      textAlign: 'center',
    },
    donePrimaryBtn: {
      width: '100%',
    },
    doneSub: {
      fontSize: 15,
      color: theme.text.secondary,
      textAlign: 'center',
      lineHeight: 22,
      marginBottom: 18,
    },
    summaryChipRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'center',
      gap: 8,
      marginBottom: 22,
    },
    summaryChip: {
      backgroundColor: theme.background.surface,
      borderWidth: 1,
      borderColor: theme.border.subtle,
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: theme.radius.full,
    },
    summaryChipText: { fontSize: 13, fontFamily: fontFamily.medium,
      fontWeight: '600', color: theme.text.primary },
    nextActions: { width: '100%', gap: 10, marginBottom: 22 },
    nextCard: {
      flexDirection: 'row',
      alignItems: 'center',
      padding: 16,
      borderRadius: theme.radius.lg,
      gap: 12,
    },
    nextCopy: { flex: 1 },
    nextTitle: { fontSize: 15, fontFamily: fontFamily.bold,
      fontWeight: '700', marginBottom: 2 },
    nextSub: { fontSize: 13, color: theme.text.secondary },
  });
}
