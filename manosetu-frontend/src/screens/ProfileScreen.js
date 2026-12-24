import React, { useCallback, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme';
import { MOOD_OPTIONS, GOAL_LABELS, getMoodMeta } from '../data/moodOptions';
import {
  getNickname,
  getUserId,
  getGoals,
  getMoodHistory,
  getTodayMoodEntry,
  getJournalEntries,
  getAnalytics,
  getLocalIsoDate,
} from '../storage/secureStore';

function weekdayLabel(isoDate) {
  const d = new Date(`${isoDate}T12:00:00`);
  return ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'][d.getDay()];
}

/**
 * Profile hub: wellness dashboard, 7-day mood trend, journal summary,
 * and quick navigation to the dedicated Settings screen.
 */
export default function ProfileScreen({ navigation }) {
  const { theme, isDark } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const [nickname, setNickname] = useState('Friend');
  const [userId, setUserId] = useState('');
  const [goals, setGoals] = useState([]);
  const [moodHistory, setMoodHistory] = useState([]);
  const [todayEntry, setTodayEntry] = useState(null);
  const [journalEntries, setJournalEntries] = useState([]);
  const [analytics, setAnalytics] = useState({
    chatMessages: 0,
    roomsJoined: 0,
    bookingsRequested: 0,
    checkIns: 0,
    journalEntries: 0,
  });
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const [name, id, savedGoals, history, mood, journal, stats] = await Promise.all([
      getNickname(),
      getUserId(),
      getGoals(),
      getMoodHistory(),
      getTodayMoodEntry(),
      getJournalEntries(),
      getAnalytics(),
    ]);
    setNickname(name || 'Friend');
    setUserId(id || '');
    setGoals(savedGoals || []);
    setMoodHistory(history || []);
    setTodayEntry(mood);
    setJournalEntries(journal || []);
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
      const iso = getLocalIsoDate(d);
      const dayMatches = moodHistory.filter((h) => h.date === iso);
      const latest = dayMatches.length ? dayMatches[dayMatches.length - 1] : null;
      const meta = latest ? getMoodMeta(latest.mood) : null;
      days.push({
        date: iso,
        label: weekdayLabel(iso),
        mood: latest?.mood || null,
        score: meta?.score || 0,
      });
    }
    return days;
  }, [moodHistory]);

  const avgMoodLabel = useMemo(() => {
    const scored = chartDays.filter((d) => d.score > 0);
    if (!scored.length) return '—';
    const avg = scored.reduce((sum, d) => sum + d.score, 0) / scored.length;
    if (avg >= 4.5) return 'Great';
    if (avg >= 3.5) return 'Calm';
    if (avg >= 2.5) return 'Okay';
    if (avg >= 1.5) return 'Low';
    return 'Rough';
  }, [chartDays]);

  const streak = useMemo(() => {
    let count = 0;
    for (let i = 0; i < 14; i += 1) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const iso = getLocalIsoDate(d);
      if (moodHistory.some((h) => h.date === iso)) count += 1;
      else if (i > 0) break;
    }
    return count;
  }, [moodHistory]);

  const todayMoodMeta = todayEntry ? getMoodMeta(todayEntry.mood) : null;
  const idHint = userId ? `${userId.slice(0, 8)}…` : 'Guest';

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.screenHeader}>
        <Text style={styles.screenTitle}>Profile</Text>
        <TouchableOpacity
          style={styles.settingsBtn}
          onPress={() => navigation.navigate('Settings')}
          accessibilityLabel="Open Settings"
        >
          <Ionicons name="settings-outline" size={22} color={theme.text.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={theme.brand.primary}
          />
        }
      >
        <View style={styles.headerCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{(nickname || 'M')[0].toUpperCase()}</Text>
          </View>
          <View style={styles.headerCopy}>
            <Text style={styles.name}>{nickname}</Text>
            <Text style={styles.meta}>Anonymous · {idHint}</Text>
            {todayMoodMeta ? (
              <Text style={styles.todayMood}>Today’s mood: {todayMoodMeta.label}</Text>
            ) : (
              <TouchableOpacity onPress={() => navigation.navigate('MoodCheckIn')}>
                <Text style={styles.todayMoodCta}>Log today’s mood →</Text>
              </TouchableOpacity>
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
            <Text style={[styles.statValue, { color: theme.brand.accentText }]}>{avgMoodLabel}</Text>
            <Text style={styles.statLabel}>7-day mood</Text>
          </View>
          <View style={[styles.statCard, { borderColor: theme.colors.green[isDark ? 700 : 200] }]}>
            <Text style={[styles.statValue, { color: theme.brand.wellness }]}>
              {journalEntries.length}
            </Text>
            <Text style={styles.statLabel}>Journal entries</Text>
          </View>
        </View>

        <View style={styles.chartCard}>
          <View style={styles.chartHeader}>
            <Text style={styles.chartTitle}>Mood trend</Text>
            <Text style={styles.chartHint}>Last 7 days</Text>
          </View>
          <View style={styles.chartRow}>
            {chartDays.map((day) => {
              const height = day.score ? 14 + day.score * 15 : 8;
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
            {MOOD_OPTIONS.map((m) => (
              <View key={m.id} style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: theme.chart[m.id] }]} />
                <Text style={styles.legendText}>{m.label}</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.quickRow}>
          <TouchableOpacity
            style={[styles.quickCard, { backgroundColor: theme.brand.primarySoft }]}
            onPress={() => navigation.navigate('MoodCheckIn')}
            activeOpacity={0.85}
          >
            <Ionicons name="happy-outline" size={20} color={theme.brand.primary} />
            <Text style={[styles.quickTitle, { color: theme.brand.primary }]}>Mood check-in</Text>
            <Text style={styles.quickSub}>Log feeling & triggers</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.quickCard, { backgroundColor: theme.brand.accentSoft }]}
            onPress={() => navigation.navigate('Journal')}
            activeOpacity={0.85}
          >
            <Ionicons name="book-outline" size={20} color={theme.brand.accentText} />
            <Text style={[styles.quickTitle, { color: theme.brand.accentText }]}>Journal</Text>
            <Text style={styles.quickSub}>
              {journalEntries.length
                ? `${journalEntries.length} saved notes`
                : 'Start your first note'}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.activityCard}>
          <Text style={styles.chartTitle}>Activity</Text>
          <View style={styles.activityRow}>
            <Text style={styles.activityLabel}>Mood check-ins</Text>
            <Text style={styles.activityValue}>{moodHistory.length}</Text>
          </View>
          <View style={styles.activityRow}>
            <Text style={styles.activityLabel}>Journal reflections</Text>
            <Text style={styles.activityValue}>{journalEntries.length}</Text>
          </View>
          <View style={styles.activityRow}>
            <Text style={styles.activityLabel}>Manas messages</Text>
            <Text style={styles.activityValue}>{analytics.chatMessages}</Text>
          </View>
          <View style={styles.activityRow}>
            <Text style={styles.activityLabel}>Rooms joined</Text>
            <Text style={styles.activityValue}>{analytics.roomsJoined}</Text>
          </View>
          <View style={[styles.activityRow, styles.activityRowLast]}>
            <Text style={styles.activityLabel}>Therapy requests</Text>
            <Text style={styles.activityValue}>{analytics.bookingsRequested}</Text>
          </View>
        </View>

        <View style={styles.goalsWrap}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>Focusing on</Text>
            <TouchableOpacity onPress={() => navigation.navigate('Settings')}>
              <Text style={styles.sectionLink}>Edit</Text>
            </TouchableOpacity>
          </View>
          {goals.length > 0 ? (
            <View style={styles.goalChips}>
              {goals.map((g) => (
                <View key={g} style={styles.goalChip}>
                  <Text style={styles.goalChipText}>{GOAL_LABELS[g] || g}</Text>
                </View>
              ))}
            </View>
          ) : (
            <Text style={styles.emptyGoals}>
              No goals selected yet. Tap Edit to personalise your focus areas.
            </Text>
          )}
        </View>

        <TouchableOpacity
          style={styles.settingsNavCard}
          onPress={() => navigation.navigate('Settings')}
          activeOpacity={0.85}
        >
          <View style={styles.settingsNavIcon}>
            <Ionicons name="options-outline" size={20} color={theme.brand.primary} />
          </View>
          <View style={styles.settingsNavCopy}>
            <Text style={styles.settingsNavTitle}>Settings & account</Text>
            <Text style={styles.settingsNavSub}>
              Nickname, goals, dark theme, reminders, privacy & data
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={theme.text.muted} />
        </TouchableOpacity>

        <Text style={styles.footerNote}>ManoSetu v1 · Local-first · Blue · Orange · Green</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function createStyles(theme) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.background.app },
    screenHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 20,
      paddingTop: 12,
      paddingBottom: 8,
    },
    screenTitle: { fontSize: 28, fontWeight: '700', color: theme.text.primary },
    settingsBtn: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: theme.background.surface,
      borderWidth: 1,
      borderColor: theme.border.subtle,
      alignItems: 'center',
      justifyContent: 'center',
    },
    content: { padding: 20, paddingTop: 10, paddingBottom: 32 },
    headerCard: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: theme.background.surface,
      borderRadius: theme.radius.lg,
      padding: 16,
      borderWidth: 1,
      borderColor: theme.border.subtle,
      marginBottom: 22,
    },
    avatar: {
      width: 54,
      height: 54,
      borderRadius: 27,
      backgroundColor: theme.brand.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 14,
    },
    avatarText: { fontSize: 22, fontWeight: '800', color: theme.brand.primary },
    headerCopy: { flex: 1 },
    name: { fontSize: 20, fontWeight: '700', color: theme.text.primary },
    meta: { fontSize: 13, color: theme.text.muted, marginTop: 2 },
    todayMood: { fontSize: 13, color: theme.brand.wellness, fontWeight: '600', marginTop: 6 },
    todayMoodCta: { fontSize: 13, color: theme.brand.primary, fontWeight: '700', marginTop: 6 },
    sectionHeaderRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 10,
    },
    sectionTitle: {
      fontSize: 12,
      fontWeight: '700',
      letterSpacing: 1,
      textTransform: 'uppercase',
      color: theme.text.muted,
      marginBottom: 10,
    },
    sectionLink: { fontSize: 13, fontWeight: '700', color: theme.brand.primary },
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
    statValue: { fontSize: 19, fontWeight: '800', marginBottom: 4 },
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
      height: 104,
      marginBottom: 12,
    },
    barCol: { alignItems: 'center', flex: 1 },
    bar: { width: 18, borderRadius: 6, marginBottom: 8 },
    barLabel: { fontSize: 11, color: theme.text.muted, fontWeight: '600' },
    legendRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    legendItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    legendDot: { width: 8, height: 8, borderRadius: 4 },
    legendText: { fontSize: 11, color: theme.text.muted },
    quickRow: { flexDirection: 'row', gap: 10, marginBottom: 14 },
    quickCard: {
      flex: 1,
      borderRadius: theme.radius.lg,
      padding: 14,
      gap: 4,
    },
    quickTitle: { fontSize: 15, fontWeight: '700', marginTop: 4 },
    quickSub: { fontSize: 12, color: theme.text.secondary },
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
    goalsWrap: { marginBottom: 20 },
    goalChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    goalChip: {
      backgroundColor: theme.brand.wellnessSoft,
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: theme.radius.full,
      borderWidth: 1,
      borderColor: theme.isDark ? theme.colors.green[700] : theme.colors.green[200],
    },
    goalChipText: { fontSize: 13, fontWeight: '600', color: theme.brand.wellness },
    emptyGoals: { fontSize: 13, color: theme.text.muted, lineHeight: 19 },
    settingsNavCard: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: theme.background.surface,
      borderRadius: theme.radius.lg,
      padding: 16,
      borderWidth: 1,
      borderColor: theme.border.subtle,
      gap: 12,
    },
    settingsNavIcon: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: theme.brand.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    settingsNavCopy: { flex: 1 },
    settingsNavTitle: { fontSize: 15, fontWeight: '700', color: theme.text.primary },
    settingsNavSub: { fontSize: 13, color: theme.text.muted, marginTop: 2 },
    footerNote: {
      textAlign: 'center',
      marginTop: 18,
      fontSize: 12,
      color: theme.text.muted,
    },
  });
}
