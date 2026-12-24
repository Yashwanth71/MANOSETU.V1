import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  useWindowDimensions,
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
import { BREATHING_TECHNIQUES } from '../data/exploreCatalog';
import { apiClient, isRemoteApiConfigured } from '../services/apiClient';
import ScreeningModal from '../components/ScreeningModal';
import SosButton from '../components/ui/SosButton';
import MoodOrb from '../components/ui/MoodOrb';
import SurfaceCard from '../components/ui/SurfaceCard';
import { useTheme, fontFamily } from '../theme';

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

function pickFeaturedPractice(goals = []) {
  if (goals.includes('sleep')) {
    return BREATHING_TECHNIQUES.find((t) => t.id === 'extended') || BREATHING_TECHNIQUES[0];
  }
  if (goals.includes('focus')) {
    return BREATHING_TECHNIQUES.find((t) => t.id === 'box') || BREATHING_TECHNIQUES[0];
  }
  return BREATHING_TECHNIQUES.find((t) => t.id === 'gentle') || BREATHING_TECHNIQUES[0];
}

/**
 * Home = My Space
 * Composition: greeting → mood orbs → one featured today plate → short practice list
 * → care bridges → SOS chrome. Not a dashboard of competing cards.
 */
export default function HomeScreen() {
  const navigation = useNavigation();
  const { theme } = useTheme();
  const { width: windowWidth } = useWindowDimensions();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const moodOrbSize = Math.max(
    44,
    Math.min(58, Math.floor((windowWidth - 40) / MOOD_OPTIONS.length) - 10)
  );

  const [loading, setLoading] = useState(true);
  const [showScreening, setShowScreening] = useState(false);
  const [userId, setUserId] = useState(null);
  const [nickname, setNickname] = useState('Friend');
  const [goals, setGoals] = useState([]);
  const [todayEntry, setTodayEntry] = useState(null);
  const [journalCount, setJournalCount] = useState(0);
  const [prefs, setPrefs] = useState({ dailyReminder: true, reminderTime: 'Evening' });
  const [refreshing, setRefreshing] = useState(false);

  const featured = useMemo(() => pickFeaturedPractice(goals), [goals]);

  const practiceList = useMemo(
    () => [
      {
        id: 'manas',
        title: 'Talk with Manas',
        meta: 'Vent or find a tool',
        icon: 'chatbubbles-outline',
        accent: theme.brand.companion,
        soft: theme.brand.companionSoft,
        onPress: () => navigation.getParent()?.navigate('Manas'),
      },
      {
        id: 'journal',
        title: 'Open Journal',
        meta: journalCount ? `${journalCount} reflection${journalCount === 1 ? '' : 's'}` : 'Private notes',
        icon: 'book-outline',
        accent: theme.brand.accentText,
        soft: theme.brand.accentSoft,
        onPress: () => navigation.navigate('Journal'),
      },
      {
        id: 'explore',
        title: 'Explore Toolkit',
        meta: 'Wellbeing · Academic · Sleep · Focus',
        icon: 'grid-outline',
        accent: theme.brand.wellness,
        soft: theme.brand.wellnessSoft,
        onPress: () => navigation.navigate('Explore'),
      },
    ],
    [theme, journalCount, navigation]
  );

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
    // Persist locally first so a refresh during the optional remote submit
    // cannot re-open the screening gate (offline timeout was ~3s).
    setShowScreening(false);
    await saveScreeningStatus('true');
    if (!isRemoteApiConfigured()) return;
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
      // Offline / local-first — already saved on device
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
            <Text style={styles.heroSub}>Your My Space — one gentle step at a time.</Text>
          </View>
          <View style={styles.heroActions}>
            <SosButton compact />
            <TouchableOpacity
              style={styles.iconBtn}
              onPress={() => navigation.navigate('Settings')}
              accessibilityLabel="Open Settings"
            >
              <Ionicons name="settings-outline" size={20} color={theme.text.primary} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Mood orbs — first job */}
        <View style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>How are you?</Text>
            <TouchableOpacity onPress={() => navigation.navigate('MoodCheckIn')}>
              <Text style={styles.sectionLink}>
                {todayEntry ? 'Update' : 'Full check-in'}
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.orbRow}>
            {MOOD_OPTIONS.map((m) => (
              <MoodOrb
                key={m.id}
                mood={m}
                active={todayEntry?.mood === m.id}
                onPress={() => navigation.navigate('MoodCheckIn', { initialMood: m.id })}
                size={moodOrbSize}
              />
            ))}
          </View>

          {todayEntry && todayMoodMeta ? (
            <SurfaceCard style={styles.todayCard}>
              <View style={styles.todayTop}>
                <View style={[styles.todayIcon, { backgroundColor: `${todayMoodColor}20` }]}>
                  <Ionicons name={todayMoodMeta.activeIcon} size={22} color={todayMoodColor} />
                </View>
                <View style={styles.todayCopy}>
                  <Text style={styles.todayTitle}>
                    Feeling <Text style={{ color: todayMoodColor }}>{todayMoodMeta.label}</Text>
                  </Text>
                  <Text style={styles.todayMeta}>
                    {formatTime(todayEntry.timestamp)}
                    {todayEntry.intensity ? ` · ${todayEntry.intensity}/5` : ''}
                  </Text>
                </View>
              </View>
              {todayEntry.note ? (
                <Text style={styles.todayNote} numberOfLines={2}>
                  “{todayEntry.note}”
                </Text>
              ) : null}
            </SurfaceCard>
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

          {(todayEntry?.mood === 'rough' || todayEntry?.mood === 'low') && (
            <TouchableOpacity
              style={styles.softPrompt}
              onPress={() => navigation.getParent()?.navigate('Manas')}
            >
              <Text style={styles.softPromptText}>Feeling heavy? Talk with Manas →</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* One featured today plate — saffron energy */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Start your day</Text>
          <TouchableOpacity
            style={styles.featured}
            activeOpacity={0.9}
            onPress={() =>
              navigation.navigate('BreathingPractice', {
                techniqueId: featured.id,
                minutes: featured.minutes || 3,
              })
            }
          >
            <View style={styles.featuredOrb} />
            <Text style={styles.featuredEyebrow}>Today · {featured.minutes || 3} min</Text>
            <Text style={styles.featuredTitle}>{featured.name}</Text>
            <Text style={styles.featuredBody} numberOfLines={2}>
              {featured.description}
            </Text>
            <View style={styles.featuredCta}>
              <Text style={styles.featuredCtaText}>Begin practice</Text>
              <Ionicons name="arrow-forward" size={16} color={theme.colors.ink.strong} />
            </View>
          </TouchableOpacity>
        </View>

        {/* Short practice list */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Continue</Text>
          {practiceList.map((item) => (
            <TouchableOpacity
              key={item.id}
              style={styles.listRow}
              onPress={item.onPress}
              activeOpacity={0.88}
            >
              <View style={[styles.listOrb, { backgroundColor: item.soft }]}>
                <Ionicons name={item.icon} size={18} color={item.accent} />
              </View>
              <View style={styles.listCopy}>
                <Text style={styles.listTitle}>{item.title}</Text>
                <Text style={styles.listMeta}>{item.meta}</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={theme.text.muted} />
            </TouchableOpacity>
          ))}
        </View>

        {/* Bridges */}
        <View style={styles.bridgeRow}>
          <TouchableOpacity
            style={[styles.bridge, { backgroundColor: theme.isDark ? '#0A3A55' : '#E5F6FF' }]}
            onPress={() => navigation.getParent()?.navigate('Community')}
          >
            <Ionicons name="people-outline" size={20} color={theme.brand.peer} />
            <Text style={[styles.bridgeText, { color: theme.brand.peer }]}>Community</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.bridge, { backgroundColor: theme.isDark ? '#2A1848' : '#F0E8FF' }]}
            onPress={() => navigation.getParent()?.navigate('Therapy')}
          >
            <Ionicons name="heart-outline" size={20} color={theme.brand.therapy} />
            <Text style={[styles.bridgeText, { color: theme.brand.therapy }]}>Therapy</Text>
          </TouchableOpacity>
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

        <SurfaceCard style={styles.crisisCard} padded>
          <View style={styles.crisisHeader}>
            <Text style={styles.crisisTitle}>Need urgent help?</Text>
            <SosButton compact />
          </View>
          <Text style={styles.crisisBody}>
            If you are in crisis, reach local emergency services or a trusted helpline. ManoSetu is
            support — not emergency care.
          </Text>
        </SurfaceCard>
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
    content: { padding: 20, paddingBottom: 40 },
    heroRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
      marginBottom: 28,
      marginTop: 4,
      gap: 12,
    },
    heroCopy: { flex: 1 },
    heroActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    iconBtn: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: theme.background.surface,
      borderWidth: 1,
      borderColor: theme.border.subtle,
      alignItems: 'center',
      justifyContent: 'center',
    },
    greeting: {
      fontFamily: fontFamily.medium,
      fontSize: 15,
      color: theme.text.secondary,
    },
    name: {
      fontFamily: fontFamily.bold,
      fontSize: 32,
      color: theme.text.primary,
      letterSpacing: -0.6,
      marginBottom: 6,
    },
    heroSub: {
      fontFamily: fontFamily.regular,
      fontSize: 14,
      color: theme.text.secondary,
      lineHeight: 20,
    },
    section: { marginBottom: 28 },
    sectionHeaderRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 14,
    },
    sectionTitle: {
      fontFamily: fontFamily.bold,
      fontSize: 18,
      letterSpacing: -0.2,
      color: theme.text.primary,
      marginBottom: 14,
    },
    sectionLink: {
      fontFamily: fontFamily.bold,
      fontSize: 13,
      color: theme.brand.primary,
      marginBottom: 14,
    },
    orbRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      gap: 2,
      marginBottom: 14,
    },
    todayCard: { marginTop: 4 },
    todayTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    todayIcon: {
      width: 42,
      height: 42,
      borderRadius: 21,
      alignItems: 'center',
      justifyContent: 'center',
    },
    todayCopy: { flex: 1 },
    todayTitle: {
      fontFamily: fontFamily.bold,
      fontSize: 16,
      color: theme.text.primary,
    },
    todayMeta: {
      fontFamily: fontFamily.medium,
      fontSize: 12,
      color: theme.text.muted,
      marginTop: 2,
    },
    todayNote: {
      fontFamily: fontFamily.regular,
      fontSize: 13,
      color: theme.text.secondary,
      fontStyle: 'italic',
      lineHeight: 19,
      marginTop: 10,
    },
    softPrompt: {
      marginTop: 12,
      padding: 14,
      backgroundColor: theme.brand.companionSoft,
      borderRadius: theme.radius.md,
      borderWidth: 1,
      borderColor: theme.border.subtle,
    },
    softPromptText: {
      fontFamily: fontFamily.bold,
      color: theme.brand.companion,
      fontSize: 14,
    },
    nudgeCard: {
      marginTop: 12,
      padding: 14,
      backgroundColor: theme.brand.accentSoft,
      borderRadius: theme.radius.md,
      borderWidth: 1,
      borderColor: theme.border.subtle,
    },
    nudgeTitle: {
      fontFamily: fontFamily.bold,
      fontSize: 14,
      color: theme.brand.accentText,
      marginBottom: 4,
    },
    nudgeBody: {
      fontFamily: fontFamily.regular,
      fontSize: 13,
      color: theme.text.secondary,
      lineHeight: 19,
    },
    featured: {
      backgroundColor: theme.brand.accent,
      borderRadius: theme.radius.lg,
      padding: 20,
      overflow: 'hidden',
      position: 'relative',
    },
    featuredOrb: {
      position: 'absolute',
      width: 120,
      height: 120,
      borderRadius: 60,
      backgroundColor: 'rgba(255,255,255,0.28)',
      right: -24,
      top: -28,
    },
    featuredEyebrow: {
      fontFamily: fontFamily.bold,
      fontSize: 12,
      letterSpacing: 0.6,
      textTransform: 'uppercase',
      color: theme.colors.ink.strong,
      opacity: 0.7,
      marginBottom: 8,
    },
    featuredTitle: {
      fontFamily: fontFamily.bold,
      fontSize: 24,
      letterSpacing: -0.4,
      color: theme.colors.ink.strong,
      marginBottom: 8,
    },
    featuredBody: {
      fontFamily: fontFamily.regular,
      fontSize: 14,
      lineHeight: 20,
      color: theme.colors.ink.soft,
      marginBottom: 16,
      maxWidth: '85%',
    },
    featuredCta: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      alignSelf: 'flex-start',
      backgroundColor: 'rgba(255,255,255,0.55)',
      paddingHorizontal: 14,
      paddingVertical: 10,
      borderRadius: theme.radius.xl,
    },
    featuredCtaText: {
      fontFamily: fontFamily.bold,
      fontSize: 14,
      color: theme.colors.ink.strong,
    },
    listRow: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: theme.background.surface,
      borderRadius: theme.radius.md,
      borderWidth: 1,
      borderColor: theme.border.subtle,
      paddingVertical: 14,
      paddingHorizontal: 14,
      marginBottom: 10,
      marginTop: -4,
    },
    listOrb: {
      width: 40,
      height: 40,
      borderRadius: 20,
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 12,
    },
    listCopy: { flex: 1 },
    listTitle: {
      fontFamily: fontFamily.bold,
      fontSize: 15,
      color: theme.text.primary,
      marginBottom: 2,
    },
    listMeta: {
      fontFamily: fontFamily.medium,
      fontSize: 12,
      color: theme.text.muted,
    },
    bridgeRow: { flexDirection: 'row', gap: 10, marginBottom: 28 },
    bridge: {
      flex: 1,
      borderRadius: theme.radius.md,
      paddingVertical: 16,
      paddingHorizontal: 14,
      alignItems: 'center',
      gap: 8,
      borderWidth: 1,
      borderColor: theme.border.subtle,
    },
    bridgeText: {
      fontFamily: fontFamily.bold,
      fontSize: 13,
    },
    goalWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: -4 },
    goalPill: {
      backgroundColor: theme.brand.wellnessSoft,
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: theme.radius.full,
      borderWidth: 1,
      borderColor: theme.border.subtle,
    },
    goalPillText: {
      fontFamily: fontFamily.medium,
      fontSize: 13,
      color: theme.brand.wellness,
    },
    crisisCard: {
      backgroundColor: theme.crisis.soft,
      borderColor: theme.crisis.border,
    },
    crisisHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 8,
    },
    crisisTitle: {
      fontFamily: fontFamily.bold,
      fontSize: 14,
      color: theme.crisis.text,
    },
    crisisBody: {
      fontFamily: fontFamily.regular,
      fontSize: 13,
      color: theme.text.secondary,
      lineHeight: 20,
    },
  });
}
