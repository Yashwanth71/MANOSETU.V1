import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  FlatList,
  TouchableOpacity,
  ScrollView,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme';
import { EXPLORE_FILTERS, EXPLORE_RESOURCES } from '../data/exploreCatalog';

/**
 * Explore / Library — self-care content already in the ManoSetu product version.
 * Intentionally NOT a primary bottom tab. Competitors (Calm/Headspace) put
 * Discover/Explore in the tab bar; ManoSetu keeps Community there instead
 * (Amaha peer-support path) and surfaces Explore from Home.
 */
export default function ExploreScreen({ navigation }) {
  const { theme } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const [filter, setFilter] = useState('All');
  const [selected, setSelected] = useState(null);

  const toneFor = (tone) => {
    if (tone === 'orange') {
      return {
        soft: theme.brand.accentSoft,
        accent: theme.brand.accent,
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

  const data = useMemo(() => {
    if (filter === 'All') return EXPLORE_RESOURCES;
    return EXPLORE_RESOURCES.filter((r) => r.category === filter);
  }, [filter]);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()} accessibilityLabel="Back">
          <Ionicons name="chevron-back" size={22} color={theme.brand.primary} />
          <Text style={styles.backText}>Home</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.header}>
        <Text style={styles.eyebrow}>Self-care library</Text>
        <Text style={styles.title}>Explore</Text>
        <Text style={styles.subtitle}>
          Practices and short reads for this moment. Peer rooms live in Community — Explore stays here so that tab can stay social.
        </Text>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
        {EXPLORE_FILTERS.map((f) => {
          const active = filter === f;
          return (
            <TouchableOpacity
              key={f}
              style={[styles.filterChip, active && styles.filterChipActive]}
              onPress={() => setFilter(f)}
            >
              <Text style={[styles.filterText, active && styles.filterTextActive]}>{f}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <FlatList
        data={data}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => {
          const tone = toneFor(item.tone);
          return (
            <TouchableOpacity
              style={[styles.card, { backgroundColor: tone.soft, borderColor: tone.border }]}
              onPress={() => setSelected(item)}
              activeOpacity={0.88}
            >
              <Text style={styles.cardMeta}>
                {item.category.toUpperCase()} · {item.minutes} MIN · {item.kind.toUpperCase()}
              </Text>
              <Text style={[styles.cardTitle, { color: tone.accent }]}>{item.title}</Text>
              <Text style={styles.cardHint} numberOfLines={2}>
                {item.body}
              </Text>
              <Text style={[styles.openCta, { color: tone.accent }]}>Open →</Text>
            </TouchableOpacity>
          );
        }}
      />

      <Modal visible={!!selected} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setSelected(null)}>
        <SafeAreaView style={styles.modal}>
          {selected ? (
            <>
              <Text style={styles.modalMeta}>
                {selected.category} · {selected.minutes} min · {selected.kind}
              </Text>
              <Text style={styles.modalTitle}>{selected.title}</Text>
              <Text style={styles.modalBody}>{selected.body}</Text>
              <TouchableOpacity style={styles.modalBtn} onPress={() => setSelected(null)}>
                <Text style={styles.modalBtnText}>Back to Explore</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalLink}
                onPress={() => {
                  setSelected(null);
                  navigation.getParent()?.navigate('Community');
                }}
              >
                <Text style={styles.modalLinkText}>Prefer people? Open Community →</Text>
              </TouchableOpacity>
            </>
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
    header: { paddingHorizontal: 20, paddingBottom: 4 },
    eyebrow: {
      fontSize: 12,
      fontWeight: '700',
      letterSpacing: 1.1,
      textTransform: 'uppercase',
      color: theme.brand.accent,
      marginBottom: 8,
    },
    title: { fontSize: 28, fontWeight: '700', color: theme.text.primary, marginBottom: 8 },
    subtitle: { fontSize: 14, color: theme.text.secondary, lineHeight: 21 },
    filters: { paddingHorizontal: 20, paddingVertical: 14, gap: 8 },
    filterChip: {
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: theme.radius.full,
      backgroundColor: theme.background.surface,
      borderWidth: 1,
      borderColor: theme.border.subtle,
      marginRight: 8,
    },
    filterChipActive: {
      backgroundColor: theme.brand.primary,
      borderColor: theme.brand.primary,
    },
    filterText: { fontSize: 13, fontWeight: '600', color: theme.text.secondary },
    filterTextActive: { color: theme.text.onPrimary },
    list: { paddingHorizontal: 20, paddingBottom: 28 },
    card: {
      padding: 16,
      borderRadius: theme.radius.lg,
      marginBottom: 12,
      borderWidth: 1.5,
    },
    cardMeta: {
      fontSize: 11,
      fontWeight: '700',
      letterSpacing: 0.6,
      color: theme.text.muted,
      marginBottom: 8,
    },
    cardTitle: { fontSize: 17, fontWeight: '700', marginBottom: 6 },
    cardHint: { fontSize: 14, color: theme.text.secondary, lineHeight: 20, marginBottom: 10 },
    openCta: { fontSize: 14, fontWeight: '700' },
    modal: { flex: 1, backgroundColor: theme.background.app, paddingHorizontal: 24, paddingTop: 28, paddingBottom: 24 },
    modalMeta: {
      fontSize: 12,
      fontWeight: '700',
      color: theme.brand.accent,
      textTransform: 'uppercase',
      letterSpacing: 0.8,
      marginBottom: 10,
    },
    modalTitle: { fontSize: 26, fontWeight: '700', color: theme.text.primary, marginBottom: 16 },
    modalBody: { fontSize: 16, lineHeight: 26, color: theme.text.secondary, marginBottom: 28 },
    modalBtn: {
      backgroundColor: theme.brand.primary,
      paddingVertical: 14,
      borderRadius: theme.radius.md,
      alignItems: 'center',
    },
    modalBtnText: { color: theme.text.onPrimary, fontWeight: '700', fontSize: 16 },
    modalLink: { marginTop: 16, alignItems: 'center' },
    modalLinkText: { color: theme.brand.wellness, fontWeight: '700', fontSize: 14 },
  });
}
