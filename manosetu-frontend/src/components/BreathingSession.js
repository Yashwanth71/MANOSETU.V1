import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  AccessibilityInfo,
  Platform,
} from 'react-native';
import { useTheme, fontFamily } from '../theme';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

function phaseAt(elapsedMs, phases) {
  const total = phases.reduce((a, b) => a + b, 0) * 1000;
  if (!total) return { index: 0, remaining: 0, scale: 0.85 };
  const time = ((Math.max(0, elapsedMs) % total) + total) % total;
  let start = 0;
  for (let i = 0; i < phases.length; i += 1) {
    const length = phases[i] * 1000;
    if (length <= 0) continue;
    if (time < start + length) {
      const t = (time - start) / length;
      const eased = (1 - Math.cos(Math.PI * t)) / 2;
      let scale = 0.78;
      if (i === 0) scale = 0.78 + 0.22 * eased;
      else if (i === 1) scale = 1;
      else if (i === 2) scale = 1 - 0.22 * eased;
      else scale = 0.78;
      return {
        index: i,
        remaining: Math.ceil((length - (time - start)) / 1000),
        scale,
      };
    }
    start += length;
  }
  return { index: 0, remaining: 0, scale: 0.85 };
}

/**
 * Calm-style breathing orbit — expand on inhale, contract on exhale.
 */
export default function BreathingSession({
  technique,
  minutes = 3,
  onComplete,
  compact = false,
}) {
  const { theme } = useTheme();
  const styles = useMemo(() => createStyles(theme, compact), [theme, compact]);
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(false);
  const [reduced, setReduced] = useState(false);
  const last = useRef(null);
  const finished = useRef(false);
  const scaleAnim = useRef(new Animated.Value(0.85)).current;

  const duration = Math.max(1, minutes) * 60 * 1000;
  const phases = technique?.phases || [4, 0, 6, 0];
  const labels = technique?.labels || ['Breathe in', '', 'Breathe out', ''];
  const phase = phaseAt(elapsed, phases);
  const remaining = Math.ceil((duration - elapsed) / 1000);
  const label = labels[phase.index] || 'Breathe';

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled?.().then((v) => {
      if (mounted) setReduced(!!v);
    });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    setElapsed(0);
    setRunning(false);
    finished.current = false;
    scaleAnim.setValue(0.85);
  }, [technique?.id, minutes, scaleAnim]);

  useEffect(() => {
    if (!running) {
      last.current = null;
      return undefined;
    }
    let id = 0;
    const tick = (now) => {
      if (last.current != null) {
        const delta = now - last.current;
        setElapsed((v) => Math.min(duration, v + Math.max(0, delta)));
      }
      last.current = now;
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(id);
      last.current = null;
    };
  }, [running, duration]);

  useEffect(() => {
    if (elapsed >= duration && !finished.current) {
      finished.current = true;
      setRunning(false);
      onComplete?.();
    }
  }, [elapsed, duration, onComplete]);

  useEffect(() => {
    if (reduced) {
      scaleAnim.setValue(1);
      return;
    }
    Animated.timing(scaleAnim, {
      toValue: phase.scale,
      duration: 280,
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();
  }, [phase.scale, reduced, scaleAnim]);

  const mm = Math.floor(Math.max(0, remaining) / 60);
  const ss = String(Math.max(0, remaining) % 60).padStart(2, '0');
  const pattern = phases.filter((p) => p > 0).join(' · ');
  const done = elapsed >= duration;

  return (
    <View style={styles.wrap}>
      <Text style={styles.eyebrow}>{technique?.name?.toUpperCase() || 'BREATHING'}</Text>
      <View style={styles.orbit}>
        <Animated.View style={[styles.sphere, { transform: [{ scale: scaleAnim }] }]}>
          <Text style={styles.orbNumber}>{running ? phase.remaining : '○'}</Text>
        </Animated.View>
      </View>
      <Text style={styles.phaseLabel} accessibilityLiveRegion="polite">
        {done ? 'A little space, made.' : running ? label || 'Continue' : 'Begin when you’re ready.'}
      </Text>
      <Text style={styles.timer}>
        {mm}:{ss}
      </Text>
      <Text style={styles.pattern}>{pattern} seconds · {technique?.tag}</Text>
      <View style={styles.row}>
        <TouchableOpacity
          style={[styles.primaryBtn, done && styles.btnDisabled]}
          disabled={done}
          onPress={() => setRunning((v) => !v)}
        >
          <Text style={styles.primaryText}>{running ? 'Pause' : elapsed > 0 ? 'Resume' : 'Begin'}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.secondaryBtn}
          onPress={() => {
            setRunning(false);
            setElapsed(0);
            finished.current = false;
          }}
        >
          <Text style={styles.secondaryText}>Reset</Text>
        </TouchableOpacity>
      </View>
      <Text style={styles.footnote}>
        Your pace comes first. Stop if uncomfortable. Holds are optional.
        {reduced ? ' Reduced motion is on.' : ''}
      </Text>
    </View>
  );
}

