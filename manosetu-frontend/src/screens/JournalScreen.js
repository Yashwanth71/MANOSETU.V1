import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  FlatList,
  TouchableOpacity,
  TextInput,
  Modal,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, fontFamily } from '../theme';
import { showAlert } from '../utils/alert';
import {
  MOOD_OPTIONS,
  JOURNAL_PROMPTS,
  JOURNAL_TAGS,
  getMoodMeta,
} from '../data/moodOptions';
import {
  getJournalEntries,
  saveJournalEntry,
  updateJournalEntry,
  deleteJournalEntry,
  getLocalIsoDate,
} from '../storage/secureStore';
import SosButton from '../components/ui/SosButton';

function formatEntryDate(isoString) {
  if (!isoString) return '';
  const d = new Date(isoString);
  return d.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

function formatEntryTime(isoString) {
  if (!isoString) return '';
  const d = new Date(isoString);
  return d.toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export default function JournalScreen({ navigation, route }) {
  const { theme } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const [entries, setEntries] = useState([]);
  const [query, setQuery] = useState('');
  const [moodFilter, setMoodFilter] = useState('all');

  // Composer / editor state
  const [composerOpen, setComposerOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [entryMood, setEntryMood] = useState(null);
  const [activePrompt, setActivePrompt] = useState('');
  const [tags, setTags] = useState([]);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const list = await getJournalEntries();
    setEntries(list);
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const openNewComposer = useCallback(({ prompt = '', presetTitle = '', presetMood = null } = {}) => {
    setEditingId(null);
    setTitle(presetTitle);
    setBody('');
    setEntryMood(presetMood);
    setActivePrompt(prompt);
    setTags([]);
    setComposerOpen(true);
  }, []);

  useEffect(() => {
    if (route?.params?.openComposer) {
      openNewComposer({
        prompt: route?.params?.prompt || '',
        presetMood: route?.params?.initialMood || null,
      });
      navigation.setParams({ openComposer: false, prompt: undefined, initialMood: undefined });
    }
  }, [route?.params, openNewComposer, navigation]);

  const openEditComposer = (entry) => {
    setEditingId(entry.id);
    setTitle(entry.title || '');
    setBody(entry.body || '');
    setEntryMood(entry.mood || null);
    setActivePrompt(entry.prompt || '');
    setTags(entry.tags || []);
    setComposerOpen(true);
  };

  const toggleTag = (tag) => {
    setTags((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]));
  };

  const handleSaveEntry = async () => {
    if (!body.trim() || saving) return;
    setSaving(true);
    try {
      if (editingId) {
        await updateJournalEntry(editingId, {
          title,
          body,
          mood: entryMood,
          prompt: activePrompt,
          tags,
        });
      } else {
        await saveJournalEntry({
          title,
          body,
          mood: entryMood,
          prompt: activePrompt,
          tags,
        });
      }
      setComposerOpen(false);
      await load();
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteEntry = (entry) => {
    showAlert('Delete journal entry', 'Remove this reflection permanently from this device?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        onPress: async () => {
          await deleteJournalEntry(entry.id);
          if (editingId === entry.id) setComposerOpen(false);
          await load();
        },
      },
    ]);
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries.filter((item) => {
      if (moodFilter !== 'all' && item.mood !== moodFilter) return false;
      if (!q) return true;
      const haystack = `${item.title} ${item.body} ${item.prompt} ${(item.tags || []).join(' ')}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [entries, query, moodFilter]);

  const wordCount = useMemo(() => {
    const trimmed = body.trim();
    return trimmed ? trimmed.split(/\s+/).length : 0;
  }, [body]);

  const promptTone = (tone) => {
    if (tone === 'orange') {
      return {
        soft: theme.brand.accentSoft,
        accent: theme.brand.accent,
        accentText: theme.brand.accentText,
        border: theme.isDark ? theme.colors.orange[700] : theme.colors.orange[200],
      };
    }
    if (tone === 'green') {
      return {
        soft: theme.brand.wellnessSoft,
        accent: theme.brand.wellness,
        border: theme.isDark ? theme.colors.green[700] : theme.colors.green[200],
      };
    }
    return {
      soft: theme.brand.primarySoft,
      accent: theme.brand.primary,
      border: theme.isDark ? theme.colors.blue[700] : theme.colors.blue[200],
    };
  };

  const calendarDays = useMemo(() => {
    const days = [];
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const iso = getLocalIsoDate(d);
      const hasEntry = entries.some((e) => {
        if (!e?.createdAt) return false;
        return getLocalIsoDate(new Date(e.createdAt)) === iso;
      });
      days.push({
        iso,
        label: ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'][d.getDay()],
        dayNum: d.getDate(),
        hasEntry,
        isToday: i === 0,
      });
    }
    return days;
  }, [entries]);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={22} color={theme.brand.primary} />
          <Text style={styles.backText}>Back</Text>
        </TouchableOpacity>
        <View style={styles.topBarActions}>
          <SosButton compact />
          <TouchableOpacity
            style={styles.newBtn}
            onPress={() => openNewComposer()}
            activeOpacity={0.85}
          >
            <Ionicons name="add" size={18} color={theme.text.onPrimary} />
            <Text style={styles.newBtnText}>Write</Text>
          </TouchableOpacity>
        </View>
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View>
            <Text style={styles.eyebrow}>Private reflections</Text>
            <Text style={styles.title}>Journal</Text>
            <Text style={styles.subtitle}>
              Mood check-ins and Manas stubs land here. Stored on-device — write freely.
            </Text>

            <View style={styles.calendarStrip}>
              {calendarDays.map((day) => (
                <View
                  key={day.iso}
                  style={[
                    styles.calendarDay,
                    day.isToday && styles.calendarDayToday,
                    day.hasEntry && styles.calendarDayFilled,
                  ]}
                >
                  <Text style={[styles.calendarLabel, day.isToday && styles.calendarLabelToday]}>
                    {day.label}
                  </Text>
                  <Text style={[styles.calendarNum, day.isToday && styles.calendarLabelToday]}>
                    {day.dayNum}
                  </Text>
                  {day.hasEntry ? <View style={styles.calendarDot} /> : <View style={styles.calendarDotSpacer} />}
                </View>
              ))}
            </View>

            <Text style={styles.sectionLabel}>Start from a prompt</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.horizontalScroll}
              contentContainerStyle={styles.promptsRow}
            >
              {JOURNAL_PROMPTS.map((p) => {
                const tone = promptTone(p.tone);
                return (
                  <TouchableOpacity
                    key={p.id}
                    style={[
                      styles.promptCard,
                      { backgroundColor: tone.soft, borderColor: tone.border },
                    ]}
                    onPress={() =>
                      openNewComposer({ prompt: p.prompt, presetTitle: p.title })
                    }
                    activeOpacity={0.88}
                  >
                    <Text style={[styles.promptTitle, { color: tone.accentText || tone.accent }]}>{p.title}</Text>
                    <Text style={styles.promptBody} numberOfLines={3}>
                      {p.prompt}
                    </Text>
                    <Text style={[styles.promptCta, { color: tone.accentText || tone.accent }]}>Write →</Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <TextInput
              style={styles.searchInput}
              placeholder="Search entries, tags, or prompts…"
              placeholderTextColor={theme.text.muted}
              value={query}
              onChangeText={setQuery}
            />

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.horizontalScroll}
              contentContainerStyle={styles.filterRow}
            >
              <TouchableOpacity
                style={[styles.filterChip, moodFilter === 'all' && styles.filterChipActive]}
                onPress={() => setMoodFilter('all')}
              >
                <Text
                  style={[styles.filterText, moodFilter === 'all' && styles.filterTextActive]}
                >
                  All ({entries.length})
                </Text>
              </TouchableOpacity>
              {MOOD_OPTIONS.map((m) => {
                const active = moodFilter === m.id;
                return (
                  <TouchableOpacity
                    key={m.id}
                    style={[styles.filterChip, active && styles.filterChipActive]}
                    onPress={() => setMoodFilter(active ? 'all' : m.id)}
                  >
                    <Text style={[styles.filterText, active && styles.filterTextActive]}>
                      {m.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <Text style={styles.sectionLabel}>
              {filtered.length ? `Entries (${filtered.length})` : 'Your timeline'}
            </Text>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.emptyCard}>
            <View style={styles.emptyIcon}>
              <Ionicons name="book-outline" size={28} color={theme.brand.primary} />
            </View>
            <Text style={styles.emptyTitle}>
              {entries.length ? 'No matching entries' : 'Your journal is ready'}
            </Text>
            <Text style={styles.emptyBody}>
              {entries.length
                ? 'Try clearing your search or switching the mood filter.'
                : 'Even two honest sentences can quiet a crowded mind. Start with a blank page or a prompt above.'}
            </Text>
            {!entries.length ? (
              <TouchableOpacity
                style={styles.emptyBtn}
                onPress={() => openNewComposer()}
              >
                <Text style={styles.emptyBtnText}>Write first entry</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        }
        renderItem={({ item }) => {
          const moodMeta = getMoodMeta(item.mood);
          const moodColor = item.mood ? theme.chart[item.mood] || theme.brand.primary : null;
          return (
            <TouchableOpacity
              style={styles.entryCard}
              onPress={() => openEditComposer(item)}
              activeOpacity={0.88}
            >
              <View style={styles.entryHeader}>
                <Text style={styles.entryDate}>
                  {formatEntryDate(item.createdAt)} · {formatEntryTime(item.createdAt)}
                </Text>
                {moodMeta ? (
                  <View style={[styles.moodPill, { backgroundColor: `${moodColor}1F` }]}>
                    <Ionicons name={moodMeta.activeIcon} size={13} color={moodColor} />
                    <Text style={[styles.moodPillText, { color: moodColor }]}>
                      {moodMeta.label}
                    </Text>
                  </View>
                ) : null}
              </View>
              {item.title ? <Text style={styles.entryTitle}>{item.title}</Text> : null}
              <Text style={styles.entryBody} numberOfLines={4}>
                {item.body}
              </Text>
              <View style={styles.entryFooter}>
                <View style={styles.entryTags}>
                  {(item.tags || []).slice(0, 3).map((tag) => (
                    <View key={tag} style={styles.entryTag}>
                      <Text style={styles.entryTagText}>{tag}</Text>
                    </View>
                  ))}
                </View>
                <TouchableOpacity
                  onPress={() => handleDeleteEntry(item)}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  accessibilityLabel="Delete entry"
                >
                  <Ionicons name="trash-outline" size={17} color={theme.text.muted} />
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          );
        }}
      />

      <Modal
        visible={composerOpen}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setComposerOpen(false)}
      >
        <SafeAreaView style={styles.modalContainer} edges={['top', 'bottom']}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setComposerOpen(false)}>
              <Text style={styles.modalCancel}>Cancel</Text>
            </TouchableOpacity>
            <Text style={styles.modalHeading}>
              {editingId ? 'Edit reflection' : 'New reflection'}
            </Text>
            <TouchableOpacity
              onPress={handleSaveEntry}
              disabled={!body.trim() || saving}
            >
              <Text
                style={[
                  styles.modalSave,
                  (!body.trim() || saving) && styles.modalSaveDisabled,
                ]}
              >
                {saving ? 'Saving…' : 'Save'}
              </Text>
            </TouchableOpacity>
          </View>

          <KeyboardAvoidingView
            style={styles.flex}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          >
            <ScrollView contentContainerStyle={styles.modalBody} showsVerticalScrollIndicator={false}>
              {activePrompt ? (
                <View style={styles.promptBanner}>
                  <Ionicons name="sparkles-outline" size={16} color={theme.brand.accentText} />
                  <Text style={styles.promptBannerText}>{activePrompt}</Text>
                </View>
              ) : null}

              <Text style={styles.fieldLabel}>Linked mood (optional)</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.horizontalScroll}
                contentContainerStyle={styles.moodPickerRow}
              >
                {MOOD_OPTIONS.map((m) => {
                  const active = entryMood === m.id;
                  const c = theme.chart[m.id] || theme.brand.primary;
                  return (
                    <TouchableOpacity
                      key={m.id}
                      style={[
                        styles.moodPickerChip,
                        active && { backgroundColor: c, borderColor: c },
                      ]}
                      onPress={() => setEntryMood(active ? null : m.id)}
                    >
                      <Ionicons
                        name={active ? m.activeIcon : m.icon}
                        size={15}
                        color={active ? theme.text.onPrimary : c}
                      />
                      <Text
                        style={[
                          styles.moodPickerText,
                          active && { color: theme.text.onPrimary },
                        ]}
                      >
                        {m.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              <TextInput
                style={styles.titleInput}
                placeholder="Title (optional)"
                placeholderTextColor={theme.text.muted}
                value={title}
                onChangeText={setTitle}
                maxLength={80}
              />

              <TextInput
                style={styles.bodyInput}
                multiline
                textAlignVertical="top"
                placeholder="Write what is on your mind…"
                placeholderTextColor={theme.text.muted}
                value={body}
                onChangeText={setBody}
                autoFocus={!editingId}
              />
              <Text style={styles.wordCount}>{wordCount} {wordCount === 1 ? 'word' : 'words'}</Text>

              <Text style={styles.fieldLabel}>Tags</Text>
              <View style={styles.tagWrap}>
                {JOURNAL_TAGS.map((tag) => {
                  const active = tags.includes(tag);
                  return (
                    <TouchableOpacity
                      key={tag}
                      style={[styles.tagChip, active && styles.tagChipActive]}
                      onPress={() => toggleTag(tag)}
                    >
                      <Text style={[styles.tagChipText, active && styles.tagChipTextActive]}>
                        {tag}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

function createStyles(theme) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.background.app },
    flex: { flex: 1 },
    topBar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 20,
      paddingVertical: 10,
    },
    topBarActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    backBtn: { flexDirection: 'row', alignItems: 'center', paddingVertical: 4, paddingRight: 8 },
    backText: {
      fontFamily: fontFamily.bold,
      fontSize: 16,
      color: theme.brand.primary,
    },
    newBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      backgroundColor: theme.brand.primary,
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: theme.radius.xl,
    },
    newBtnText: {
      fontFamily: fontFamily.bold,
      color: theme.text.onPrimary,
      fontSize: 14,
    },
    listContent: { paddingHorizontal: 20, paddingBottom: 36 },
    eyebrow: {
      fontFamily: fontFamily.bold,
      fontSize: 12,
      letterSpacing: 1.1,
      textTransform: 'uppercase',
      color: theme.brand.accentText,
      marginBottom: 6,
    },
    title: {
      fontFamily: fontFamily.bold,
      fontSize: 30,
      letterSpacing: -0.5,
      color: theme.text.primary,
      marginBottom: 6,
    },
    subtitle: {
      fontFamily: fontFamily.regular,
      fontSize: 14,
      color: theme.text.secondary,
      lineHeight: 21,
      marginBottom: 16,
    },
    calendarStrip: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: 20,
      gap: 4,
    },
    calendarDay: {
      flex: 1,
      alignItems: 'center',
      paddingVertical: 10,
      borderRadius: theme.radius.md,
      backgroundColor: theme.background.surface,
      borderWidth: 1,
      borderColor: theme.border.subtle,
    },
    calendarDayToday: {
      borderColor: theme.brand.primary,
      backgroundColor: theme.brand.primarySoft,
    },
    calendarDayFilled: {},
    calendarLabel: {
      fontFamily: fontFamily.medium,
      fontSize: 10,
      color: theme.text.muted,
      marginBottom: 4,
    },
    calendarNum: {
      fontFamily: fontFamily.bold,
      fontSize: 14,
      color: theme.text.primary,
    },
    calendarLabelToday: { color: theme.brand.primary },
    calendarDot: {
      width: 5,
      height: 5,
      borderRadius: 2.5,
      backgroundColor: theme.brand.accent,
      marginTop: 6,
    },
    calendarDotSpacer: { height: 5, marginTop: 6 },
    sectionLabel: {
      fontSize: 12,
      fontWeight: '700',
      letterSpacing: 0.9,
      textTransform: 'uppercase',
      color: theme.text.muted,
      marginBottom: 10,
    },
    horizontalScroll: { flexGrow: 0, flexShrink: 0 },
    promptsRow: { gap: 10, paddingBottom: 16 },
    promptCard: {
      width: 210,
      padding: 15,
      borderRadius: theme.radius.lg,
      borderWidth: 1.5,
      marginRight: 4,
    },
    promptTitle: { fontSize: 15, fontWeight: '700', marginBottom: 6 },
    promptBody: { fontSize: 13, color: theme.text.secondary, lineHeight: 18, minHeight: 54 },
    promptCta: { fontSize: 13, fontWeight: '700', marginTop: 8 },
    searchInput: {
      backgroundColor: theme.background.surface,
      borderWidth: 1.5,
      borderColor: theme.border.subtle,
      borderRadius: theme.radius.lg,
      paddingHorizontal: 14,
      paddingVertical: 11,
      fontSize: 14,
      color: theme.text.primary,
      marginBottom: 12,
    },
    filterRow: { gap: 8, paddingVertical: 4, marginBottom: 18, alignItems: 'center' },
    filterChip: {
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: theme.radius.full,
      backgroundColor: theme.background.surface,
      borderWidth: 1,
      borderColor: theme.border.subtle,
    },
    filterChipActive: {
      backgroundColor: theme.brand.primary,
      borderColor: theme.brand.primary,
    },
    filterText: { fontSize: 13, fontWeight: '600', color: theme.text.secondary },
    filterTextActive: { color: theme.text.onPrimary },
    emptyCard: {
      backgroundColor: theme.background.surface,
      borderRadius: theme.radius.xl,
      padding: 24,
      borderWidth: 1,
      borderColor: theme.border.subtle,
      alignItems: 'center',
      marginTop: 4,
    },
    emptyIcon: {
      width: 56,
      height: 56,
      borderRadius: 28,
      backgroundColor: theme.brand.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 14,
    },
    emptyTitle: { fontSize: 18, fontWeight: '700', color: theme.text.primary, marginBottom: 8 },
    emptyBody: {
      fontSize: 14,
      color: theme.text.secondary,
      textAlign: 'center',
      lineHeight: 20,
      marginBottom: 16,
    },
    emptyBtn: {
      backgroundColor: theme.brand.primary,
      paddingHorizontal: 20,
      paddingVertical: 12,
      borderRadius: theme.radius.md,
    },
    emptyBtnText: { color: theme.text.onPrimary, fontWeight: '700', fontSize: 14 },
    entryCard: {
      backgroundColor: theme.background.surface,
      borderRadius: theme.radius.lg,
      padding: 16,
      borderWidth: 1,
      borderColor: theme.border.subtle,
      marginBottom: 12,
    },
    entryHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 8,
      gap: 8,
    },
    entryDate: { fontSize: 12, fontWeight: '600', color: theme.text.muted },
    moodPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: 9,
      paddingVertical: 4,
      borderRadius: theme.radius.full,
    },
    moodPillText: { fontSize: 12, fontWeight: '700' },
    entryTitle: { fontSize: 16, fontWeight: '700', color: theme.text.primary, marginBottom: 6 },
    entryBody: { fontSize: 14, color: theme.text.secondary, lineHeight: 21, marginBottom: 12 },
    entryFooter: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    entryTags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, flex: 1 },
    entryTag: {
      backgroundColor: theme.brand.primarySoft,
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: theme.radius.full,
    },
    entryTagText: { fontSize: 11, fontWeight: '600', color: theme.brand.primary },
    modalContainer: { flex: 1, backgroundColor: theme.background.app },
    modalHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 18,
      paddingVertical: 14,
      borderBottomWidth: 1,
      borderBottomColor: theme.border.subtle,
      backgroundColor: theme.background.surface,
    },
    modalCancel: { fontSize: 16, color: theme.text.secondary, fontWeight: '600' },
    modalHeading: { fontSize: 16, fontWeight: '700', color: theme.text.primary },
    modalSave: { fontSize: 16, fontWeight: '700', color: theme.brand.primary },
    modalSaveDisabled: { opacity: 0.4 },
    modalBody: { padding: 20, paddingBottom: 40 },
    promptBanner: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 8,
      backgroundColor: theme.brand.accentSoft,
      borderRadius: theme.radius.md,
      padding: 12,
      marginBottom: 16,
      borderWidth: 1,
      borderColor: theme.isDark ? theme.colors.orange[800] : theme.colors.orange[200],
    },
    promptBannerText: {
      flex: 1,
      fontSize: 13,
      color: theme.text.primary,
      lineHeight: 19,
      fontWeight: '500',
    },
    fieldLabel: {
      fontSize: 12,
      fontWeight: '700',
      letterSpacing: 0.8,
      textTransform: 'uppercase',
      color: theme.text.muted,
      marginBottom: 10,
    },
    moodPickerRow: { gap: 8, paddingBottom: 16, alignItems: 'center' },
    moodPickerChip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: theme.radius.full,
      backgroundColor: theme.background.surface,
      borderWidth: 1.5,
      borderColor: theme.border.subtle,
    },
    moodPickerText: { fontSize: 13, fontWeight: '600', color: theme.text.primary },
    titleInput: {
      backgroundColor: theme.background.surface,
      borderRadius: theme.radius.md,
      borderWidth: 1.5,
      borderColor: theme.border.subtle,
      paddingHorizontal: 14,
      paddingVertical: 12,
      fontSize: 16,
      fontWeight: '600',
      color: theme.text.primary,
      marginBottom: 12,
    },
    bodyInput: {
      minHeight: 190,
      backgroundColor: theme.background.surface,
      borderRadius: theme.radius.lg,
      borderWidth: 1.5,
      borderColor: theme.border.subtle,
      padding: 16,
      fontSize: 15,
      lineHeight: 23,
      color: theme.text.primary,
      ...(Platform.OS === 'web' ? { outlineStyle: 'none' } : {}),
    },
    wordCount: {
      fontSize: 12,
      color: theme.text.muted,
      textAlign: 'right',
      marginTop: 6,
      marginBottom: 18,
    },
    tagWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    tagChip: {
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: theme.radius.full,
      backgroundColor: theme.background.surface,
      borderWidth: 1,
      borderColor: theme.border.subtle,
    },
    tagChipActive: {
      backgroundColor: theme.brand.primarySoft,
      borderColor: theme.brand.primary,
    },
    tagChipText: { fontSize: 13, fontWeight: '600', color: theme.text.secondary },
    tagChipTextActive: { color: theme.brand.primary },
  });
}
