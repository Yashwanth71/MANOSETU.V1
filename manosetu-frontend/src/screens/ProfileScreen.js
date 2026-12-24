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
import { useTheme, fontFamily } from '../theme';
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
    manasSessions: 0,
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

        <Text style={styles.sectionTitle}>Soft progress</Text>
        <View style={styles.statsRow}>
          <View style={[styles.statCard, { borderColor: theme.colors.blue[isDark ? 700 : 200] }]}>
            <Text style={[styles.statValue, { color: theme.brand.primary }]}>{moodHistory.length}</Text>
            <Text style={styles.statLabel}>Check-ins</Text>
          </View>
          <View style={[styles.statCard, { borderColor: theme.colors.orange[isDark ? 700 : 200] }]}>
            <Text style={[styles.statValue, { color: theme.brand.accentText }]}>{avgMoodLabel}</Text>
            <Text style={styles.statLabel}>7-day mood</Text>
          </View>
          <View style={[styles.statCard, { borderColor: theme.colors.green[isDark ? 700 : 200] }]}>
            <Text style={[styles.statValue, { color: theme.brand.wellness }]}>
              {analytics.manasSessions || 0}
            </Text>
            <Text style={styles.statLabel}>Manas sessions</Text>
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

        <Text style={styles.footerNote}>ManoSetu · Local-first · Cream · Charcoal · Bridge-blue</Text>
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
    screenTitle: {
      fontFamily: fontFamily.bold,
      fontSize: 28,
      letterSpacing: -0.4,
      color: theme.text.primary,
    },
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
    avatarText: {
      fontFamily: fontFamily.bold,
      fontSize: 22,
      color: theme.brand.primary,
    },
    headerCopy: { flex: 1 },
    name: {
      fontFamily: fontFamily.bold,
      fontSize: 20,
      color: theme.text.primary,
    },
    meta: {
      fontFamily: fontFamily.medium,
      fontSize: 13,
      color: theme.text.muted,
      marginTop: 2,
    },
    todayMood: {
      fontFamily: fontFamily.medium,
      fontSize: 13,
      color: theme.brand.wellness,
      marginTop: 6,
    },
    todayMoodCta: {
      fontFamily: fontFamily.bold,
      fontSize: 13,
      color: theme.brand.primary,
      marginTop: 6,
    },
    sectionHeaderRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 10,
    },
    sectionTitle: {
      fontFamily: fontFamily.bold,
      fontSize: 12,
      letterSpacing: 1,
      textTransform: 'uppercase',
      color: theme.text.muted,
      marginBottom: 10,
    },
    sectionLink: {
      fontFamily: fontFamily.bold,
      fontSize: 13,
      color: theme.brand.primary,
    },
    statsRow: { flexDirection: 'row', gap: 10, marginBottom: 12 },
    statCard: {
      flex: 1,
      backgroundColor: theme.background.surface,
      borderRadius: theme.radius.md,
      paddingVertical: 14,
      paddingHorizontal: 10,
      borderWidth: 1,
      borderColor: theme.border.subtle,
      alignItems: 'center',
    },
    statValue: {
      fontFamily: fontFamily.bold,
      fontSize: 19,
      marginBottom: 4,
    },
    statLabel: {
      fontFamily: fontFamily.medium,
      fontSize: 11,
      color: theme.text.muted,
      textAlign: 'center',
    },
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
    chartTitle: {
      fontFamily: fontFamily.bold,
      fontSize: 16,
      color: theme.text.primary,
    },
    chartHint: {
      fontFamily: fontFamily.medium,
      fontSize: 12,
      color: theme.text.muted,
    },
    chartRow: {
      flexDirection: 'row',
      alignItems: 'flex-end',
      justifyContent: 'space-between',
      height: 104,
      marginBottom: 12,
    },
    barCol: { alignItems: 'center', flex: 1 },
    bar: { width: 18, borderRadius: 6, marginBottom: 8 },
    barLabel: {
      fontFamily: fontFamily.medium,
      fontSize: 11,
      color: theme.text.muted,
    },
    legendRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    legendItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    legendDot: { width: 8, height: 8, borderRadius: 4 },
    legendText: {
      fontFamily: fontFamily.medium,
      fontSize: 11,
      color: theme.text.muted,
    },
    quickRow: { flexDirection: 'row', gap: 10, marginBottom: 14 },
    quickCard: {
      flex: 1,
      borderRadius: theme.radius.lg,
      padding: 14,
      gap: 4,
      borderWidth: 1,
      borderColor: theme.border.subtle,
    },
    quickTitle: {
      fontFamily: fontFamily.bold,
      fontSize: 15,
      marginTop: 4,
    },
    quickSub: {
      fontFamily: fontFamily.regular,
      fontSize: 12,
      color: theme.text.secondary,
    },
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
    activityLabel: {
      fontFamily: fontFamily.regular,
      fontSize: 14,
      color: theme.text.secondary,
    },
    activityValue: {
      fontFamily: fontFamily.bold,
      fontSize: 15,
      color: theme.text.primary,
    },
    goalsWrap: { marginBottom: 20 },
    goalChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    goalChip: {
      backgroundColor: theme.brand.wellnessSoft,
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: theme.radius.full,
      borderWidth: 1,
      borderColor: theme.border.subtle,
    },
    goalChipText: {
      fontFamily: fontFamily.medium,
      fontSize: 13,
      color: theme.brand.wellness,
    },
    emptyGoals: {
      fontFamily: fontFamily.regular,
      fontSize: 13,
      color: theme.text.muted,
      lineHeight: 19,
    },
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
    settingsNavTitle: {
      fontFamily: fontFamily.bold,
      fontSize: 15,
      color: theme.text.primary,
    },
    settingsNavSub: {
      fontFamily: fontFamily.medium,
      fontSize: 13,
      color: theme.text.muted,
      marginTop: 2,
    },
    footerNote: {
      fontFamily: fontFamily.medium,
      textAlign: 'center',
      marginTop: 18,
      fontSize: 12,
      color: theme.text.muted,
    },
  });
}
