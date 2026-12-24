import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  AppState,
} from 'react-native';
import { useTheme, fontFamily } from '../theme';
import { MOTION, USE_NATIVE_DRIVER, useReducedMotion } from '../utils/motion';

const REST_SCALE = 0.78;
const FULL_SCALE = 1;
const DEFAULT_PHASES = [4, 0, 6, 0];

function phaseAt(elapsedMs, phases) {
  const total = phases.reduce((a, b) => a + b, 0) * 1000;
  if (!total) return { index: 0, remaining: 0, scale: REST_SCALE };
  const time = ((Math.max(0, elapsedMs) % total) + total) % total;
  let start = 0;
  for (let i = 0; i < phases.length; i += 1) {
    const length = phases[i] * 1000;
    if (length <= 0) continue;
    if (time < start + length) {
      const t = (time - start) / length;
      const eased = (1 - Math.cos(Math.PI * t)) / 2;
      let scale = REST_SCALE;
      if (i === 0) scale = REST_SCALE + (FULL_SCALE - REST_SCALE) * eased;
      else if (i === 1) scale = FULL_SCALE;
      else if (i === 2) scale = FULL_SCALE - (FULL_SCALE - REST_SCALE) * eased;
      else scale = REST_SCALE;
      return {
        index: i,
        remaining: Math.ceil((length - (time - start)) / 1000),
        scale,
      };
    }
    start += length;
  }
  return { index: 0, remaining: 0, scale: REST_SCALE };
}

/**
 * Calm-style breathing orbit — expand on inhale, hold, contract on exhale.
 * The sphere follows the elapsed clock directly so phase changes do not restart
 * a short timing and stutter.
 */
export default function BreathingSession({
  technique,
  minutes = 3,
  onComplete,
  compact = false,
}) {
  const { theme } = useTheme();
  const styles = useMemo(() => createStyles(theme, compact), [theme, compact]);
  const reduced = useReducedMotion();
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(false);
  const [uiPhase, setUiPhase] = useState({ index: 0, remaining: 0 });
  const last = useRef(null);
  const finished = useRef(false);
  const elapsedRef = useRef(0);
  const scaleAnim = useRef(new Animated.Value(REST_SCALE)).current;
  const labelOpacity = useRef(new Animated.Value(1)).current;
  const lastLabel = useRef('');
  const reducedRef = useRef(reduced);
  reducedRef.current = reduced;

  const duration = Math.max(1, minutes) * 60 * 1000;
  const phases = technique?.phases || DEFAULT_PHASES;
  const labels = technique?.labels || ['Breathe in', '', 'Breathe out', ''];
  const remaining = Math.ceil((duration - elapsed) / 1000);
  const label = labels[uiPhase.index] || 'Breathe';
  const done = elapsed >= duration;
  const displayLabel = done
    ? 'A little space, made.'
    : running
      ? label || 'Continue'
      : elapsed > 0
        ? 'Paused, at your pace.'
        : 'Begin when you’re ready.';

  useEffect(() => {
    elapsedRef.current = 0;
    setElapsed(0);
    setRunning(false);
    setUiPhase({ index: 0, remaining: phases[0] || 0 });
    finished.current = false;
    last.current = null;
    scaleAnim.stopAnimation();
    // Read the latest reduced-motion flag so a rhythm or duration change
    // does not leave the sphere at the resting scale.
    scaleAnim.setValue(reducedRef.current ? 1 : REST_SCALE);
  }, [technique?.id, minutes, scaleAnim, phases]);

  useEffect(() => {
    if (!reduced) return;
    scaleAnim.stopAnimation();
    scaleAnim.setValue(1);
  }, [reduced, scaleAnim]);

  useEffect(() => {
    if (!running) {
      last.current = null;
      return undefined;
    }
    let id = 0;
    const tick = (now) => {
      if (last.current != null) {
        const delta = now - last.current;
        const next = Math.min(duration, elapsedRef.current + Math.max(0, delta));
        elapsedRef.current = next;
        const phase = phaseAt(next, phases);
        scaleAnim.setValue(reduced ? 1 : phase.scale);
        setUiPhase((prev) =>
          prev.index === phase.index && prev.remaining === phase.remaining
            ? prev
            : { index: phase.index, remaining: phase.remaining }
        );
        // Update the visible timer about four times a second so the sphere
        // can stay on the animation clock without a React render every frame.
        // Completion always publishes the final elapsed value.
        setElapsed((prev) => {
          if (next >= duration) return duration;
          return Math.floor(prev / 250) === Math.floor(next / 250) ? prev : next;
        });
      }
      last.current = now;
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(id);
      last.current = null;
    };
  }, [running, duration, phases, reduced, scaleAnim]);

  useEffect(() => {
    if (elapsedRef.current >= duration && !finished.current && (running || elapsed >= duration)) {
      if (elapsed < duration && elapsedRef.current < duration) return;
      finished.current = true;
      setRunning(false);
      setElapsed(duration);
      onComplete?.();
    }
  }, [elapsed, duration, onComplete, running]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') setRunning(false);
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (displayLabel === lastLabel.current) return undefined;
    lastLabel.current = displayLabel;
    if (reduced) {
      labelOpacity.setValue(1);
      return undefined;
    }
    labelOpacity.setValue(0.35);
    const anim = Animated.timing(labelOpacity, {
      toValue: 1,
      duration: MOTION.enter,
      easing: MOTION.easeOut,
      useNativeDriver: USE_NATIVE_DRIVER,
    });
    anim.start();
    return () => anim.stop();
  }, [displayLabel, labelOpacity, reduced]);

  const resetSession = () => {
    setRunning(false);
    finished.current = false;
    elapsedRef.current = 0;
    setElapsed(0);
    setUiPhase({ index: 0, remaining: phases[0] || 0 });
    last.current = null;
    if (reduced) {
      scaleAnim.setValue(1);
      return;
    }
    Animated.timing(scaleAnim, {
      toValue: REST_SCALE,
      duration: MOTION.sheet,
      easing: MOTION.easeInOut,
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();
  };

  const mm = Math.floor(Math.max(0, remaining) / 60);
  const ss = String(Math.max(0, remaining) % 60).padStart(2, '0');
  const pattern = phases.filter((p) => p > 0).join(' · ');

  return (
    <View style={styles.wrap}>
      <Text style={styles.eyebrow}>{technique?.name?.toUpperCase() || 'BREATHING'}</Text>
      <View style={styles.orbit}>
        <Animated.View style={[styles.sphere, { transform: [{ scale: scaleAnim }] }]}>
          <Text style={styles.orbNumber}>{running ? uiPhase.remaining : '○'}</Text>
        </Animated.View>
      </View>
      <Animated.Text style={[styles.phaseLabel, { opacity: labelOpacity }]} accessibilityLiveRegion="polite">
        {displayLabel}
      </Animated.Text>
      <Text style={styles.timer}>
        {mm}:{ss}
      </Text>
      <Text style={styles.pattern}>
        {pattern} seconds · {technique?.tag}
      </Text>
      <View style={styles.row}>
        <TouchableOpacity
          style={[styles.primaryBtn, done && styles.btnDisabled]}
          disabled={done}
          onPress={() =>
            setRunning((v) => {
              if (v) setElapsed(elapsedRef.current);
              return !v;
            })
          }
        >
          <Text style={styles.primaryText}>{running ? 'Pause' : elapsed > 0 ? 'Resume' : 'Begin'}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.secondaryBtn} onPress={resetSession}>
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
