import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme, fontFamily } from '../theme';

const questions = [
  {
    id: 'phq1',
    text: 'Little interest or pleasure in doing things?',
    hint: 'Over the past 2 weeks',
    type: 'phq',
  },
  {
    id: 'phq2',
    text: 'Feeling down, depressed, or hopeless?',
    hint: 'Over the past 2 weeks',
    type: 'phq',
  },
  {
    id: 'gad1',
    text: 'Feeling nervous, anxious, or on edge?',
    hint: 'Over the past 2 weeks',
    type: 'gad',
  },
  {
    id: 'gad2',
    text: 'Not being able to stop or control worrying?',
    hint: 'Over the past 2 weeks',
    type: 'gad',
  },
];

const options = [
  { label: 'Not at all', value: 0 },
  { label: 'Several days', value: 1 },
  { label: 'More than half the days', value: 2 },
  { label: 'Nearly every day', value: 3 },
];

export default function ScreeningModal({ visible, onComplete }) {
  const { theme } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState({});
  const [selected, setSelected] = useState(null);
  const advancingRef = useRef(false);
  const timeoutRef = useRef(null);

  const safeIdx = Math.min(currentIdx, questions.length - 1);
  const progress = (safeIdx + 1) / questions.length;
  const currentQuestion = questions[safeIdx];

  const clearAdvanceTimer = () => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  };

  useEffect(() => () => clearAdvanceTimer(), []);

  const resetFlow = () => {
    clearAdvanceTimer();
    advancingRef.current = false;
    setCurrentIdx(0);
    setAnswers({});
    setSelected(null);
  };

  const handleSelect = (value) => {
    if (advancingRef.current || !currentQuestion) return;
    advancingRef.current = true;
    setSelected(value);
    const newAnswers = { ...answers, [currentQuestion.id]: value };
    setAnswers(newAnswers);

    // Finish immediately on the last answer so local persistence in onComplete
    // cannot lose a race with a fast refresh during the selection animation.
    if (safeIdx >= questions.length - 1) {
      onComplete(newAnswers);
      resetFlow();
      return;
    }

    timeoutRef.current = setTimeout(() => {
      timeoutRef.current = null;
      setCurrentIdx((idx) => Math.min(idx + 1, questions.length - 1));
      setSelected(null);
      advancingRef.current = false;
    }, 180);
  };

  const goBack = () => {
    clearAdvanceTimer();
    advancingRef.current = false;
    if (safeIdx === 0) {
      setSelected(null);
      return;
    }
    const prevIdx = safeIdx - 1;
    setCurrentIdx(prevIdx);
    setSelected(answers[questions[prevIdx].id] ?? null);
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="fullScreen">
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <View style={styles.topBar}>
          <TouchableOpacity
            onPress={goBack}
            disabled={safeIdx === 0}
            style={[styles.backBtn, safeIdx === 0 && styles.backBtnDisabled]}
          >
            <Text style={[styles.backText, safeIdx === 0 && styles.backTextDisabled]}>Back</Text>
          </TouchableOpacity>
          <Text style={styles.stepLabel}>
            {safeIdx + 1} / {questions.length}
          </Text>
        </View>

        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
        </View>

        <View style={styles.header}>
          <Text style={styles.eyebrow}>A quick check-in</Text>
          <Text style={styles.title}>How have you been feeling?</Text>
          <Text style={styles.reassure}>
            There are no right or wrong answers. This helps Manas personalise your space.
          </Text>
        </View>

        <View style={styles.questionContainer}>
          <Text style={styles.hint}>{currentQuestion.hint}</Text>
          <Text style={styles.questionText}>{currentQuestion.text}</Text>
        </View>

        <View style={styles.optionsContainer}>
          {options.map((opt) => {
            const isActive = selected === opt.value;
            return (
              <TouchableOpacity
                key={opt.value}
                style={[styles.optionButton, isActive && styles.optionButtonActive]}
                onPress={() => handleSelect(opt.value)}
                activeOpacity={0.85}
              >
                <View style={[styles.optionRadio, isActive && styles.optionRadioActive]} />
                <Text style={[styles.optionText, isActive && styles.optionTextActive]}>
                  {opt.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </SafeAreaView>
    </Modal>
  );
}

function createStyles(theme) {
  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background.app,
      paddingHorizontal: 24,
    },
    topBar: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingTop: 8,
      marginBottom: 12,
    },
    backBtn: { paddingVertical: 8, paddingRight: 12 },
    backBtnDisabled: { opacity: 0.35 },
    backText: {
      fontFamily: fontFamily.medium,
      fontSize: 16,
      color: theme.brand.primary,
    },
    backTextDisabled: { color: theme.text.muted },
    stepLabel: {
      fontFamily: fontFamily.bold,
      fontSize: 13,
      color: theme.text.muted,
      letterSpacing: 0.5,
    },
    progressTrack: {
      height: 6,
      backgroundColor: theme.brand.primarySoft,
      borderRadius: 3,
      overflow: 'hidden',
      marginBottom: 28,
    },
    progressFill: {
      height: '100%',
      backgroundColor: theme.brand.wellness,
      borderRadius: 3,
    },
    header: { marginBottom: 28 },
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
      fontSize: 26,
      letterSpacing: -0.3,
      color: theme.text.primary,
      marginBottom: 10,
    },
    reassure: {
      fontFamily: fontFamily.regular,
      fontSize: 15,
      color: theme.text.secondary,
      lineHeight: 22,
    },
    questionContainer: { marginBottom: 24 },
    hint: {
      fontFamily: fontFamily.medium,
      fontSize: 13,
      color: theme.text.muted,
      marginBottom: 8,
    },
    questionText: {
      fontFamily: fontFamily.medium,
      fontSize: 20,
      color: theme.text.primary,
      lineHeight: 28,
    },
    optionsContainer: { flex: 1 },
    optionButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      paddingVertical: 16,
      paddingHorizontal: 16,
      backgroundColor: theme.background.surface,
      borderRadius: theme.radius.md,
      marginBottom: 12,
      borderWidth: 1.5,
      borderColor: theme.border.subtle,
    },
    optionButtonActive: {
      borderColor: theme.brand.primary,
      backgroundColor: theme.brand.primarySoft,
    },
    optionRadio: {
      width: 20,
      height: 20,
      borderRadius: 10,
      borderWidth: 2,
      borderColor: theme.border.strong,
    },
    optionRadioActive: {
      borderColor: theme.brand.primary,
      backgroundColor: theme.brand.primary,
    },
    optionText: {
      fontFamily: fontFamily.regular,
      fontSize: 16,
      color: theme.text.primary,
      flex: 1,
    },
    optionTextActive: {
      fontFamily: fontFamily.medium,
      color: theme.brand.primary,
    },
  });
}
