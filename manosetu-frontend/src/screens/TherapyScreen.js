import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme, fontFamily } from '../theme';
import { showAlert } from '../utils/alert';
import { bumpAnalytics } from '../storage/secureStore';
import SosButton from '../components/ui/SosButton';

const FILTERS = ['All', 'Anxiety', 'Depression', 'Students', 'Sleep'];

const THERAPISTS = [
  {
    id: '1',
    name: 'Dr. Anita Desai',
    credentials: 'Clinical Psychologist · M.Phil',
    specialty: ['Anxiety', 'Students'],
    experience: '9 yrs',
    rating: 4.9,
    reviews: 214,
    nextSlot: 'Today, 6:30 PM',
    fee: '₹999',
    mode: 'Video',
    trialNote: 'First session clarity call available',
  },
  {
    id: '2',
    name: 'Dr. Rajesh Kumar',
    credentials: 'Psychiatrist · MD',
    specialty: ['Depression', 'Sleep'],
    experience: '12 yrs',
    rating: 4.8,
    reviews: 186,
    nextSlot: 'Tomorrow, 11:00 AM',
    fee: '₹1299',
    mode: 'In-person / Video',
    trialNote: 'Paid consult · insurance receipt on request',
  },
  {
    id: '3',
    name: 'Meera Iyer',
    credentials: 'Counsellor · M.A. Psychology',
    specialty: ['Anxiety', 'Sleep', 'Students'],
    experience: '6 yrs',
    rating: 4.7,
    reviews: 98,
    nextSlot: 'Today, 8:00 PM',
    fee: '₹699',
    mode: 'Video',
    trialNote: 'Student-friendly rate · free intro chat',
  },
];

/**
 * Therapy — soft intro → profiles → clear free vs paid → book.
 * AI never pretends to be the therapist. SOS always in chrome.
 */
