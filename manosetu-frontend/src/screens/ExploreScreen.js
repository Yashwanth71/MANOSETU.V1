import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Modal,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme';
import {
  EXPLORE_NEEDS,
  BREATHING_TECHNIQUES,
  GROUNDING_PRACTICES,
  SLEEP_WINDDOWNS,
  SHORT_READS,
} from '../data/exploreCatalog';

/**
 * Detailed Explore destination — calming techniques + related sections.
 * Nested under Home (Community remains the peer primary tab).
 */
export default function ExploreScreen({ navigation }) {
  const { theme } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const [need, setNeed] = useState(null);
  const [query, setQuery] = useState('');
  const [detail, setDetail] = useState(null);

  const toneFor = (tone) => {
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

  const needColor = (colorKey) => {
    if (colorKey === 'orange') return theme.brand.accent;
    if (colorKey === 'green') return theme.brand.wellness;
    return theme.brand.primary;
  };

  const matchesNeed = (item) => !need || (item.need || []).includes(need);
  const matchesQuery = (text) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return String(text || '').toLowerCase().includes(q);
  };

  const breathing = BREATHING_TECHNIQUES.filter(
    (t) => t.available && matchesNeed(t) && matchesQuery(`${t.name} ${t.description} ${t.category}`)
  );
  const grounding = GROUNDING_PRACTICES.filter(
    (t) => matchesNeed(t) && matchesQuery(`${t.title} ${t.body} ${t.category}`)
  );
  const sleep = SLEEP_WINDDOWNS.filter(
    (t) => matchesNeed(t) && matchesQuery(`${t.title} ${t.body} ${t.category}`)
  );
  const reads = SHORT_READS.filter(
    (t) => matchesNeed(t) && matchesQuery(`${t.title} ${t.body} ${t.category}`)
  );

  const featured = breathing[0] || BREATHING_TECHNIQUES[0];

  const openBreathing = (technique) => {
    navigation.navigate('BreathingPractice', {
      techniqueId: technique.id,
      minutes: technique.minutes || 3,
    });
  };

  const SectionHeader = ({ title, subtitle }) => (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {subtitle ? <Text style={styles.sectionSubtitle}>{subtitle}</Text> : null}
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()} accessibilityLabel="Back">
          <Ionicons name="chevron-back" size={22} color={theme.brand.primary} />
          <Text style={styles.backText}>Home</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.eyebrow}>Self-care library</Text>
        <Text style={styles.title}>Explore</Text>
        <Text style={styles.subtitle}>
          Calming techniques, grounding, sleep wind-downs, and short reads — at your pace.
        </Text>

        <TextInput
          style={styles.search}
          value={query}
          onChangeText={setQuery}
          placeholder="Search breathing, sleep, exams…"
          placeholderTextColor={theme.text.muted}
          accessibilityLabel="Search Explore"
        />

        <Text style={styles.needLabel}>How do you want to feel?</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.horizontalScroll}
          contentContainerStyle={styles.needRow}
        >
          <TouchableOpacity
            style={[styles.needChip, !need && styles.needChipActive]}
            onPress={() => setNeed(null)}
          >
            <Text style={[styles.needText, !need && styles.needTextActive]}>All</Text>
          </TouchableOpacity>
          {EXPLORE_NEEDS.map((n) => {
            const active = need === n.id;
            const color = needColor(n.colorKey);
            return (
              <TouchableOpacity
                key={n.id}
                style={[
                  styles.needChip,
                  active && { backgroundColor: color, borderColor: color },
                ]}
                onPress={() => setNeed(active ? null : n.id)}
              >
                <Text style={[styles.needText, active && styles.needTextActive]}>{n.label}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Featured quick start */}
        <View style={[styles.featured, { borderColor: theme.colors.blue[theme.isDark ? 700 : 200] }]}>
          <Text style={styles.featuredEyebrow}>Start here</Text>
          <Text style={styles.featuredTitle}>{featured.name}</Text>
          <Text style={styles.featuredBody}>{featured.description}</Text>
          <View style={styles.featuredMeta}>
            <Text style={styles.featuredMetaText}>{featured.tag}</Text>
            <Text style={styles.featuredMetaDot}>·</Text>
            <Text style={styles.featuredMetaText}>{featured.minutes || 3} min</Text>
          </View>
          <TouchableOpacity style={styles.featuredBtn} onPress={() => openBreathing(featured)}>
            <Text style={styles.featuredBtnText}>Begin calming breath</Text>
          </TouchableOpacity>
        </View>

        <SectionHeader
          title="Calming techniques"
          subtitle="Guided breath rhythms — expand, hold softly, release"
        />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hList}>
          {breathing.map((t) => {
            const tone = toneFor(t.tone);
            return (
              <TouchableOpacity
                key={t.id}
                style={[styles.hCard, { backgroundColor: tone.soft, borderColor: tone.border }]}
                onPress={() => openBreathing(t)}
                activeOpacity={0.88}
              >
                <View style={[styles.hBadge, { backgroundColor: tone.accent }]}>
                  <Text style={[styles.hBadgeText, tone.accentText ? { color: theme.text.primary } : null]}>
                    {t.category}
                  </Text>
                </View>
                <Text style={[styles.hTitle, { color: tone.accentText || tone.accent }]}>{t.name}</Text>
                <Text style={styles.hBody} numberOfLines={3}>
                  {t.description}
                </Text>
                <Text style={styles.hMeta}>
                  {t.tag} · {t.minutes} min
                </Text>
                <Text style={[styles.hCta, { color: tone.accentText || tone.accent }]}>Practice →</Text>
              </TouchableOpacity>
            );
          })}
          {!breathing.length ? <Text style={styles.empty}>No techniques match this filter.</Text> : null}
        </ScrollView>

        <SectionHeader title="Grounding & body" subtitle="Come back to the senses when thoughts race" />
        {grounding.map((item) => {
          const tone = toneFor(item.tone);
          return (
            <TouchableOpacity
              key={item.id}
              style={[styles.listCard, { borderColor: tone.border, backgroundColor: theme.background.surface }]}
              onPress={() => setDetail(item)}
            >
              <View style={[styles.listAccent, { backgroundColor: tone.accent }]} />
              <View style={styles.listCopy}>
                <Text style={styles.listMeta}>
                  {item.category.toUpperCase()} · {item.minutes} MIN · {item.kind.toUpperCase()}
                </Text>
                <Text style={styles.listTitle}>{item.title}</Text>
                <Text style={styles.listHint} numberOfLines={2}>
                  {item.body}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={tone.accentText || tone.accent} />
            </TouchableOpacity>
          );
        })}

        <SectionHeader title="Sleep & unwind" subtitle="Soft evening rituals — not medical advice" />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hList}>
          {sleep.map((item) => {
            const tone = toneFor(item.tone);
            return (
              <TouchableOpacity
                key={item.id}
                style={[styles.hCard, { backgroundColor: tone.soft, borderColor: tone.border }]}
                onPress={() => setDetail(item)}
              >
                <Text style={styles.hMeta}>
                  {item.kind.toUpperCase()} · {item.minutes} MIN
                </Text>
                <Text style={[styles.hTitle, { color: tone.accentText || tone.accent }]}>{item.title}</Text>
                <Text style={styles.hBody} numberOfLines={3}>
                  {item.body}
                </Text>
                <Text style={[styles.hCta, { color: tone.accentText || tone.accent }]}>Open →</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <SectionHeader
          title="Short reads & reflections"
          subtitle="Student life, connection, and quiet focus"
        />
        {reads.map((item) => {
          const tone = toneFor(item.tone);
          return (
            <TouchableOpacity
              key={item.id}
              style={[styles.listCard, { borderColor: tone.border, backgroundColor: theme.background.surface }]}
              onPress={() => setDetail(item)}
            >
              <View style={[styles.listAccent, { backgroundColor: tone.accent }]} />
              <View style={styles.listCopy}>
                <Text style={styles.listMeta}>
                  {item.category.toUpperCase()} · {item.minutes} MIN · {item.kind.toUpperCase()}
                </Text>
                <Text style={styles.listTitle}>{item.title}</Text>
                <Text style={styles.listHint} numberOfLines={2}>
                  {item.body}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={tone.accentText || tone.accent} />
            </TouchableOpacity>
          );
        })}

        <View style={styles.bridgeCard}>
          <Text style={styles.bridgeTitle}>Want people, not practices?</Text>
          <Text style={styles.bridgeBody}>
            Community rooms are moderated peer spaces — separate from this Explore library.
          </Text>
          <TouchableOpacity
            style={styles.bridgeBtn}
            onPress={() => navigation.getParent()?.navigate('Community')}
          >
            <Text style={styles.bridgeBtnText}>Open Community</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      <Modal
        visible={!!detail}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setDetail(null)}
      >
        <SafeAreaView style={styles.modal} edges={['top', 'bottom']}>
          {detail ? (
            <ScrollView contentContainerStyle={styles.modalContent} showsVerticalScrollIndicator={false}>
              <Text style={styles.modalMeta}>
                {detail.category} · {detail.minutes} min · {detail.kind}
              </Text>
              <Text style={styles.modalTitle}>{detail.title || detail.name}</Text>
              <Text style={styles.modalBody}>{detail.body || detail.description}</Text>
              {detail.steps?.length ? (
                <View style={styles.steps}>
                  <Text style={styles.stepsTitle}>Try it</Text>
                  {detail.steps.map((step, i) => (
                    <View key={step} style={styles.stepRow}>
                      <View style={styles.stepNum}>
                        <Text style={styles.stepNumText}>{i + 1}</Text>
                      </View>
                      <Text style={styles.stepText}>{step}</Text>
                    </View>
                  ))}
                </View>
              ) : null}
              {detail.kind === 'Write' ? (
                <TouchableOpacity
                  style={[styles.modalBtn, { backgroundColor: theme.brand.accent, marginBottom: 10 }]}
                  onPress={() => {
                    const promptText = detail.body || detail.title;
                    setDetail(null);
                    navigation.navigate('Journal', { openComposer: true, prompt: promptText });
                  }}
                >
                  <Text style={[styles.modalBtnText, { color: theme.text.primary }]}>Write in Journal</Text>
                </TouchableOpacity>
              ) : null}
              <TouchableOpacity style={styles.modalBtn} onPress={() => setDetail(null)}>
                <Text style={styles.modalBtnText}>Back to Explore</Text>
              </TouchableOpacity>
            </ScrollView>
          ) : null}
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

function createStyles(theme) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.background.app },
    topBar: { paddingHorizontal: 12, paddingTop: 8 },
    backBtn: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, paddingHorizontal: 4 },
    backText: { fontSize: 16, fontWeight: '600', color: theme.brand.primary },
    content: { paddingHorizontal: 20, paddingBottom: 48 },
    eyebrow: {
      fontSize: 12,
      fontWeight: '700',
      letterSpacing: 1.1,
      textTransform: 'uppercase',
      color: theme.brand.accentText,
      marginBottom: 8,
    },
    title: { fontSize: 32, fontWeight: '700', color: theme.text.primary, marginBottom: 8 },
    subtitle: { fontSize: 15, color: theme.text.secondary, lineHeight: 22, marginBottom: 16 },
    search: {
      backgroundColor: theme.background.surface,
      borderWidth: 1.5,
      borderColor: theme.border.subtle,
      borderRadius: theme.radius.lg,
      paddingHorizontal: 16,
      paddingVertical: 12,
      fontSize: 15,
      color: theme.text.primary,
      marginBottom: 18,
    },
    needLabel: {
      fontSize: 12,
      fontWeight: '700',
      letterSpacing: 0.8,
      textTransform: 'uppercase',
      color: theme.text.muted,
      marginBottom: 10,
    },
    horizontalScroll: { flexGrow: 0, flexShrink: 0 },
    needRow: { gap: 8, paddingBottom: 8, marginBottom: 18, alignItems: 'center' },
    needChip: {
      paddingHorizontal: 14,
      paddingVertical: 10,
      borderRadius: theme.radius.full,
      backgroundColor: theme.background.surface,
      borderWidth: 1.5,
      borderColor: theme.border.subtle,
      marginRight: 4,
    },
    needChipActive: {
      backgroundColor: theme.brand.primary,
      borderColor: theme.brand.primary,
    },
    needText: { fontSize: 13, fontWeight: '600', color: theme.text.secondary },
    needTextActive: { color: theme.text.onPrimary },
    featured: {
      backgroundColor: theme.brand.primarySoft,
      borderRadius: theme.radius.xl,
      borderWidth: 1.5,
      padding: 18,
      marginBottom: 28,
    },
    featuredEyebrow: {
      fontSize: 11,
      fontWeight: '800',
      letterSpacing: 1,
      color: theme.brand.accentText,
      textTransform: 'uppercase',
      marginBottom: 8,
    },
    featuredTitle: { fontSize: 22, fontWeight: '700', color: theme.brand.primary, marginBottom: 8 },
    featuredBody: { fontSize: 14, color: theme.text.secondary, lineHeight: 21, marginBottom: 12 },
    featuredMeta: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
    featuredMetaText: { fontSize: 12, fontWeight: '600', color: theme.text.muted },
    featuredMetaDot: { marginHorizontal: 6, color: theme.text.muted },
    featuredBtn: {
      backgroundColor: theme.brand.primary,
      paddingVertical: 14,
      borderRadius: theme.radius.md,
      alignItems: 'center',
    },
    featuredBtnText: { color: theme.text.onPrimary, fontWeight: '700', fontSize: 15 },
    sectionHeader: { marginBottom: 12, marginTop: 4 },
    sectionTitle: { fontSize: 20, fontWeight: '700', color: theme.text.primary, marginBottom: 4 },
    sectionSubtitle: { fontSize: 13, color: theme.text.muted, lineHeight: 18 },
    hList: { gap: 12, paddingBottom: 8, marginBottom: 24 },
    hCard: {
      width: 220,
      padding: 16,
      borderRadius: theme.radius.lg,
      borderWidth: 1.5,
      marginRight: 4,
    },
    hBadge: {
      alignSelf: 'flex-start',
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: theme.radius.full,
      marginBottom: 10,
    },
    hBadgeText: { fontSize: 10, fontWeight: '800', color: theme.text.onPrimary, letterSpacing: 0.4 },
    hTitle: { fontSize: 16, fontWeight: '700', marginBottom: 8 },
    hBody: { fontSize: 13, color: theme.text.secondary, lineHeight: 19, marginBottom: 10, minHeight: 57 },
    hMeta: { fontSize: 11, fontWeight: '600', color: theme.text.muted, marginBottom: 8 },
    hCta: { fontSize: 14, fontWeight: '700' },
    listCard: {
      flexDirection: 'row',
      alignItems: 'center',
      borderRadius: theme.radius.lg,
      borderWidth: 1.5,
      paddingVertical: 14,
      paddingHorizontal: 12,
      marginBottom: 10,
      gap: 10,
    },
    listAccent: { width: 4, height: 44, borderRadius: 2 },
    listCopy: { flex: 1 },
    listMeta: {
      fontSize: 10,
      fontWeight: '700',
      letterSpacing: 0.5,
      color: theme.text.muted,
      marginBottom: 4,
    },
    listTitle: { fontSize: 15, fontWeight: '700', color: theme.text.primary, marginBottom: 4 },
    listHint: { fontSize: 13, color: theme.text.secondary, lineHeight: 18 },
    empty: { color: theme.text.muted, paddingVertical: 12 },
    bridgeCard: {
      marginTop: 16,
      padding: 18,
      borderRadius: theme.radius.lg,
      backgroundColor: theme.brand.wellnessSoft,
      borderWidth: 1,
      borderColor: theme.isDark ? theme.colors.green[700] : theme.colors.green[200],
    },
    bridgeTitle: { fontSize: 16, fontWeight: '700', color: theme.brand.wellness, marginBottom: 6 },
    bridgeBody: { fontSize: 13, color: theme.text.secondary, lineHeight: 19, marginBottom: 14 },
    bridgeBtn: {
      alignSelf: 'flex-start',
      backgroundColor: theme.brand.wellness,
      paddingHorizontal: 16,
      paddingVertical: 10,
      borderRadius: theme.radius.md,
    },
    bridgeBtnText: { color: theme.text.onPrimary, fontWeight: '700' },
    modal: { flex: 1, backgroundColor: theme.background.app },
    modalContent: { paddingHorizontal: 24, paddingTop: 28, paddingBottom: 40 },
    modalMeta: {
      fontSize: 12,
      fontWeight: '700',
      color: theme.brand.accentText,
      textTransform: 'uppercase',
      letterSpacing: 0.8,
      marginBottom: 10,
    },
    modalTitle: { fontSize: 26, fontWeight: '700', color: theme.text.primary, marginBottom: 16 },
    modalBody: { fontSize: 16, lineHeight: 26, color: theme.text.secondary, marginBottom: 20 },
    steps: { marginBottom: 24 },
    stepsTitle: {
      fontSize: 13,
      fontWeight: '700',
      letterSpacing: 0.8,
      textTransform: 'uppercase',
      color: theme.text.muted,
      marginBottom: 12,
    },
    stepRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, marginBottom: 12 },
    stepNum: {
      width: 28,
      height: 28,
      borderRadius: 14,
      backgroundColor: theme.brand.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    stepNumText: { fontWeight: '800', color: theme.brand.primary, fontSize: 13 },
    stepText: { flex: 1, fontSize: 15, lineHeight: 22, color: theme.text.primary, paddingTop: 3 },
    modalBtn: {
      backgroundColor: theme.brand.primary,
      paddingVertical: 14,
      borderRadius: theme.radius.md,
      alignItems: 'center',
    },
    modalBtnText: { color: theme.text.onPrimary, fontWeight: '700', fontSize: 16 },
  });
}
