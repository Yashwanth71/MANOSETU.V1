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
import { useTheme } from '../theme';
import { showAlert } from '../utils/alert';
import { bumpAnalytics } from '../storage/secureStore';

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
  },
];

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
      `Next available: ${therapist.nextSlot}\nSession fee: ${therapist.fee}\n\nBooking confirmation will connect to the therapy service next.`,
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
      <View style={styles.header}>
        <Text style={styles.title}>Therapy</Text>
        <Text style={styles.subtitle}>
          Licensed care when self-help is not enough — browse profiles and book with clarity.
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
    header: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 4 },
    title: { fontSize: 28, fontWeight: '700', color: theme.text.primary, marginBottom: 6 },
    subtitle: { fontSize: 14, color: theme.text.secondary, lineHeight: 21 },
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
    filterText: { fontSize: 13, lineHeight: 18, fontWeight: '600', color: theme.text.secondary },
    filterTextActive: {
      color: theme.text.onPrimary,
    },
    list: { paddingHorizontal: 20, paddingBottom: 28 },
    empty: { textAlign: 'center', color: theme.text.muted, marginTop: 40 },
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
      backgroundColor: theme.brand.accentSoft,
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 12,
    },
    avatarText: { fontSize: 18, fontWeight: '700', color: theme.brand.accentText },
    identity: { flex: 1 },
    name: { fontSize: 16, fontWeight: '700', color: theme.text.primary },
    credentials: { fontSize: 12, color: theme.text.muted, marginTop: 2 },
    ratingBlock: { alignItems: 'flex-end' },
    rating: { fontSize: 16, fontWeight: '800', color: theme.brand.wellness },
    reviews: { fontSize: 11, color: theme.text.muted },
    tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10 },
    tag: {
      backgroundColor: theme.brand.primarySoft,
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: theme.radius.full,
    },
    tagText: { fontSize: 12, fontWeight: '600', color: theme.brand.primary },
    metaRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
    meta: { fontSize: 13, color: theme.text.secondary },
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
      fontSize: 11,
      color: theme.text.muted,
      fontWeight: '600',
      textTransform: 'uppercase',
    },
    slotValue: { fontSize: 14, fontWeight: '700', color: theme.text.primary, marginTop: 2 },
    fee: { fontSize: 12, color: theme.brand.accentText, fontWeight: '600', marginTop: 2 },
    button: {
      backgroundColor: theme.brand.primary,
      paddingHorizontal: 22,
      paddingVertical: 12,
      borderRadius: theme.radius.md,
    },
    buttonText: {
      color: theme.text.onPrimary,
      fontWeight: '700',
      fontSize: 15,
    },
  });
}
