import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Switch,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme';
import { showAlert } from '../utils/alert';
import { GOAL_OPTIONS } from '../data/moodOptions';
import { AuthService } from '../services/authService';
import {
  getNickname,
  saveNickname,
  getGoals,
  saveGoals,
  getUserId,
  getSessionMode,
  getPreferences,
  savePreferences,
  saveScreeningStatus,
  saveSessionMode,
  clearSessionKeepProfilePrefs,
  clearAllUserData,
  saveThemeMode,
} from '../storage/secureStore';

const REMINDER_SLOTS = ['Morning', 'Afternoon', 'Evening'];

export default function SettingsScreen({ navigation, onSessionReset }) {
  const { theme, isDark, setMode } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const [nickname, setNickname] = useState('');
  const [savedNickname, setSavedNickname] = useState('');
  const [goals, setGoals] = useState([]);
  const [userId, setUserId] = useState('');
  const [sessionMode, setSessionMode] = useState('offline');
  const [prefs, setPrefs] = useState({
    dailyReminder: true,
    reminderTime: 'Evening',
    autoSaveMoodNoteToJournal: true,
  });
  const [syncing, setSyncing] = useState(false);
  const [goalsLoaded, setGoalsLoaded] = useState(false);
  const goalsRef = useRef([]);
  const goalsLoadedRef = useRef(false);
  const goalsPersistRef = useRef(Promise.resolve());
  const goalsPersistPendingRef = useRef(0);
  const goalsLocalGenRef = useRef(0);

  const persistGoals = useCallback((nextGoals) => {
    if (!goalsLoadedRef.current) return;
    const snapshot = Array.isArray(nextGoals) ? [...nextGoals] : [];
    goalsPersistPendingRef.current += 1;
    goalsPersistRef.current = goalsPersistRef.current
      .then(() => saveGoals(snapshot))
      .catch(() => {})
      .finally(() => {
        goalsPersistPendingRef.current = Math.max(0, goalsPersistPendingRef.current - 1);
      });
  }, []);

  const load = useCallback(async () => {
    const goalsGenAtStart = goalsLocalGenRef.current;
    const persistPendingAtStart = goalsPersistPendingRef.current;
    const [name, savedGoals, id, mode, userPrefs] = await Promise.all([
      getNickname(),
      getGoals(),
      getUserId(),
      getSessionMode(),
      getPreferences(),
    ]);
    const cleanName = name || 'Friend';
    setNickname(cleanName);
    setSavedNickname(cleanName);
    const goalsChangedDuringLoad = goalsLocalGenRef.current !== goalsGenAtStart;
    const persistInFlight =
      persistPendingAtStart > 0 || goalsPersistPendingRef.current > 0;
    const firstGoalsLoad = !goalsLoadedRef.current;
    // First load always applies storage: a tap cannot have produced a valid local edit yet.
    // After that, keep the in-memory toggle list while a write is queued or a later toggle landed.
    if (firstGoalsLoad || (!goalsChangedDuringLoad && !persistInFlight)) {
      const nextGoals = savedGoals || [];
      goalsRef.current = nextGoals;
      setGoals(nextGoals);
    }
    if (firstGoalsLoad) {
      goalsLoadedRef.current = true;
      setGoalsLoaded(true);
    }
    setUserId(id || '');
    setSessionMode(mode || 'offline');
    setPrefs(userPrefs);
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const handleSaveNickname = async () => {
    const clean = nickname.trim() || 'Friend';
    await saveNickname(clean);
    setNickname(clean);
    setSavedNickname(clean);
    showAlert('Saved', `Your display name is now "${clean}".`);
  };

  const toggleGoal = (goalId) => {
    if (!goalsLoadedRef.current) return;
    const prev = goalsRef.current || [];
    const next = prev.includes(goalId)
      ? prev.filter((g) => g !== goalId)
      : [...prev, goalId];
    goalsRef.current = next;
    goalsLocalGenRef.current += 1;
    setGoals(next);
    persistGoals(next);
  };

  const updatePref = async (patch) => {
    const next = await savePreferences(patch);
    setPrefs(next);
  };

  const handleRetakeCheckIn = () => {
    showAlert(
      'Retake wellness check-in',
      'This will show the short 4-question PHQ/GAD check-in next time you open Home.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Retake now',
          onPress: async () => {
            await saveScreeningStatus('false');
            navigation.goBack();
            navigation.getParent()?.navigate('Home', { screen: 'HomeMain' });
          },
        },
      ]
    );
  };

  const handleRetrySync = async () => {
    if (syncing) return;
    setSyncing(true);
    try {
      const id = await AuthService.initializeAnonymousSession({ timeoutMs: 4000 });
      setUserId(id);
      setSessionMode('online');
      showAlert('Connected', 'Synced anonymous session with ManoSetu server.');
    } catch {
      setSessionMode('offline');
      await saveSessionMode('offline');
      showAlert(
        'Offline mode active',
        'ManoSetu server is not reachable right now. Your moods, journal, and preferences continue saving privately on this device.'
      );
    } finally {
      setSyncing(false);
    }
  };

  const handleLogout = () => {
    showAlert(
      'Start fresh session',
      'End this anonymous session ID and create a new guest session? Your moods, journal, and preferences stay on this device.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset session',
          onPress: async () => {
            await clearSessionKeepProfilePrefs();
            onSessionReset?.({ wipeProfile: false });
          },
        },
      ]
    );
  };

  const handleDeleteData = () => {
    showAlert(
      'Delete all local data',
      'This permanently erases your nickname, focus goals, mood logs, journal entries, and session from this device. This cannot be undone.',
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

  const nicknameDirty = nickname.trim() !== savedNickname.trim();
  const idHint = userId ? `${userId.slice(0, 10)}…` : 'Guest';

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={22} color={theme.brand.primary} />
          <Text style={styles.backText}>Back</Text>
        </TouchableOpacity>
        <Text style={styles.topBarTitle}>Settings</Text>
        <View style={styles.topBarSpacer} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.sectionTitle}>Profile</Text>
        <View style={styles.card}>
          <Text style={styles.fieldLabel}>Display nickname</Text>
          <View style={styles.nicknameRow}>
            <TextInput
              style={styles.input}
              value={nickname}
              onChangeText={setNickname}
              placeholder="Your nickname"
              placeholderTextColor={theme.text.muted}
              maxLength={24}
            />
            <TouchableOpacity
              style={[styles.saveSmallBtn, !nicknameDirty && styles.saveSmallBtnMuted]}
              disabled={!nicknameDirty}
              onPress={handleSaveNickname}
            >
              <Text style={styles.saveSmallBtnText}>Save</Text>
            </TouchableOpacity>
          </View>

          <Text style={[styles.fieldLabel, { marginTop: 18 }]}>Focusing on</Text>
          <Text style={styles.fieldHint}>
            Select what matters to you right now — updates Home and Profile immediately.
          </Text>
          <View style={styles.goalWrap}>
            {GOAL_OPTIONS.map((g) => {
              const active = goals.includes(g.id);
              return (
                <TouchableOpacity
                  key={g.id}
                  style={[
                    styles.goalChip,
                    active && styles.goalChipActive,
                    !goalsLoaded && styles.goalChipDisabled,
                  ]}
                  disabled={!goalsLoaded}
                  onPress={() => toggleGoal(g.id)}
                >
                  <Text style={[styles.goalChipText, active && styles.goalChipTextActive]}>
                    {g.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <Text style={styles.sectionTitle}>Appearance</Text>
        <View style={styles.cardNoPad}>
          <View style={[styles.row, styles.rowLast]}>
            <View style={styles.rowCopy}>
              <Text style={styles.rowTitle}>Dark theme</Text>
              <Text style={styles.rowSub}>Softer contrast for evening check-ins</Text>
            </View>
            <Switch
              value={isDark}
              onValueChange={(v) => setMode(v ? 'dark' : 'light')}
              trackColor={{ false: theme.border.strong, true: theme.colors.blue[400] }}
              thumbColor={isDark ? theme.brand.primary : theme.background.surface}
            />
          </View>
        </View>

        <Text style={styles.sectionTitle}>Mood & Journal preferences</Text>
        <View style={styles.cardNoPad}>
          <View style={styles.row}>
            <View style={styles.rowCopy}>
              <Text style={styles.rowTitle}>Daily check-in nudge</Text>
              <Text style={styles.rowSub}>Gentle prompt preference on Home</Text>
            </View>
            <Switch
              value={!!prefs.dailyReminder}
              onValueChange={(v) => updatePref({ dailyReminder: v })}
              trackColor={{ false: theme.border.strong, true: theme.colors.blue[400] }}
              thumbColor={prefs.dailyReminder ? theme.brand.primary : theme.background.surface}
            />
          </View>

          {prefs.dailyReminder ? (
            <View style={styles.slotRow}>
              <Text style={styles.slotLabel}>Preferred time</Text>
              <View style={styles.slotPills}>
                {REMINDER_SLOTS.map((slot) => {
                  const active = prefs.reminderTime === slot;
                  return (
                    <TouchableOpacity
                      key={slot}
                      style={[styles.slotPill, active && styles.slotPillActive]}
                      onPress={() => updatePref({ reminderTime: slot })}
                    >
                      <Text style={[styles.slotPillText, active && styles.slotPillTextActive]}>
                        {slot}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          ) : null}

          <View style={styles.row}>
            <View style={styles.rowCopy}>
              <Text style={styles.rowTitle}>Auto-save mood notes to Journal</Text>
              <Text style={styles.rowSub}>Default toggle when writing a check-in reflection</Text>
            </View>
            <Switch
              value={prefs.autoSaveMoodNoteToJournal !== false}
              onValueChange={(v) => updatePref({ autoSaveMoodNoteToJournal: v })}
              trackColor={{ false: theme.border.strong, true: theme.colors.blue[400] }}
              thumbColor={
                prefs.autoSaveMoodNoteToJournal !== false
                  ? theme.brand.primary
                  : theme.background.surface
              }
            />
          </View>

          <TouchableOpacity style={[styles.row, styles.rowLast]} onPress={handleRetakeCheckIn}>
            <View style={styles.rowCopy}>
              <Text style={styles.rowTitle}>Retake PHQ / GAD check-in</Text>
              <Text style={styles.rowSub}>Refresh your 2-week wellness baseline</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={theme.text.muted} />
          </TouchableOpacity>
        </View>

        <Text style={styles.sectionTitle}>Privacy & Connection</Text>
        <View style={styles.cardNoPad}>
          <View style={styles.row}>
            <View style={styles.rowCopy}>
              <Text style={styles.rowTitle}>Anonymous identity</Text>
              <Text style={styles.rowSub}>Session ID: {idHint}</Text>
            </View>
            <View
              style={[
                styles.statusBadge,
                {
                  backgroundColor:
                    sessionMode === 'online'
                      ? theme.brand.wellnessSoft
                      : theme.brand.primarySoft,
                },
              ]}
            >
              <Text
                style={[
                  styles.statusBadgeText,
                  {
                    color:
                      sessionMode === 'online' ? theme.brand.wellness : theme.brand.primary,
                  },
                ]}
              >
                {sessionMode === 'online' ? 'Synced' : 'Local-first'}
              </Text>
            </View>
          </View>

          <TouchableOpacity
            style={[styles.row, styles.rowLast]}
            onPress={handleRetrySync}
            disabled={syncing}
          >
            <View style={styles.rowCopy}>
              <Text style={styles.rowTitle}>
                {syncing ? 'Checking server…' : 'Check server connection'}
              </Text>
              <Text style={styles.rowSub}>
                Works offline by default — syncs if FastAPI backend is running
              </Text>
            </View>
            <Ionicons name="sync-outline" size={20} color={theme.brand.primary} />
          </TouchableOpacity>
        </View>

        <Text style={styles.sectionTitle}>Account</Text>
        <TouchableOpacity style={styles.actionBtn} onPress={handleLogout} activeOpacity={0.85}>
          <Ionicons name="log-out-outline" size={20} color={theme.brand.primary} />
          <View style={styles.rowCopy}>
            <Text style={styles.rowTitle}>Start fresh guest session</Text>
            <Text style={styles.rowSub}>Rotate anonymous ID while keeping local journal & moods</Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionBtn, styles.dangerBtn]}
          onPress={handleDeleteData}
          activeOpacity={0.85}
        >
          <Ionicons name="trash-outline" size={20} color={theme.crisis.text} />
          <View style={styles.rowCopy}>
            <Text style={[styles.rowTitle, { color: theme.crisis.text }]}>Delete all local data</Text>
            <Text style={styles.rowSub}>
              Erase nickname, goals, moods, journal, and restart onboarding
            </Text>
          </View>
        </TouchableOpacity>

        <Text style={styles.footerNote}>ManoSetu v1 · Private · Local-first</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function createStyles(theme) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.background.app },
    topBar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 14,
      paddingVertical: 10,
      borderBottomWidth: 1,
      borderBottomColor: theme.border.subtle,
      backgroundColor: theme.background.surface,
    },
    backBtn: { flexDirection: 'row', alignItems: 'center', width: 76 },
    backText: { fontSize: 16, fontWeight: '600', color: theme.brand.primary },
    topBarTitle: { fontSize: 17, fontWeight: '700', color: theme.text.primary },
    topBarSpacer: { width: 76 },
    content: { padding: 20, paddingBottom: 40 },
    sectionTitle: {
      fontSize: 12,
      fontWeight: '700',
      letterSpacing: 1,
      textTransform: 'uppercase',
      color: theme.text.muted,
      marginBottom: 10,
      marginTop: 4,
    },
    card: {
      backgroundColor: theme.background.surface,
      borderRadius: theme.radius.lg,
      padding: 16,
      borderWidth: 1,
      borderColor: theme.border.subtle,
      marginBottom: 20,
    },
    cardNoPad: {
      backgroundColor: theme.background.surface,
      borderRadius: theme.radius.lg,
      borderWidth: 1,
      borderColor: theme.border.subtle,
      marginBottom: 20,
      overflow: 'hidden',
    },
    fieldLabel: { fontSize: 14, fontWeight: '700', color: theme.text.primary, marginBottom: 8 },
    fieldHint: { fontSize: 12, color: theme.text.muted, marginBottom: 12, lineHeight: 17 },
    nicknameRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    input: {
      flex: 1,
      minWidth: 0,
      backgroundColor: theme.background.app,
      borderWidth: 1.5,
      borderColor: theme.border.subtle,
      borderRadius: theme.radius.md,
      paddingHorizontal: 14,
      paddingVertical: 11,
      fontSize: 15,
      color: theme.text.primary,
    },
    saveSmallBtn: {
      backgroundColor: theme.brand.primary,
      paddingHorizontal: 18,
      paddingVertical: 12,
      borderRadius: theme.radius.md,
    },
    saveSmallBtnMuted: { opacity: 0.4 },
    saveSmallBtnText: { color: theme.text.onPrimary, fontWeight: '700', fontSize: 14 },
    goalWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    goalChip: {
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: theme.radius.full,
      backgroundColor: theme.background.app,
      borderWidth: 1.5,
      borderColor: theme.border.subtle,
    },
    goalChipActive: {
      backgroundColor: theme.brand.wellnessSoft,
      borderColor: theme.brand.wellness,
    },
    goalChipDisabled: { opacity: 0.55 },
    goalChipText: { fontSize: 13, fontWeight: '600', color: theme.text.secondary },
    goalChipTextActive: { color: theme.brand.wellness },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 16,
      paddingVertical: 14,
      borderBottomWidth: 1,
      borderBottomColor: theme.border.subtle,
      gap: 12,
    },
    rowLast: { borderBottomWidth: 0 },
    rowCopy: { flex: 1 },
    rowTitle: { fontSize: 15, fontWeight: '700', color: theme.text.primary },
    rowSub: { fontSize: 13, color: theme.text.muted, marginTop: 2, lineHeight: 18 },
    slotRow: {
      paddingHorizontal: 16,
      paddingBottom: 14,
      paddingTop: 4,
      borderBottomWidth: 1,
      borderBottomColor: theme.border.subtle,
    },
    slotLabel: { fontSize: 12, fontWeight: '600', color: theme.text.muted, marginBottom: 8 },
    slotPills: { flexDirection: 'row', gap: 8 },
    slotPill: {
      flex: 1,
      paddingVertical: 8,
      borderRadius: theme.radius.full,
      backgroundColor: theme.background.app,
      borderWidth: 1,
      borderColor: theme.border.subtle,
      alignItems: 'center',
    },
    slotPillActive: {
      backgroundColor: theme.brand.primary,
      borderColor: theme.brand.primary,
    },
    slotPillText: { fontSize: 13, fontWeight: '600', color: theme.text.secondary },
    slotPillTextActive: { color: theme.text.onPrimary },
    statusBadge: {
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: theme.radius.full,
    },
    statusBadgeText: { fontSize: 12, fontWeight: '700' },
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
    footerNote: {
      textAlign: 'center',
      marginTop: 14,
      fontSize: 12,
      color: theme.text.muted,
    },
  });
}
