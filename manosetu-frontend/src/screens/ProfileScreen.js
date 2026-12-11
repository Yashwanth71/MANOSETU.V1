import React, { useCallback, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  Switch,
  RefreshControl,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme';
import { showAlert } from '../utils/alert';
import {
  getNickname,
  getUserId,
  getGoals,
  getMoodHistory,
  getTodayMood,
  getAnalytics,
  clearAllUserData,
  clearSessionKeepProfilePrefs,
  saveThemeMode,
} from '../storage/secureStore';

const GOAL_LABELS = {
  stress: 'Ease stress',
  anxiety: 'Calm anxiety',
  sleep: 'Sleep better',
  mood: 'Lift mood',
  focus: 'Stay focused',
  talk: 'Talk it out',
};

const MOOD_SCORE = { great: 4, okay: 3, low: 2, rough: 1 };

function weekdayLabel(isoDate) {
  const d = new Date(`${isoDate}T12:00:00`);
  return ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'][d.getDay()];
}

/**
 * Profile hub: analytics dashboard, settings (dark theme), logout, delete data.
 */
export default function ProfileScreen({ onSessionReset }) {
  const { theme, isDark, setMode } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const [nickname, setNickname] = useState('Friend');
  const [userId, setUserId] = useState('');
  const [goals, setGoals] = useState([]);
  const [moodHistory, setMoodHistory] = useState([]);
  const [todayMood, setTodayMood] = useState(null);
  const [analytics, setAnalytics] = useState({
    chatMessages: 0,
    roomsJoined: 0,
    bookingsRequested: 0,
    checkIns: 0,
  });
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const [name, id, savedGoals, history, mood, stats] = await Promise.all([
      getNickname(),
      getUserId(),
      getGoals(),
      getMoodHistory(),
      getTodayMood(),
      getAnalytics(),
    ]);
    setNickname(name || 'Friend');
    setUserId(id || '');
    setGoals(savedGoals || []);
    setMoodHistory(history || []);
    setTodayMood(mood);
    setAnalytics(stats);
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const chartDays = useMemo(() => {
    const days = [];
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const iso = d.toISOString().slice(0, 10);
      const entry = moodHistory.find((h) => h.date === iso);
      days.push({
        date: iso,
        label: weekdayLabel(iso),
        mood: entry?.mood || null,
        score: entry ? MOOD_SCORE[entry.mood] || 0 : 0,
      });
    }
    return days;
  }, [moodHistory]);

  const avgMoodLabel = useMemo(() => {
    const scored = chartDays.filter((d) => d.score > 0);
    if (!scored.length) return '—';
    const avg = scored.reduce((sum, d) => sum + d.score, 0) / scored.length;
    if (avg >= 3.5) return 'Great';
    if (avg >= 2.5) return 'Okay';
    if (avg >= 1.5) return 'Low';
    return 'Rough';
  }, [chartDays]);

  const streak = useMemo(() => {
    let count = 0;
    for (let i = 0; i < 14; i += 1) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const iso = d.toISOString().slice(0, 10);
      if (moodHistory.some((h) => h.date === iso)) count += 1;
      else if (i > 0) break;
    }
    return count;
  }, [moodHistory]);

  const onToggleDark = async (value) => {
    await setMode(value ? 'dark' : 'light');
  };

  const onLogout = () => {
    showAlert(
      'Log out',
      'End this anonymous session? You can start a fresh guest session. Local preferences stay unless you delete data.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Log out',
          onPress: async () => {
            await clearSessionKeepProfilePrefs();
            onSessionReset?.({ wipeProfile: false });
          },
        },
      ]
    );
  };

  const onDeleteData = () => {
    showAlert(
      'Delete all data',
      'This permanently clears nickname, goals, moods, screening status, and session from this device. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete everything',
          onPress: async () => {
            const keepDark = isDark;
            await clearAllUserData({ keepTheme: false });
            if (keepDark) await saveThemeMode('dark');
            onSessionReset?.({ wipeProfile: true });
          },
        },
      ]
    );
  };

  const idHint = userId ? `${userId.slice(0, 8)}…` : 'Guest';

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.brand.primary} />
        }
      >
        <View style={styles.headerCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{(nickname || 'M')[0].toUpperCase()}</Text>
          </View>
          <View style={styles.headerCopy}>
            <Text style={styles.name}>{nickname}</Text>
            <Text style={styles.meta}>Anonymous · {idHint}</Text>
            {todayMood ? (
              <Text style={styles.todayMood}>Today’s mood: {todayMood}</Text>
            ) : (
              <Text style={styles.todayMoodMuted}>No mood logged yet today</Text>
            )}
          </View>
        </View>

        <Text style={styles.sectionTitle}>Wellness dashboard</Text>
        <View style={styles.statsRow}>
          <View style={[styles.statCard, { borderColor: theme.colors.blue[isDark ? 700 : 200] }]}>
            <Text style={[styles.statValue, { color: theme.brand.primary }]}>{streak}</Text>
            <Text style={styles.statLabel}>Day streak</Text>
          </View>
          <View style={[styles.statCard, { borderColor: theme.colors.orange[isDark ? 700 : 200] }]}>
            <Text style={[styles.statValue, { color: theme.brand.accent }]}>{avgMoodLabel}</Text>
            <Text style={styles.statLabel}>7-day mood</Text>
          </View>
          <View style={[styles.statCard, { borderColor: theme.colors.green[isDark ? 700 : 200] }]}>
            <Text style={[styles.statValue, { color: theme.brand.wellness }]}>{goals.length}</Text>
            <Text style={styles.statLabel}>Active goals</Text>
          </View>
        </View>

        <View style={styles.chartCard}>
          <View style={styles.chartHeader}>
            <Text style={styles.chartTitle}>Mood trend</Text>
            <Text style={styles.chartHint}>Last 7 days</Text>
          </View>
          <View style={styles.chartRow}>
            {chartDays.map((day) => {
              const height = day.score ? 18 + day.score * 18 : 8;
              const color = day.mood
                ? theme.chart[day.mood] || theme.brand.primary
                : theme.chart.track;
              return (
                <View key={day.date} style={styles.barCol}>
                  <View style={[styles.bar, { height, backgroundColor: color }]} />
                  <Text style={styles.barLabel}>{day.label}</Text>
                </View>
              );
            })}
          </View>
          <View style={styles.legendRow}>
            {['great', 'okay', 'low', 'rough'].map((m) => (
              <View key={m} style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: theme.chart[m] }]} />
                <Text style={styles.legendText}>{m}</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.activityCard}>
          <Text style={styles.chartTitle}>Activity</Text>
          <View style={styles.activityRow}>
            <Text style={styles.activityLabel}>Manas messages</Text>
            <Text style={styles.activityValue}>{analytics.chatMessages}</Text>
          </View>
          <View style={styles.activityRow}>
            <Text style={styles.activityLabel}>Rooms joined</Text>
            <Text style={styles.activityValue}>{analytics.roomsJoined}</Text>
          </View>
          <View style={styles.activityRow}>
            <Text style={styles.activityLabel}>Therapy requests</Text>
            <Text style={styles.activityValue}>{analytics.bookingsRequested}</Text>
          </View>
          <View style={[styles.activityRow, styles.activityRowLast]}>
            <Text style={styles.activityLabel}>Check-ins completed</Text>
            <Text style={styles.activityValue}>{analytics.checkIns || (moodHistory.length ? 1 : 0)}</Text>
          </View>
        </View>

        {goals.length > 0 && (
          <View style={styles.goalsWrap}>
            <Text style={styles.sectionTitle}>Focusing on</Text>
            <View style={styles.goalChips}>
              {goals.map((g) => (
                <View key={g} style={styles.goalChip}>
                  <Text style={styles.goalChipText}>{GOAL_LABELS[g] || g}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        <Text style={styles.sectionTitle}>Settings</Text>
        <View style={styles.settingsCard}>
          <View style={styles.settingRow}>
            <View style={styles.settingCopy}>
              <Text style={styles.settingTitle}>Dark theme</Text>
              <Text style={styles.settingSub}>Easier on the eyes at night</Text>
            </View>
            <Switch
              value={isDark}
              onValueChange={onToggleDark}
              trackColor={{ false: theme.border.strong, true: theme.colors.blue[400] }}
              thumbColor={isDark ? theme.brand.primary : theme.background.surface}
            />
          </View>
          <View style={[styles.settingRow, styles.settingRowLast]}>
            <View style={styles.settingCopy}>
              <Text style={styles.settingTitle}>Privacy</Text>
              <Text style={styles.settingSub}>Sessions stay anonymous on this device</Text>
            </View>
            <Ionicons name="shield-checkmark-outline" size={22} color={theme.brand.wellness} />
          </View>
        </View>

        <Text style={styles.sectionTitle}>Account</Text>
        <TouchableOpacity style={styles.actionBtn} onPress={onLogout} activeOpacity={0.85}>
          <Ionicons name="log-out-outline" size={20} color={theme.brand.primary} />
          <View style={styles.actionCopy}>
            <Text style={styles.actionTitle}>Log out</Text>
            <Text style={styles.actionSub}>End session and start a fresh guest login</Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity style={[styles.actionBtn, styles.dangerBtn]} onPress={onDeleteData} activeOpacity={0.85}>
          <Ionicons name="trash-outline" size={20} color={theme.crisis.text} />
          <View style={styles.actionCopy}>
            <Text style={[styles.actionTitle, { color: theme.crisis.text }]}>Delete data</Text>
            <Text style={styles.actionSub}>Wipe moods, goals, and local profile forever</Text>
          </View>
        </TouchableOpacity>

        <Text style={styles.footerNote}>ManoSetu v1 · Local-first · Blue · Orange · Green</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function createStyles(theme) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.background.app },
    content: { padding: 20, paddingBottom: 40 },
    headerCard: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: theme.background.surface,
      borderRadius: theme.radius.lg,
      padding: 16,
      borderWidth: 1,
      borderColor: theme.border.subtle,
      marginBottom: 24,
    },
    avatar: {
      width: 56,
      height: 56,
      borderRadius: 28,
      backgroundColor: theme.brand.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 14,
    },
    avatarText: { fontSize: 22, fontWeight: '800', color: theme.brand.primary },
    headerCopy: { flex: 1 },
    name: { fontSize: 22, fontWeight: '700', color: theme.text.primary },
    meta: { fontSize: 13, color: theme.text.muted, marginTop: 2 },
    todayMood: { fontSize: 13, color: theme.brand.wellness, fontWeight: '600', marginTop: 6 },
    todayMoodMuted: { fontSize: 13, color: theme.text.muted, marginTop: 6 },
    sectionTitle: {
      fontSize: 13,
      fontWeight: '700',
      letterSpacing: 1,
      textTransform: 'uppercase',
      color: theme.text.muted,
      marginBottom: 12,
      marginTop: 4,
    },
    statsRow: { flexDirection: 'row', gap: 10, marginBottom: 12 },
    statCard: {
      flex: 1,
      backgroundColor: theme.background.surface,
      borderRadius: theme.radius.md,
      paddingVertical: 14,
      paddingHorizontal: 10,
      borderWidth: 1.5,
      alignItems: 'center',
    },
    statValue: { fontSize: 20, fontWeight: '800', marginBottom: 4 },
    statLabel: { fontSize: 11, color: theme.text.muted, fontWeight: '600', textAlign: 'center' },
    chartCard: {
      backgroundColor: theme.background.surface,
      borderRadius: theme.radius.lg,
      padding: 16,
      borderWidth: 1,
      borderColor: theme.border.subtle,
      marginBottom: 12,
    },
    chartHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 16,
    },
    chartTitle: { fontSize: 16, fontWeight: '700', color: theme.text.primary },
    chartHint: { fontSize: 12, color: theme.text.muted },
    chartRow: {
      flexDirection: 'row',
      alignItems: 'flex-end',
      justifyContent: 'space-between',
      height: 100,
      marginBottom: 12,
    },
    barCol: { alignItems: 'center', flex: 1 },
    bar: { width: 18, borderRadius: 6, marginBottom: 8 },
    barLabel: { fontSize: 11, color: theme.text.muted, fontWeight: '600' },
    legendRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    legendItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    legendDot: { width: 8, height: 8, borderRadius: 4 },
    legendText: { fontSize: 11, color: theme.text.muted, textTransform: 'capitalize' },
    activityCard: {
      backgroundColor: theme.background.surface,
      borderRadius: theme.radius.lg,
      padding: 16,
      borderWidth: 1,
      borderColor: theme.border.subtle,
      marginBottom: 20,
      gap: 4,
    },
    activityRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      paddingVertical: 10,
      borderBottomWidth: 1,
      borderBottomColor: theme.border.subtle,
    },
    activityRowLast: { borderBottomWidth: 0 },
    activityLabel: { fontSize: 14, color: theme.text.secondary },
    activityValue: { fontSize: 15, fontWeight: '700', color: theme.text.primary },
    goalsWrap: { marginBottom: 16 },
    goalChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 },
    goalChip: {
      backgroundColor: theme.brand.wellnessSoft,
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: theme.radius.full,
      borderWidth: 1,
      borderColor: theme.isDark ? theme.colors.green[700] : theme.colors.green[200],
    },
    goalChipText: { fontSize: 13, fontWeight: '600', color: theme.brand.wellness },
    settingsCard: {
      backgroundColor: theme.background.surface,
      borderRadius: theme.radius.lg,
      borderWidth: 1,
      borderColor: theme.border.subtle,
      marginBottom: 20,
      overflow: 'hidden',
    },
    settingRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 16,
      paddingVertical: 14,
      borderBottomWidth: 1,
      borderBottomColor: theme.border.subtle,
    },
    settingRowLast: { borderBottomWidth: 0 },
    settingCopy: { flex: 1, paddingRight: 12 },
    settingTitle: { fontSize: 15, fontWeight: '700', color: theme.text.primary },
    settingSub: { fontSize: 13, color: theme.text.muted, marginTop: 2 },
    actionBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      backgroundColor: theme.background.surface,
      borderRadius: theme.radius.lg,
      padding: 16,
      borderWidth: 1,
      borderColor: theme.border.subtle,
      marginBottom: 10,
    },
    dangerBtn: {
      borderColor: theme.crisis.border,
      backgroundColor: theme.crisis.soft,
    },
    actionCopy: { flex: 1 },
    actionTitle: { fontSize: 15, fontWeight: '700', color: theme.text.primary },
    actionSub: { fontSize: 13, color: theme.text.muted, marginTop: 2 },
    footerNote: {
      textAlign: 'center',
      marginTop: 16,
      fontSize: 12,
      color: theme.text.muted,
    },
  });
}
