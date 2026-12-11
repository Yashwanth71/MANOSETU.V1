import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ActivityIndicator,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import {
  getUserId,
  getScreeningStatus,
  saveScreeningStatus,
  getNickname,
  getGoals,
  getTodayMood,
  saveTodayMood,
} from '../storage/secureStore';
import { apiClient } from '../services/apiClient';
import ScreeningModal from '../components/ScreeningModal';
import { theme } from '../theme';

const MOODS = [
  { id: 'great', label: 'Great', color: theme.colors.green[500] },
  { id: 'okay', label: 'Okay', color: theme.colors.blue[500] },
  { id: 'low', label: 'Low', color: theme.colors.orange[500] },
  { id: 'rough', label: 'Rough', color: theme.colors.orange[700] },
];

const GOAL_LABELS = {
  stress: 'Ease stress',
  anxiety: 'Calm anxiety',
  sleep: 'Sleep better',
  mood: 'Lift mood',
  focus: 'Stay focused',
  talk: 'Talk it out',
};

const QUICK_ACTIONS = [
  {
    id: 'chat',
    title: 'Talk to Manas',
    subtitle: 'AI companion, always here',
    tab: 'Manas AI',
    tint: theme.colors.blue[50],
    accent: theme.colors.blue[600],
  },
  {
    id: 'therapy',
    title: 'Book therapy',
    subtitle: 'Licensed professionals',
    tab: 'Therapy',
    tint: theme.colors.orange[50],
    accent: theme.colors.orange[600],
  },
  {
    id: 'community',
    title: 'Join a room',
    subtitle: 'Peer support, moderated',
    tab: 'Community',
    tint: theme.colors.green[50],
    accent: theme.colors.green[600],
  },
];

function greetingForHour() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

/**
 * Amaha/Calm-style home: greeting, mood check-in, care-path quick actions,
 * goals mirror — not an empty dashboard.
 */
