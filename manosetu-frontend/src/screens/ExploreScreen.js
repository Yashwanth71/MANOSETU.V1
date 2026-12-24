import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Modal,
  TextInput,
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, fontFamily } from '../theme';
import {
  BREATHING_TECHNIQUES,
  GROUNDING_PRACTICES,
  SLEEP_WINDDOWNS,
  SHORT_READS,
} from '../data/exploreCatalog';
import {
  EXPLORE_CATEGORIES,
  categoryOrbColor,
  categoryOrbSoft,
} from '../data/exploreCategories';
import PrimaryButton from '../components/ui/PrimaryButton';
import SurfaceCard from '../components/ui/SurfaceCard';
import ScreenFade from '../components/ui/ScreenFade';
import { MOTION, USE_NATIVE_DRIVER, useReducedMotion } from '../utils/motion';

/**
 * Explore / Toolkit — chunked 2×2 categories (Wellbeing, Academic, Sleep, Focus),
 * one featured practice, then soft lists. Prefer focus over paradox-of-choice grids.
 */
export default function ExploreScreen({ navigation, route }) {
  const { theme } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const initialCategory = route?.params?.category || null;
  const [category, setCategory] = useState(initialCategory);
  const [query, setQuery] = useState('');
  const [detail, setDetail] = useState(null);
  const reduced = useReducedMotion();
  const backdropOpacity = useRef(new Animated.Value(0)).current;
  const sheetY = useRef(new Animated.Value(28)).current;
  const closing = useRef(false);

  const hideSheet = () => {
    backdropOpacity.setValue(0);
    sheetY.setValue(28);
  };

  const openDetail = (item) => {
    closing.current = false;
    // Park the sheet before the modal paints, including after a close that
    // skipped the exit animation.
    if (!reduced) hideSheet();
    setDetail(item);
  };

  const closeDetail = () => {
    if (!detail || closing.current) return;
    if (reduced) {
      hideSheet();
      setDetail(null);
      return;
    }
    closing.current = true;
    Animated.parallel([
      Animated.timing(backdropOpacity, {
        toValue: 0,
        duration: MOTION.exit,
        easing: MOTION.easeOut,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.timing(sheetY, {
        toValue: 28,
        duration: MOTION.exit,
        easing: MOTION.easeOut,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    ]).start(({ finished }) => {
      if (finished) {
        hideSheet();
        setDetail(null);
      }
      closing.current = false;
    });
  };

  useLayoutEffect(() => {
    if (!detail) return undefined;
    if (reduced) {
      backdropOpacity.setValue(1);
      sheetY.setValue(0);
      return undefined;
    }
    hideSheet();
    const anim = Animated.parallel([
      Animated.timing(backdropOpacity, {
        toValue: 1,
        duration: MOTION.enter,
        easing: MOTION.easeOut,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.timing(sheetY, {
        toValue: 0,
        duration: MOTION.sheet,
        easing: MOTION.easeOut,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    ]);
    anim.start();
    return () => anim.stop();
  }, [detail, reduced, backdropOpacity, sheetY]);

  const activeCat = EXPLORE_CATEGORIES.find((c) => c.id === category) || null;
  const needSet = activeCat ? new Set(activeCat.needIds) : null;

  const matchesNeed = (item) => {
    if (!needSet) return true;
    return (item.need || []).some((n) => needSet.has(n));
  };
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

  const featured = breathing[0] || null;

  const openBreathing = (technique) => {
    navigation.navigate('BreathingPractice', {
      techniqueId: technique.id,
      minutes: technique.minutes || 3,
    });
  };

  return (
    <ScreenFade>
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()} accessibilityLabel="Back">
          <Ionicons name="chevron-back" size={22} color={theme.brand.primary} />
          <Text style={styles.backText}>Home</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.eyebrow}>Toolkit</Text>
        <Text style={styles.title}>Explore</Text>
        <Text style={styles.subtitle}>
          Pick a lane — then one practice. Less choice, more calm.
        </Text>

        <TextInput
          style={styles.search}
          value={query}
          onChangeText={setQuery}
          placeholder="Search breathing, sleep, exams…"
          placeholderTextColor={theme.text.muted}
          accessibilityLabel="Search Explore"
        />

        {/* 2×2 category grid */}
        <View style={styles.grid}>
          {EXPLORE_CATEGORIES.map((cat) => {
            const active = category === cat.id;
            const accent = categoryOrbColor(theme, cat.orb);
            const soft = categoryOrbSoft(theme, cat.orb);
            return (
              <TouchableOpacity
                key={cat.id}
                style={[
                  styles.gridTile,
                  { backgroundColor: soft, borderColor: active ? accent : theme.border.subtle },
                  active && { borderWidth: 2 },
                ]}
                onPress={() => setCategory(active ? null : cat.id)}
                activeOpacity={0.88}
              >
                <View style={[styles.gridOrb, { backgroundColor: accent }]}>
                  <Ionicons name={cat.icon} size={18} color={theme.text.onPrimary} />
                </View>
                <Text style={[styles.gridLabel, { color: accent }]}>{cat.label}</Text>
                <Text style={styles.gridSub}>{cat.subtitle}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {activeCat ? (
          <TouchableOpacity onPress={() => setCategory(null)} style={styles.clearFilter}>
            <Text style={styles.clearFilterText}>Clear · show all</Text>
          </TouchableOpacity>
        ) : null}

        {/* One featured practice — only when the current filter still has a match */}
        {featured ? (
          <TouchableOpacity
            style={styles.featured}
            onPress={() => openBreathing(featured)}
            activeOpacity={0.9}
          >
            <View style={styles.featuredOrb} />
            <Text style={styles.featuredEyebrow}>Featured practice</Text>
            <Text style={styles.featuredTitle}>{featured.name}</Text>
            <Text style={styles.featuredBody} numberOfLines={2}>
              {featured.description}
            </Text>
            <Text style={styles.featuredMeta}>
              {featured.tag} · {featured.minutes || 3} min
            </Text>
          </TouchableOpacity>
        ) : null}

        <Text style={styles.sectionTitle}>Breathing</Text>
        {breathing.map((t) => (
          <TouchableOpacity key={t.id} style={styles.listRow} onPress={() => openBreathing(t)}>
            <View style={[styles.listOrb, { backgroundColor: theme.brand.primarySoft }]}>
              <Ionicons name="leaf-outline" size={16} color={theme.brand.primary} />
            </View>
            <View style={styles.listCopy}>
              <Text style={styles.listTitle}>{t.name}</Text>
              <Text style={styles.listMeta}>
                {t.tag} · {t.minutes} min
              </Text>
            </View>
            <Ionicons name="play-circle-outline" size={22} color={theme.brand.primary} />
          </TouchableOpacity>
        ))}
        {!breathing.length ? <Text style={styles.empty}>No breathing matches.</Text> : null}

        <Text style={styles.sectionTitle}>Grounding</Text>
        {grounding.map((item) => (
          <TouchableOpacity key={item.id} style={styles.listRow} onPress={() => openDetail(item)}>
            <View style={[styles.listOrb, { backgroundColor: theme.brand.wellnessSoft }]}>
              <Ionicons name="footsteps-outline" size={16} color={theme.brand.wellness} />
            </View>
            <View style={styles.listCopy}>
              <Text style={styles.listTitle}>{item.title}</Text>
              <Text style={styles.listMeta}>
                {item.category} · {item.minutes} min
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={theme.text.muted} />
          </TouchableOpacity>
        ))}

        {sleep.length ? (
          <>
            <Text style={styles.sectionTitle}>Sleep wind-downs</Text>
            {sleep.map((item) => (
              <TouchableOpacity key={item.id} style={styles.listRow} onPress={() => openDetail(item)}>
                <View style={[styles.listOrb, { backgroundColor: categoryOrbSoft(theme, 'ultraviolet') }]}>
                  <Ionicons name="moon-outline" size={16} color={theme.brand.therapy} />
                </View>
                <View style={styles.listCopy}>
                  <Text style={styles.listTitle}>{item.title}</Text>
                  <Text style={styles.listMeta}>
                    {item.category} · {item.minutes} min
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={theme.text.muted} />
              </TouchableOpacity>
            ))}
          </>
        ) : null}

        <Text style={styles.sectionTitle}>Short reads</Text>
        {reads.map((item) => (
          <TouchableOpacity key={item.id} style={styles.listRow} onPress={() => openDetail(item)}>
            <View style={[styles.listOrb, { backgroundColor: theme.brand.accentSoft }]}>
              <Ionicons name="book-outline" size={16} color={theme.brand.accentText} />
            </View>
            <View style={styles.listCopy}>
              <Text style={styles.listTitle}>{item.title}</Text>
              <Text style={styles.listMeta}>{item.category}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={theme.text.muted} />
          </TouchableOpacity>
        ))}
      </ScrollView>

      <Modal visible={!!detail} animationType="none" transparent onRequestClose={closeDetail}>
        <Animated.View style={[styles.modalBackdrop, { opacity: backdropOpacity }]}>
          <Animated.View style={{ transform: [{ translateY: sheetY }] }}>
            <SurfaceCard style={styles.modalCard} radius="lg">
              <Text style={styles.modalTitle}>{detail?.title}</Text>
              <Text style={styles.modalBody}>{detail?.body}</Text>
              {detail?.steps?.length ? (
                <View style={styles.steps}>
                  {detail.steps.map((s, i) => (
                    <Text key={`${detail.id}-${i}`} style={styles.step}>
                      {i + 1}. {s}
                    </Text>
                  ))}
                </View>
              ) : null}
              {detail?.kind === 'Write' ? (
                <PrimaryButton
                  label="Write in Journal"
                  onPress={() => {
                    const promptText = detail.body || detail.title;
                    hideSheet();
                    setDetail(null);
                    navigation.navigate('Journal', { openComposer: true, prompt: promptText });
                  }}
                  style={{ marginBottom: 10 }}
                />
              ) : null}
              <PrimaryButton label="Close" onPress={closeDetail} variant="soft" />
            </SurfaceCard>
          </Animated.View>
        </Animated.View>
      </Modal>
    </SafeAreaView>
    </ScreenFade>
  );
}

function createStyles(theme) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.background.app },
    topBar: { paddingHorizontal: 12, paddingTop: 8 },
    backBtn: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, paddingHorizontal: 4 },
    backText: {
      fontFamily: fontFamily.bold,
      fontSize: 16,
      color: theme.brand.primary,
    },
    content: { paddingHorizontal: 20, paddingBottom: 40 },
    eyebrow: {
      fontFamily: fontFamily.bold,
      fontSize: 12,
      letterSpacing: 1,
      textTransform: 'uppercase',
      color: theme.brand.accentText,
      marginBottom: 8,
    },
    title: {
      fontFamily: fontFamily.bold,
      fontSize: 30,
      letterSpacing: -0.5,
      color: theme.text.primary,
      marginBottom: 8,
    },
    subtitle: {
      fontFamily: fontFamily.regular,
      fontSize: 15,
      color: theme.text.secondary,
      lineHeight: 22,
      marginBottom: 16,
    },
    search: {
      backgroundColor: theme.background.surface,
      borderWidth: 1,
      borderColor: theme.border.subtle,
      borderRadius: theme.radius.md,
      paddingHorizontal: 14,
      paddingVertical: 12,
      fontFamily: fontFamily.medium,
      fontSize: 15,
      color: theme.text.primary,
      marginBottom: 18,
    },
    grid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 12,
      marginBottom: 8,
    },
    gridTile: {
      width: '47.5%',
      borderRadius: theme.radius.lg,
      borderWidth: 1,
      padding: 14,
      minHeight: 112,
    },
    gridOrb: {
      width: 34,
      height: 34,
      borderRadius: 17,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 10,
    },
    gridLabel: {
      fontFamily: fontFamily.bold,
      fontSize: 16,
      marginBottom: 4,
    },
    gridSub: {
      fontFamily: fontFamily.medium,
      fontSize: 12,
      color: theme.text.muted,
    },
    clearFilter: { marginBottom: 12, alignSelf: 'flex-start' },
    clearFilterText: {
      fontFamily: fontFamily.bold,
      fontSize: 13,
      color: theme.brand.primary,
    },
    featured: {
      backgroundColor: theme.brand.accent,
      borderRadius: theme.radius.lg,
      padding: 18,
      marginBottom: 24,
      overflow: 'hidden',
    },
    featuredOrb: {
      position: 'absolute',
      width: 100,
      height: 100,
      borderRadius: 50,
      backgroundColor: 'rgba(255,255,255,0.28)',
      right: -20,
      top: -24,
    },
    featuredEyebrow: {
      fontFamily: fontFamily.bold,
      fontSize: 11,
      letterSpacing: 0.8,
      textTransform: 'uppercase',
      color: theme.colors.ink.strong,
      opacity: 0.7,
      marginBottom: 6,
    },
    featuredTitle: {
      fontFamily: fontFamily.bold,
      fontSize: 22,
      color: theme.colors.ink.strong,
      marginBottom: 6,
    },
    featuredBody: {
      fontFamily: fontFamily.regular,
      fontSize: 14,
      lineHeight: 20,
      color: theme.colors.ink.soft,
      marginBottom: 8,
      maxWidth: '88%',
    },
    featuredMeta: {
      fontFamily: fontFamily.bold,
      fontSize: 12,
      color: theme.colors.ink.strong,
      opacity: 0.75,
    },
    sectionTitle: {
      fontFamily: fontFamily.bold,
      fontSize: 18,
      color: theme.text.primary,
      marginBottom: 12,
      marginTop: 8,
    },
    listRow: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: theme.background.surface,
      borderRadius: theme.radius.md,
      borderWidth: 1,
      borderColor: theme.border.subtle,
      paddingVertical: 12,
      paddingHorizontal: 12,
      marginBottom: 8,
    },
    listOrb: {
      width: 36,
      height: 36,
      borderRadius: 18,
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 12,
    },
    listCopy: { flex: 1 },
    listTitle: {
      fontFamily: fontFamily.bold,
      fontSize: 15,
      color: theme.text.primary,
    },
    listMeta: {
      fontFamily: fontFamily.medium,
      fontSize: 12,
      color: theme.text.muted,
      marginTop: 2,
    },
    empty: {
      fontFamily: fontFamily.medium,
      fontSize: 13,
      color: theme.text.muted,
      marginBottom: 12,
    },
    modalBackdrop: {
      flex: 1,
      backgroundColor: 'rgba(20,19,19,0.45)',
      justifyContent: 'flex-end',
    },
    modalCard: {
      borderBottomLeftRadius: 0,
      borderBottomRightRadius: 0,
      padding: 24,
      paddingBottom: 36,
    },
    modalTitle: {
      fontFamily: fontFamily.bold,
      fontSize: 22,
      color: theme.text.primary,
      marginBottom: 10,
    },
    modalBody: {
      fontFamily: fontFamily.regular,
      fontSize: 15,
      lineHeight: 22,
      color: theme.text.secondary,
      marginBottom: 14,
    },
    steps: { marginBottom: 18, gap: 8 },
    step: {
      fontFamily: fontFamily.medium,
      fontSize: 14,
      color: theme.text.primary,
      lineHeight: 20,
    },
  });
}