function createStyles(theme, compact) {
  const orbit = compact ? 200 : 250;
  const sphere = compact ? 140 : 175;
  return StyleSheet.create({
    wrap: { alignItems: 'center', paddingVertical: compact ? 8 : 12 },
    eyebrow: {
      fontFamily: fontFamily.bold,
      fontSize: 11,
      letterSpacing: 1.2,
      color: theme.text.muted,
      marginBottom: 8,
    },
    orbit: {
      width: orbit,
      height: orbit,
      borderRadius: orbit / 2,
      borderWidth: 1,
      borderColor: theme.border.subtle,
      alignItems: 'center',
      justifyContent: 'center',
      marginVertical: 12,
      backgroundColor: theme.brand.primarySoft,
    },
    sphere: {
      width: sphere,
      height: sphere,
      borderRadius: sphere / 2,
      backgroundColor: theme.brand.primary,
      borderWidth: 12,
      borderColor: theme.colors.blue[300],
      alignItems: 'center',
      justifyContent: 'center',
    },
    orbNumber: {
      fontFamily: fontFamily.medium,
      fontSize: compact ? 36 : 42,
      color: theme.text.onPrimary,
    },
    phaseLabel: {
      fontFamily: fontFamily.bold,
      fontSize: 20,
      color: theme.text.primary,
      textAlign: 'center',
      marginBottom: 6,
    },
    timer: {
      fontFamily: fontFamily.medium,
      fontSize: 34,
      color: theme.text.primary,
      fontVariant: ['tabular-nums'],
      marginBottom: 4,
    },
    pattern: {
      fontFamily: fontFamily.medium,
      fontSize: 13,
      color: theme.text.secondary,
      marginBottom: 16,
    },
    row: { flexDirection: 'row', gap: 10 },
    primaryBtn: {
      backgroundColor: theme.brand.primary,
      paddingHorizontal: 22,
      paddingVertical: 12,
      borderRadius: theme.radius.xl,
      minWidth: 110,
      alignItems: 'center',
    },
    primaryText: {
      fontFamily: fontFamily.bold,
      color: theme.text.onPrimary,
      fontSize: 15,
    },
    secondaryBtn: {
      backgroundColor: theme.background.surface,
      borderWidth: 1,
      borderColor: theme.border.subtle,
      paddingHorizontal: 18,
      paddingVertical: 12,
      borderRadius: theme.radius.xl,
      minWidth: 90,
      alignItems: 'center',
    },
    secondaryText: {
      fontFamily: fontFamily.medium,
      color: theme.text.primary,
      fontSize: 15,
    },
    btnDisabled: { opacity: 0.45 },
    footnote: {
      fontFamily: fontFamily.regular,
      marginTop: 16,
      fontSize: 12,
      lineHeight: 18,
      color: theme.text.muted,
      textAlign: 'center',
      paddingHorizontal: 12,
    },
  });
}