export default function HomeScreen() {
  const navigation = useNavigation();
  const [loading, setLoading] = useState(true);
  const [showScreening, setShowScreening] = useState(false);
  const [userId, setUserId] = useState(null);
  const [nickname, setNickname] = useState('Friend');
  const [goals, setGoals] = useState([]);
  const [mood, setMood] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const id = await getUserId();
    const isScreened = await getScreeningStatus();
    const name = await getNickname();
    const savedGoals = await getGoals();
    const todayMood = await getTodayMood();

    setUserId(id);
    setNickname(name || 'Friend');
    setGoals(savedGoals || []);
    setMood(todayMood);

    if (isScreened !== 'true') {
      setShowScreening(true);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useFocusEffect(
    useCallback(() => {
      getTodayMood().then(setMood);
    }, [])
  );

  const handleScreeningComplete = async (answers) => {
    try {
      setLoading(true);
      await apiClient.post('/assess/submit', {
        user_id: userId,
        answers,
      });
      await saveScreeningStatus('true');
      setShowScreening(false);
    } catch (error) {
      console.error('Critical Assessment Submission Error:', error);
      // Soft-fail for offline: still unlock home so UX isn't blocked forever
      await saveScreeningStatus('true');
      setShowScreening(false);
    } finally {
      setLoading(false);
    }
  };

  const onPickMood = async (id) => {
    setMood(id);
    await saveTodayMood(id);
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

  return (
    <SafeAreaView style={styles.container}>
      <ScreeningModal visible={showScreening} onComplete={handleScreeningComplete} />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.brand.primary} />
        }
      >
        <View style={styles.hero}>
          <Text style={styles.greeting}>{greetingForHour()},</Text>
          <Text style={styles.name}>{nickname}</Text>
          <Text style={styles.heroSub}>Your ManoSetu space is ready whenever you are.</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>How are you feeling?</Text>
          <View style={styles.moodRow}>
            {MOODS.map((m) => {
              const active = mood === m.id;
              return (
                <TouchableOpacity
                  key={m.id}
                  style={[styles.moodChip, active && { backgroundColor: m.color, borderColor: m.color }]}
                  onPress={() => onPickMood(m.id)}
                  activeOpacity={0.85}
                >
                  <Text style={[styles.moodLabel, active && styles.moodLabelActive]}>{m.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
          {mood === 'rough' || mood === 'low' ? (
            <TouchableOpacity
              style={styles.softPrompt}
              onPress={() => navigation.navigate('Manas AI')}
            >
              <Text style={styles.softPromptText}>Feeling heavy? Talk with Manas →</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Your care path</Text>
          {QUICK_ACTIONS.map((action) => (
            <TouchableOpacity
              key={action.id}
              style={[styles.actionCard, { backgroundColor: action.tint }]}
              onPress={() => navigation.navigate(action.tab)}
              activeOpacity={0.88}
            >
              <View style={[styles.actionAccent, { backgroundColor: action.accent }]} />
              <View style={styles.actionCopy}>
                <Text style={[styles.actionTitle, { color: action.accent }]}>{action.title}</Text>
                <Text style={styles.actionSub}>{action.subtitle}</Text>
              </View>
              <Text style={[styles.actionChevron, { color: action.accent }]}>›</Text>
            </TouchableOpacity>
          ))}
        </View>

        {goals.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Focusing on</Text>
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
            If you are in crisis, reach local emergency services or a trusted helpline. ManoSetu is support — not emergency care.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.background.app },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: theme.background.app },
  content: { padding: 20, paddingBottom: 40 },
  hero: { marginBottom: 28, marginTop: 8 },
  greeting: { fontSize: 16, color: theme.text.secondary, fontWeight: '500' },
  name: {
    fontSize: 32,
    fontWeight: '700',
    color: theme.brand.primary,
    letterSpacing: -0.5,
    marginBottom: 8,
  },
  heroSub: { fontSize: 15, color: theme.text.secondary, lineHeight: 22 },
  section: { marginBottom: 28 },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 1,
    textTransform: 'uppercase',
    color: theme.text.muted,
    marginBottom: 12,
  },
  moodRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  moodChip: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: theme.radius.full,
    backgroundColor: theme.background.surface,
    borderWidth: 1.5,
    borderColor: theme.border.subtle,
  },
  moodLabel: { fontSize: 14, fontWeight: '600', color: theme.text.primary },
  moodLabelActive: { color: theme.text.inverse },
  softPrompt: {
    marginTop: 14,
    padding: 14,
    backgroundColor: theme.colors.orange[50],
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.orange[200],
  },
  softPromptText: { color: theme.colors.orange[700], fontWeight: '600', fontSize: 14 },
  actionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: theme.radius.lg,
    paddingVertical: 16,
    paddingHorizontal: 14,
    marginBottom: 10,
    overflow: 'hidden',
  },
  actionAccent: { width: 4, height: 36, borderRadius: 2, marginRight: 14 },
  actionCopy: { flex: 1 },
  actionTitle: { fontSize: 16, fontWeight: '700', marginBottom: 2 },
  actionSub: { fontSize: 13, color: theme.text.secondary },
  actionChevron: { fontSize: 28, fontWeight: '300', paddingLeft: 8 },
  goalWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  goalPill: {
    backgroundColor: theme.colors.green[50],
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: theme.radius.full,
    borderWidth: 1,
    borderColor: theme.colors.green[200],
  },
  goalPillText: { fontSize: 13, fontWeight: '600', color: theme.colors.green[700] },
  crisisCard: {
    backgroundColor: theme.colors.semantic.crisisSoft,
    borderRadius: theme.radius.md,
    padding: 16,
    borderWidth: 1,
    borderColor: '#FED7D7',
  },
  crisisTitle: { fontSize: 14, fontWeight: '700', color: theme.colors.semantic.crisis, marginBottom: 6 },
  crisisBody: { fontSize: 13, color: theme.text.secondary, lineHeight: 20 },
});