export default function TherapyScreen() {
  const { theme } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const [filter, setFilter] = useState('All');

  const data = useMemo(() => {
    if (filter === 'All') return THERAPISTS;
    return THERAPISTS.filter((t) => t.specialty.includes(filter));
  }, [filter]);

  const book = (therapist) => {
    showAlert(
      `Book ${therapist.name}`,
      `Next available: ${therapist.nextSlot}\nSession fee: ${therapist.fee}\n\n${therapist.trialNote}\n\nManas is not a therapist — this books a licensed human.`,
      [
        { text: 'Not now', style: 'cancel' },
        {
          text: 'Request slot',
          onPress: () => {
            bumpAnalytics('bookingsRequested');
            showAlert('Requested', 'We will confirm your session shortly.');
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.headerRow}>
        <View style={styles.headerCopy}>
          <Text style={styles.title}>Therapy</Text>
          <Text style={styles.subtitle}>
            Licensed care when self-help is not enough — browse with clarity on free vs paid.
          </Text>
        </View>
        <SosButton compact />
      </View>

      <View style={styles.introCard}>
        <Text style={styles.introTitle}>Human path</Text>
        <Text style={styles.introBody}>
          Manas stays your AI companion. Therapy here is always a real professional — paywalls only
          appear at booking, never mid-care in chat.
        </Text>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filtersScroll}
        contentContainerStyle={styles.filters}
      >
        {FILTERS.map((f) => {
          const active = filter === f;
          return (
            <TouchableOpacity
              key={f}
              style={[styles.filterChip, active && styles.filterChipActive]}
              onPress={() => setFilter(f)}
              activeOpacity={0.85}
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
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <Text style={styles.empty}>No therapists match this focus yet. Try All.</Text>
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{item.name.split(' ').slice(-1)[0][0]}</Text>
              </View>
              <View style={styles.identity}>
                <Text style={styles.name}>{item.name}</Text>
                <Text style={styles.credentials}>{item.credentials}</Text>
              </View>
              <View style={styles.ratingBlock}>
                <Text style={styles.rating}>{item.rating}</Text>
                <Text style={styles.reviews}>{item.reviews}</Text>
              </View>
            </View>

            <View style={styles.tags}>
              {item.specialty.map((s) => (
                <View key={s} style={styles.tag}>
                  <Text style={styles.tagText}>{s}</Text>
                </View>
              ))}
            </View>

            <Text style={styles.trialNote}>{item.trialNote}</Text>

            <View style={styles.metaRow}>
              <Text style={styles.meta}>{item.experience} experience</Text>
              <Text style={styles.metaDot}>·</Text>
              <Text style={styles.meta}>{item.mode}</Text>
            </View>

            <View style={styles.footer}>
              <View>
                <Text style={styles.slotLabel}>Next slot</Text>
                <Text style={styles.slotValue}>{item.nextSlot}</Text>
                <Text style={styles.fee}>{item.fee} / session</Text>
              </View>
              <TouchableOpacity
                style={styles.button}
                onPress={() => book(item)}
                activeOpacity={0.85}
              >
                <Text style={styles.buttonText}>Book</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      />
    </SafeAreaView>
  );
}

function createStyles(theme) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.background.app },
    headerRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      paddingHorizontal: 20,
      paddingTop: 12,
      paddingBottom: 4,
      gap: 12,
    },
    headerCopy: { flex: 1 },
    title: {
      fontFamily: fontFamily.bold,
      fontSize: 28,
      letterSpacing: -0.4,
      color: theme.text.primary,
      marginBottom: 6,
    },
    subtitle: {
      fontFamily: fontFamily.regular,
      fontSize: 14,
      color: theme.text.secondary,
      lineHeight: 21,
    },
    introCard: {
      marginHorizontal: 20,
      marginTop: 12,
      marginBottom: 4,
      backgroundColor: theme.isDark ? '#2A1848' : '#F0E8FF',
      borderRadius: theme.radius.md,
      borderWidth: 1,
      borderColor: theme.border.subtle,
      padding: 14,
    },
    introTitle: {
      fontFamily: fontFamily.bold,
      fontSize: 13,
      color: theme.brand.therapy,
      marginBottom: 4,
    },
    introBody: {
      fontFamily: fontFamily.regular,
      fontSize: 13,
      lineHeight: 19,
      color: theme.text.secondary,
    },
    filtersScroll: { flexGrow: 0, flexShrink: 0 },
    filters: {
      paddingHorizontal: 20,
      paddingVertical: 12,
      gap: 8,
      alignItems: 'center',
    },
    filterChip: {
      paddingHorizontal: 15,
      paddingVertical: 9,
      borderRadius: theme.radius.full,
      backgroundColor: theme.background.surface,
      borderWidth: 1,
      borderColor: theme.border.subtle,
      justifyContent: 'center',
      alignItems: 'center',
    },
    filterChipActive: {
      backgroundColor: theme.brand.primary,
      borderColor: theme.brand.primary,
    },
    filterText: {
      fontFamily: fontFamily.medium,
      fontSize: 13,
      lineHeight: 18,
      color: theme.text.secondary,
    },
    filterTextActive: {
      color: theme.text.onPrimary,
    },
    list: { paddingHorizontal: 20, paddingBottom: 28 },
    empty: {
      fontFamily: fontFamily.medium,
      textAlign: 'center',
      color: theme.text.muted,
      marginTop: 40,
    },
    card: {
      backgroundColor: theme.background.surface,
      borderRadius: theme.radius.lg,
      padding: 16,
      marginBottom: 12,
      borderWidth: 1,
      borderColor: theme.border.subtle,
    },
    cardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
    avatar: {
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: theme.isDark ? '#2A1848' : '#F0E8FF',
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 12,
    },
    avatarText: {
      fontFamily: fontFamily.bold,
      fontSize: 18,
      color: theme.brand.therapy,
    },
    identity: { flex: 1 },
    name: {
      fontFamily: fontFamily.bold,
      fontSize: 16,
      color: theme.text.primary,
    },
    credentials: {
      fontFamily: fontFamily.medium,
      fontSize: 12,
      color: theme.text.muted,
      marginTop: 2,
    },
    ratingBlock: { alignItems: 'flex-end' },
    rating: {
      fontFamily: fontFamily.bold,
      fontSize: 16,
      color: theme.brand.wellness,
    },
    reviews: {
      fontFamily: fontFamily.medium,
      fontSize: 11,
      color: theme.text.muted,
    },
    tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 8 },
    tag: {
      backgroundColor: theme.brand.primarySoft,
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: theme.radius.full,
    },
    tagText: {
      fontFamily: fontFamily.medium,
      fontSize: 12,
      color: theme.brand.primary,
    },
    trialNote: {
      fontFamily: fontFamily.medium,
      fontSize: 12,
      color: theme.brand.therapy,
      marginBottom: 10,
    },
    metaRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
    meta: {
      fontFamily: fontFamily.regular,
      fontSize: 13,
      color: theme.text.secondary,
    },
    metaDot: { marginHorizontal: 6, color: theme.text.muted },
    footer: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      borderTopWidth: 1,
      borderTopColor: theme.border.subtle,
      paddingTop: 12,
    },
    slotLabel: {
      fontFamily: fontFamily.bold,
      fontSize: 11,
      color: theme.text.muted,
      textTransform: 'uppercase',
      letterSpacing: 0.6,
    },
    slotValue: {
      fontFamily: fontFamily.bold,
      fontSize: 14,
      color: theme.text.primary,
      marginTop: 2,
    },
    fee: {
      fontFamily: fontFamily.medium,
      fontSize: 12,
      color: theme.brand.accentText,
      marginTop: 2,
    },
    button: {
      backgroundColor: theme.brand.primary,
      paddingHorizontal: 22,
      paddingVertical: 12,
      borderRadius: theme.radius.xl,
    },
    buttonText: {
      fontFamily: fontFamily.bold,
      color: theme.text.onPrimary,
      fontSize: 15,
    },
  });
}
