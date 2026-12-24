import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme, fontFamily } from '../theme';
import { showAlert } from '../utils/alert';
import { bumpAnalytics } from '../storage/secureStore';

const ROOMS = [
  {
    id: '1',
    name: 'Stress Relief',
    description: 'Share workloads, grounding tips, and win small resets together.',
    members: 128,
    tone: 'aqua',
    moderated: true,
  },
  {
    id: '2',
    name: 'Academic Anxiety',
    description: 'Exams, deadlines, and the pressure spiral — you are not alone.',
    members: 94,
    tone: 'aqua',
    moderated: true,
  },
  {
    id: '3',
    name: 'Sleep Circle',
    description: 'Night owls trading wind-down routines and gentle accountability.',
    members: 61,
    tone: 'aqua',
    moderated: true,
  },
  {
    id: '4',
    name: 'Quiet Wins',
    description: 'Celebrate tiny progress. No advice unless asked.',
    members: 210,
    tone: 'aqua',
    moderated: true,
  },
];

export default function CommunityScreen() {
  const { theme } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const [joined, setJoined] = useState({});

  const toneMap = useMemo(
    () => ({
      aqua: {
        soft: theme.isDark ? '#0A3A55' : '#E5F6FF',
        accent: theme.brand.peer,
        border: theme.border.subtle,
      },
      blue: {
        soft: theme.brand.primarySoft,
        accent: theme.brand.primary,
        border: theme.border.subtle,
      },
      orange: {
        soft: theme.brand.accentSoft,
        accent: theme.brand.accent,
        accentText: theme.brand.accentText,
        border: theme.border.subtle,
      },
      green: {
        soft: theme.brand.wellnessSoft,
        accent: theme.brand.wellness,
        border: theme.border.subtle,
      },
    }),
    [theme]
  );

  const onPressRoom = (room) => {
    const already = joined[room.id];
    if (already) {
      showAlert(room.name, 'Room chat opens here in the next release. You are already a member.');
      return;
    }
    setJoined((prev) => ({ ...prev, [room.id]: true }));
    bumpAnalytics('roomsJoined');
    showAlert('Welcome', `You joined ${room.name}. Stay kind — rooms are moderated.`);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Community</Text>
        <Text style={styles.subtitle}>
          Anonymous peer rooms moderated for safety. For solo practices and short reads, open Explore from Home.
        </Text>
      </View>

      <FlatList
        data={ROOMS}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => {
          const tone = toneMap[item.tone];
          const isJoined = !!joined[item.id];
          return (
            <TouchableOpacity
              style={[styles.card, { backgroundColor: tone.soft, borderColor: tone.border }]}
              onPress={() => onPressRoom(item)}
              activeOpacity={0.88}
            >
              <View style={styles.cardTop}>
                <Text style={[styles.cardTitle, { color: tone.accentText || tone.accent }]}>{item.name}</Text>
                {item.moderated ? (
                  <View style={styles.modBadge}>
                    <Text style={styles.modText}>Moderated</Text>
                  </View>
                ) : null}
              </View>
              <Text style={styles.cardDesc}>{item.description}</Text>
              <View style={styles.cardFooter}>
                <Text style={styles.members}>{item.members}+ members</Text>
                <Text style={[styles.joinCta, { color: tone.accentText || tone.accent }]}>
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

function createStyles(theme) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.background.app },
    header: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 8 },
    title: {
      fontFamily: fontFamily.bold,
      fontSize: 28,
      letterSpacing: -0.4,
      color: theme.text.primary,
      marginBottom: 8,
    },
    subtitle: {
      fontFamily: fontFamily.regular,
      fontSize: 14,
      color: theme.text.secondary,
      lineHeight: 21,
    },
    list: { padding: 20, paddingTop: 12 },
    card: {
      padding: 18,
      borderRadius: theme.radius.lg,
      marginBottom: 12,
      borderWidth: 1,
    },
    cardTop: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 8,
      gap: 8,
    },
    cardTitle: {
      fontFamily: fontFamily.bold,
      fontSize: 17,
      flex: 1,
    },
    modBadge: {
      backgroundColor: theme.background.surface,
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: theme.radius.full,
    },
    modText: {
      fontFamily: fontFamily.bold,
      fontSize: 11,
      color: theme.brand.wellness,
    },
    cardDesc: {
      fontFamily: fontFamily.regular,
      fontSize: 14,
      color: theme.text.secondary,
      lineHeight: 20,
      marginBottom: 14,
    },
    cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    members: {
      fontFamily: fontFamily.medium,
      fontSize: 13,
      color: theme.text.muted,
    },
    joinCta: {
      fontFamily: fontFamily.bold,
      fontSize: 14,
    },
  });
}
