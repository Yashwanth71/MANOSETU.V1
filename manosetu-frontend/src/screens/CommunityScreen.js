import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  FlatList,
  TouchableOpacity,
} from 'react-native';
import { theme } from '../theme';
import { showAlert } from '../utils/alert';

const ROOMS = [
  {
    id: '1',
    name: 'Stress Relief',
    description: 'Share workloads, grounding tips, and win small resets together.',
    members: 128,
    tone: 'blue',
    moderated: true,
  },
  {
    id: '2',
    name: 'Academic Anxiety',
    description: 'Exams, deadlines, and the pressure spiral — you are not alone.',
    members: 94,
    tone: 'orange',
    moderated: true,
  },
  {
    id: '3',
    name: 'Sleep Circle',
    description: 'Night owls trading wind-down routines and gentle accountability.',
    members: 61,
    tone: 'green',
    moderated: true,
  },
  {
    id: '4',
    name: 'Quiet Wins',
    description: 'Celebrate tiny progress. No advice unless asked.',
    members: 210,
    tone: 'blue',
    moderated: true,
  },
];

const TONE = {
  blue: {
    soft: theme.colors.blue[50],
    accent: theme.colors.blue[600],
    border: theme.colors.blue[200],
  },
  orange: {
    soft: theme.colors.orange[50],
    accent: theme.colors.orange[600],
    border: theme.colors.orange[200],
  },
  green: {
    soft: theme.colors.green[50],
    accent: theme.colors.green[600],
    border: theme.colors.green[200],
  },
};

/**
 * Amaha-style community: safe rooms with context, member signals, moderation trust.
 */
export default function CommunityScreen() {
  const [joined, setJoined] = useState({});

  const onPressRoom = (room) => {
    const already = joined[room.id];
    if (already) {
      showAlert(room.name, 'Room chat opens here in the next release. You are already a member.');
      return;
    }
    setJoined((prev) => ({ ...prev, [room.id]: true }));
    showAlert('Welcome', `You joined ${room.name}. Stay kind — rooms are moderated.`);
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Community</Text>
        <Text style={styles.subtitle}>
          Anonymous peer rooms moderated for safety. Share only what feels okay.
        </Text>
      </View>

      <FlatList
        data={ROOMS}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => {
          const tone = TONE[item.tone];
          const isJoined = !!joined[item.id];
          return (
            <TouchableOpacity
              style={[styles.card, { backgroundColor: tone.soft, borderColor: tone.border }]}
              onPress={() => onPressRoom(item)}
              activeOpacity={0.88}
            >
              <View style={styles.cardTop}>
                <Text style={[styles.cardTitle, { color: tone.accent }]}>{item.name}</Text>
                {item.moderated ? (
                  <View style={styles.modBadge}>
                    <Text style={styles.modText}>Moderated</Text>
                  </View>
                ) : null}
              </View>
              <Text style={styles.cardDesc}>{item.description}</Text>
              <View style={styles.cardFooter}>
                <Text style={styles.members}>{item.members}+ members</Text>
                <Text style={[styles.joinCta, { color: tone.accent }]}>
                  {isJoined ? 'Open room →' : 'Join →'}
                </Text>
              </View>
            </TouchableOpacity>
          );
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.background.app },
  header: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 8 },
  title: { fontSize: 28, fontWeight: '700', color: theme.text.primary, marginBottom: 8 },
  subtitle: { fontSize: 14, color: theme.text.secondary, lineHeight: 21 },
  list: { padding: 20, paddingTop: 12 },
  card: {
    padding: 18,
    borderRadius: theme.radius.lg,
    marginBottom: 12,
    borderWidth: 1.5,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
    gap: 8,
  },
  cardTitle: { fontSize: 17, fontWeight: '700', flex: 1 },
  modBadge: {
    backgroundColor: theme.background.surface,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: theme.radius.full,
  },
  modText: { fontSize: 11, fontWeight: '700', color: theme.brand.wellness },
  cardDesc: { fontSize: 14, color: theme.text.secondary, lineHeight: 20, marginBottom: 14 },
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  members: { fontSize: 13, color: theme.text.muted, fontWeight: '500' },
  joinCta: { fontSize: 14, fontWeight: '700' },
});
