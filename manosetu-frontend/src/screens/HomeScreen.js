import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import {
  getUserId,
  getScreeningStatus,
  saveScreeningStatus,
  getNickname,
  getGoals,
  getTodayMoodEntry,
  getJournalEntries,
  getPreferences,
} from '../storage/secureStore';
import { MOOD_OPTIONS, GOAL_LABELS, getMoodMeta } from '../data/moodOptions';
import { apiClient } from '../services/apiClient';
import ScreeningModal from '../components/ScreeningModal';
import { useTheme } from '../theme';

function greetingForHour() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

function reminderSlotForHour(hour = new Date().getHours()) {
  if (hour < 12) return 'Morning';
  if (hour < 17) return 'Afternoon';
  return 'Evening';
}

function formatTime(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}

export default function HomeScreen() {
  const navigation = useNavigation();
  const { theme } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const quickActions = useMemo(
    () => [
      {
        id: 'chat',
        title: 'Talk to Manas',
        subtitle: 'AI companion, always here',
        icon: 'chatbubbles-outline',
        target: { type: 'tab', name: 'Manas AI' },
        tint: theme.brand.primarySoft,
        accent: theme.brand.primary,
      },
      {
        id: 'journal',
        title: 'Write in Journal',
        subtitle: 'Private reflections & prompts',
        icon: 'book-outline',
        target: { type: 'stack', name: 'Journal' },
        tint: theme.brand.accentSoft,
        accent: theme.brand.accent,
        accentText: theme.brand.accentText,
      },
      {
        id: 'community',
        title: 'Join a room',
        subtitle: 'Peer support, moderated',
        icon: 'people-outline',
        target: { type: 'tab', name: 'Community' },
        tint: theme.brand.wellnessSoft,
        accent: theme.brand.wellness,
      },
      {
        id: 'explore',
        title: 'Explore practices',
        subtitle: 'Breathing, reads, grounding',
        icon: 'leaf-outline',
        target: { type: 'stack', name: 'Explore' },
        tint: theme.brand.primarySoft,
        accent: theme.brand.primary,
      },
      {
        id: 'therapy',
        title: 'Book therapy',
        subtitle: 'Licensed professionals',
        icon: 'heart-outline',
        target: { type: 'tab', name: 'Therapy' },
        tint: theme.brand.accentSoft,
        accent: theme.brand.accent,
        accentText: theme.brand.accentText,
      },
    ],
    [theme]
  );

  const openAction = (action) => {
    if (action.target.type === 'stack') {
      navigation.navigate(action.target.name);
      return;
    }
    navigation.getParent()?.navigate(action.target.name) || navigation.navigate(action.target.name);
  };

  const [loading, setLoading] = useState(true);
  const [showScreening, setShowScreening] = useState(false);
  const [userId, setUserId] = useState(null);
  const [nickname, setNickname] = useState('Friend');
  const [goals, setGoals] = useState([]);
  const [todayEntry, setTodayEntry] = useState(null);
  const [journalCount, setJournalCount] = useState(0);
  const [prefs, setPrefs] = useState({ dailyReminder: true, reminderTime: 'Evening' });
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const [id, isScreened, name, savedGoals, moodEntry, journalEntries, userPrefs] = await Promise.all([
      getUserId(),
      getScreeningStatus(),
      getNickname(),
      getGoals(),
      getTodayMoodEntry(),
      getJournalEntries(),
      getPreferences(),
    ]);

    setUserId(id);
    setNickname(name || 'Friend');
    setGoals(savedGoals || []);
    setTodayEntry(moodEntry);
    setJournalCount(journalEntries.length);
    setPrefs(userPrefs);

    if (isScreened === 'true') {
      setShowScreening(false);
    } else {
      setShowScreening(true);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const handleScreeningComplete = async (answers) => {
    setShowScreening(false);
    await saveScreeningStatus('true');
    try {
      await apiClient.post(
        '/screen/submit',
        {
          user_id: userId || 'local-guest',
          instrument_type: 'PHQ2',
          responses: answers,
        },
        { timeout: 3000, _silent: true }
      );
    } catch {
      // Offline / local-first fallback — screening already saved on device
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={theme.brand.primary} />
      </View>
    );
  }

  const todayMoodMeta = todayEntry ? getMoodMeta(todayEntry.mood) : null;
  const todayMoodColor = todayEntry
    ? theme.chart[todayEntry.mood] || theme.brand.primary
    : theme.brand.primary;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreeningModal visible={showScreening} onComplete={handleScreeningComplete} />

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
        <View style={styles.heroRow}>
          <View style={styles.heroCopy}>
            <Text style={styles.greeting}>{greetingForHour()},</Text>
            <Text style={styles.name}>{nickname}</Text>
            <Text style={styles.heroSub}>Your ManoSetu space is ready whenever you are.</Text>
          </View>
          <TouchableOpacity
            style={styles.settingsBtn}
            onPress={() => navigation.navigate('Settings')}
            accessibilityLabel="Open Settings"
          >
            <Ionicons name="settings-outline" size={22} color={theme.text.primary} />
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>Daily mood check-in</Text>
            <TouchableOpacity onPress={() => navigation.navigate('MoodCheckIn')}>
              <Text style={styles.sectionLink}>
                {todayEntry ? 'Log again →' : 'Full check-in →'}
              </Text>
            </TouchableOpacity>
          </View>

          {todayEntry && todayMoodMeta ? (
            <View style={[styles.todayCard, { borderColor: `${todayMoodColor}55` }]}>
              <View style={styles.todayTop}>
                <View style={[styles.todayIcon, { backgroundColor: `${todayMoodColor}20` }]}>
                  <Ionicons name={todayMoodMeta.activeIcon} size={24} color={todayMoodColor} />
                </View>
                <View style={styles.todayCopy}>
                  <Text style={styles.todayTitle}>
                    Feeling <Text style={{ color: todayMoodColor }}>{todayMoodMeta.label}</Text>
                  </Text>
                  <Text style={styles.todayMeta}>
                    Logged at {formatTime(todayEntry.timestamp)}
                    {todayEntry.intensity ? ` · Intensity ${todayEntry.intensity}/5` : ''}
                  </Text>
                </View>
              </View>

              {todayEntry.emotions?.length > 0 && (
                <View style={styles.todayEmotions}>
                  {todayEntry.emotions.slice(0, 4).map((e) => (
                    <View key={e} style={styles.emotionTag}>
                      <Text style={styles.emotionTagText}>{e}</Text>
                    </View>
                  ))}
                </View>
              )}

              {todayEntry.note ? (
                <Text style={styles.todayNote} numberOfLines={2}>
                  “{todayEntry.note}”
                </Text>
              ) : null}

              <View style={styles.todayActions}>
                <TouchableOpacity
                  style={styles.todayActionBtn}
                  onPress={() => navigation.navigate('MoodCheckIn')}
                >
                  <Ionicons name="add-circle-outline" size={16} color={theme.brand.primary} />
                  <Text style={styles.todayActionText}>Update mood</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.todayActionBtn}
                  onPress={() =>
                    navigation.navigate('Journal', {
                      openComposer: true,
                      initialMood: todayEntry.mood,
                    })
                  }
                >
                  <Ionicons name="create-outline" size={16} color={theme.brand.accentText} />
                  <Text style={[styles.todayActionText, { color: theme.brand.accentText }]}>
                    Add journal note
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : null}

          {!todayEntry &&
          prefs.dailyReminder &&
          reminderSlotForHour() === (prefs.reminderTime || 'Evening') ? (
            <TouchableOpacity
              style={styles.nudgeCard}
              onPress={() => navigation.navigate('MoodCheckIn')}
              activeOpacity={0.88}
            >
              <Text style={styles.nudgeTitle}>A gentle check-in, if you like</Text>
              <Text style={styles.nudgeBody}>
                {prefs.reminderTime || 'Evening'} is a nice time to notice how you feel. No pressure
                — whenever you are ready.
              </Text>
            </TouchableOpacity>
          ) : null}

          <View style={styles.moodRow}>
            {MOOD_OPTIONS.map((m) => {
              const active = todayEntry?.mood === m.id;
              const mColor = theme.chart[m.id] || theme.brand.primary;
              return (
                <TouchableOpacity
                  key={m.id}
                  style={[
                    styles.moodChip,
                    active && { backgroundColor: mColor, borderColor: mColor },
                  ]}
                  onPress={() => navigation.navigate('MoodCheckIn', { initialMood: m.id })}
                  activeOpacity={0.85}
                >
                  <Ionicons
                    name={active ? m.activeIcon : m.icon}
                    size={16}
                    color={active ? theme.text.onPrimary : mColor}
                  />
                  <Text style={[styles.moodLabel, active && styles.moodLabelActive]}>
                    {m.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {todayEntry?.mood === 'rough' || todayEntry?.mood === 'low' ? (
            <TouchableOpacity
              style={styles.softPrompt}
              onPress={() => navigation.getParent()?.navigate('Manas AI')}
            >
              <Text style={styles.softPromptText}>Feeling heavy? Talk with Manas →</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Your care path</Text>
          {quickActions.map((action) => (
            <TouchableOpacity
              key={action.id}
              style={[styles.actionCard, { backgroundColor: action.tint }]}
              onPress={() => openAction(action)}
              activeOpacity={0.88}
            >
              <View style={[styles.actionAccent, { backgroundColor: action.accent }]} />
              <Ionicons
                name={action.icon}
                size={20}
                color={action.accentText || action.accent}
                style={styles.actionIcon}
              />
              <View style={styles.actionCopy}>
                <Text style={[styles.actionTitle, { color: action.accentText || action.accent }]}>
                  {action.title}
                </Text>
                <Text style={styles.actionSub}>
                  {action.id === 'journal' && journalCount > 0
                    ? `${journalCount} saved ${journalCount === 1 ? 'reflection' : 'reflections'}`
                    : action.subtitle}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={action.accentText || action.accent} />
            </TouchableOpacity>
          ))}
        </View>

        {goals.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>Focusing on</Text>
              <TouchableOpacity onPress={() => navigation.navigate('Settings')}>
                <Text style={styles.sectionLink}>Edit</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.goalWrap}>
              {goals.map((g) => (
                <View key={g} style={styles.goalPill}>
                  <Text style={styles.goalPillText}>{GOAL_LABELS[g] || g}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        <View style={styles.crisisCard}>
          <Text style={styles.crisisTitle}>Need urgent help?</Text>
          <Text style={styles.crisisBody}>
            If you are in crisis, reach local emergency services or a trusted helpline. ManoSetu is
            support — not emergency care.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function createStyles(theme) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.background.app },
    center: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: theme.background.app,
    },
    content: { padding: 20, paddingBottom: 32 },
    heroRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
      marginBottom: 24,
      marginTop: 4,
      gap: 12,
    },
    heroCopy: { flex: 1 },
    settingsBtn: {
      width: 42,
      height: 42,
      borderRadius: 21,
      backgroundColor: theme.background.surface,
      borderWidth: 1,
      borderColor: theme.border.subtle,
      alignItems: 'center',
      justifyContent: 'center',
    },
    greeting: { fontSize: 16, color: theme.text.secondary, fontWeight: '500' },
    name: {
      fontSize: 30,
      fontWeight: '700',
      color: theme.brand.primary,
      letterSpacing: -0.5,
      marginBottom: 6,
    },
    heroSub: { fontSize: 14, color: theme.text.secondary, lineHeight: 20 },
    section: { marginBottom: 26 },
    sectionHeaderRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 12,
    },
    sectionTitle: {
      fontSize: 12,
      fontWeight: '700',
      letterSpacing: 1,
      textTransform: 'uppercase',
      color: theme.text.muted,
      marginBottom: 0,
    },
    sectionLink: {
      fontSize: 13,
      fontWeight: '700',
      color: theme.brand.primary,
    },
    todayCard: {
      backgroundColor: theme.background.surface,
      borderRadius: theme.radius.lg,
      padding: 14,
      borderWidth: 1.5,
      marginBottom: 12,
    },
    todayTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    todayIcon: {
      width: 44,
      height: 44,
      borderRadius: 22,
      alignItems: 'center',
      justifyContent: 'center',
    },
    todayCopy: { flex: 1 },
    todayTitle: { fontSize: 16, fontWeight: '700', color: theme.text.primary },
    todayMeta: { fontSize: 12, color: theme.text.muted, marginTop: 2 },
    todayEmotions: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
    emotionTag: {
      backgroundColor: theme.background.app,
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: theme.radius.full,
      borderWidth: 1,
      borderColor: theme.border.subtle,
    },
    emotionTagText: { fontSize: 12, fontWeight: '600', color: theme.text.secondary },
    todayNote: {
      fontSize: 13,
      color: theme.text.secondary,
      fontStyle: 'italic',
      lineHeight: 19,
      marginTop: 10,
    },
    todayActions: {
      flexDirection: 'row',
      gap: 10,
      marginTop: 12,
      paddingTop: 10,
      borderTopWidth: 1,
      borderTopColor: theme.border.subtle,
    },
    todayActionBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      paddingVertical: 4,
      paddingRight: 8,
    },
    todayActionText: { fontSize: 13, fontWeight: '700', color: theme.brand.primary },
    moodRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    moodChip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingVertical: 10,
      paddingHorizontal: 14,
      borderRadius: theme.radius.full,
      backgroundColor: theme.background.surface,
      borderWidth: 1.5,
      borderColor: theme.border.subtle,
    },
    moodLabel: { fontSize: 13, fontWeight: '600', color: theme.text.primary },
    moodLabelActive: { color: theme.text.onPrimary },
    softPrompt: {
      marginTop: 12,
      padding: 14,
      backgroundColor: theme.brand.accentSoft,
      borderRadius: theme.radius.md,
      borderWidth: 1,
      borderColor: theme.isDark ? theme.colors.orange[800] : theme.colors.orange[200],
    },
    softPromptText: { color: theme.brand.accentText, fontWeight: '600', fontSize: 14 },
    nudgeCard: {
      marginBottom: 12,
      padding: 14,
      backgroundColor: theme.brand.accentSoft,
      borderRadius: theme.radius.md,
      borderWidth: 1,
      borderColor: theme.isDark ? theme.colors.orange[800] : theme.colors.orange[200],
    },
    nudgeTitle: { fontSize: 14, fontWeight: '700', color: theme.brand.accentText, marginBottom: 4 },
    nudgeBody: { fontSize: 13, color: theme.text.secondary, lineHeight: 19 },
    actionCard: {
      flexDirection: 'row',
      alignItems: 'center',
      borderRadius: theme.radius.lg,
      paddingVertical: 15,
      paddingHorizontal: 14,
      marginBottom: 10,
      marginTop: 2,
      overflow: 'hidden',
    },
    actionAccent: { width: 4, height: 34, borderRadius: 2, marginRight: 12 },
    actionIcon: { marginRight: 10 },
    actionCopy: { flex: 1 },
    actionTitle: { fontSize: 15, fontWeight: '700', marginBottom: 2 },
    actionSub: { fontSize: 13, color: theme.text.secondary },
    goalWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    goalPill: {
      backgroundColor: theme.brand.wellnessSoft,
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: theme.radius.full,
      borderWidth: 1,
      borderColor: theme.isDark ? theme.colors.green[700] : theme.colors.green[200],
    },
    goalPillText: { fontSize: 13, fontWeight: '600', color: theme.brand.wellness },
    crisisCard: {
      backgroundColor: theme.crisis.soft,
      borderRadius: theme.radius.md,
      padding: 16,
      borderWidth: 1,
      borderColor: theme.crisis.border,
    },
    crisisTitle: { fontSize: 14, fontWeight: '700', color: theme.crisis.text, marginBottom: 6 },
    crisisBody: { fontSize: 13, color: theme.text.secondary, lineHeight: 20 },
  });
}
