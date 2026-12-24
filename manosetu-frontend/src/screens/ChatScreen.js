import React, { useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  FlatList,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, fontFamily } from '../theme';
import { bumpAnalytics, saveJournalEntry } from '../storage/secureStore';
import SosButton from '../components/ui/SosButton';
import { showAlert } from '../utils/alert';

const PATHS = [
  {
    id: 'talk',
    title: 'Just talk',
    subtitle: 'Vent freely — no fixing unless you ask',
    icon: 'chatbubble-ellipses-outline',
  },
  {
    id: 'problem',
    title: 'Specific problem',
    subtitle: 'Academic · sleep · social · wellness',
    icon: 'compass-outline',
  },
];

const TOPIC_CHIPS = [
  { id: 'academic', label: 'Academic pressure' },
  { id: 'sleep', label: 'Sleep' },
  { id: 'social', label: 'Social / relationships' },
  { id: 'wellness', label: 'Body & wellness' },
];

const STUCK_PHRASES = [
  "i don't know",
  'i dont know',
  'not sure',
  'idk',
  'stuck',
  'whatever',
  'nothing',
  'no idea',
];

const TOOL_CARDS = {
  academic: {
    title: 'Box breathing · 5 min',
    body: 'Steady the mind before the next study block.',
    techniqueId: 'box',
    minutes: 5,
  },
  sleep: {
    title: 'Longer exhale · 5 min',
    body: 'A slower outward breath to signal safety.',
    techniqueId: 'extended',
    minutes: 5,
  },
  social: {
    title: 'Gentle breathing · 3 min',
    body: 'A soft reset when conversations feel heavy.',
    techniqueId: 'gentle',
    minutes: 3,
  },
  wellness: {
    title: 'Equal breathing · 4 min',
    body: 'Balance inhale and exhale for a quiet reset.',
    techniqueId: 'equal',
    minutes: 4,
  },
  default: {
    title: 'Gentle breathing · 3 min',
    body: 'A soft place to land when words run out.',
    techniqueId: 'gentle',
    minutes: 3,
  },
};

function makeMsg(text, sender, extra = {}) {
  return { id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, text, sender, ...extra };
}

function hasTopicWord(text, words) {
  return words.some((word) => new RegExp(`\\b${word}\\b`, 'i').test(text));
}

function inferTopicFromText(userText) {
  const lower = String(userText || '').toLowerCase();
  // Whole words only — "nobody" / "example" / "friendly" must not flip the lane.
  if (hasTopicWord(lower, ['sleep', 'sleeping', 'asleep', 'insomnia'])) return 'sleep';
  if (
    hasTopicWord(lower, [
      'exam',
      'exams',
      'study',
      'studying',
      'studies',
      'academic',
    ])
  ) {
    return 'academic';
  }
  if (
    hasTopicWord(lower, [
      'lonely',
      'friend',
      'friends',
      'social',
      'relationship',
      'relationships',
    ])
  ) {
    return 'social';
  }
  if (hasTopicWord(lower, ['wellness', 'body'])) return 'wellness';
  return null;
}

/**
 * Manas companion — Just talk vs Specific problem; stuck → tool card;
 * Finish → auto journal stub. SOS + Therapist shortcut always visible.
 */
export default function ChatScreen() {
  const { theme } = useTheme();
  const navigation = useNavigation();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const [path, setPath] = useState(null);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [topic, setTopic] = useState(null);
  const [stuckCount, setStuckCount] = useState(0);
  const [finishing, setFinishing] = useState(false);
  const listRef = useRef(null);

  const started = path !== null;

  const append = (msg) => {
    setMessages((prev) => [...prev, msg]);
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 80);
  };

  const choosePath = (next) => {
    setPath(next.id);
    bumpAnalytics('manasSessions');
    setMessages([
      makeMsg(
        next.id === 'talk'
          ? "I'm here to listen. Say whatever you need — no fixing unless you ask."
          : "What's weighing on you most? Pick a lane, or type in your own words.",
        'ai'
      ),
    ]);
  };

  const openTool = (card) => {
    // Stay inside Manas stack so Back returns to the conversation.
    navigation.navigate('BreathingPractice', {
      techniqueId: card.techniqueId,
      minutes: card.minutes,
    });
  };

  const offerToolCard = (topicKey) => {
    const card = TOOL_CARDS[topicKey] || TOOL_CARDS.default;
    // Skip if the latest AI turn already offered the same practice.
    setMessages((prev) => {
      const lastTool = [...prev].reverse().find((m) => m.tool)?.tool;
      if (lastTool?.techniqueId === card.techniqueId) {
        return prev;
      }
      return [
        ...prev,
        makeMsg(
          "When words feel stuck, a short practice can help more than another question.",
          'ai',
          { tool: card }
        ),
      ];
    });
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 80);
  };

  const reflectiveReply = (userText, currentPath, currentTopic) => {
    const lower = userText.toLowerCase();
    const stuck = STUCK_PHRASES.some((p) => lower.includes(p));

    if (stuck) {
      return {
        text: "That's okay — you don't have to have the words yet. Want a concrete tool, or a softer prompt?",
        stuck: true,
      };
    }

    if (currentPath === 'talk') {
      if (lower.includes('anxious') || lower.includes('anxiety')) {
        return {
          text: "Anxiety can feel loud. I'm with you. Want to keep venting, or try a 3-minute breath when you're ready?",
        };
      }
      return {
        text: "Thank you for trusting me with that. I'm still listening — keep going if you want.",
      };
    }

    const messageTopic = inferTopicFromText(userText);
    const activeTopic = messageTopic || currentTopic;

    if (activeTopic === 'sleep') {
      return {
        text: 'Sleep often softens when the day winds down. Would a short wind-down practice help, or keep talking?',
        suggest: 'sleep',
      };
    }
    if (activeTopic === 'academic') {
      return {
        text: 'Academic pressure is heavy. We can break it into one next step — or pause with a focus breath first.',
        suggest: 'academic',
      };
    }
    if (activeTopic === 'social') {
      return {
        text: 'Relationships can leave a quiet ache. Want to keep talking it through, or try a soft reset?',
        suggest: 'social',
      };
    }
    if (activeTopic === 'wellness') {
      return {
        text: 'Your body is asking for a little room. Want to keep talking, or try a short equal-breath reset?',
        suggest: 'wellness',
      };
    }
    return {
      text: "I'm here with you. Tell me a little more — or tap a tool if talking feels hard right now.",
      suggest: activeTopic || 'default',
    };
  };

  const sendText = async (raw, opts = {}) => {
    const text = (raw ?? draft).trim();
    if (!text || sending) return;

    const nextTopic = opts.topic || inferTopicFromText(text) || topic;
    if (nextTopic) setTopic(nextTopic);

    setDraft('');
    setSending(true);
    append(makeMsg(text, 'user'));
    bumpAnalytics('chatMessages');

    setTimeout(() => {
      const reply = reflectiveReply(text, path, nextTopic);
      append(makeMsg(reply.text, 'ai'));

      if (reply.stuck) {
        const nextStuck = stuckCount + 1;
        setStuckCount(nextStuck);
        // Only auto-offer on stuck signals — never randomly, or "Offer a tool"
        // stacks a duplicate card on top of an earlier auto-offer.
        if (nextStuck >= 1) {
          offerToolCard(nextTopic || reply.suggest || 'default');
        }
      }

      setSending(false);
    }, 550);
  };

  const finishToJournal = async () => {
    if (finishing) return;
    setFinishing(true);
    try {
      const userBits = messages
        .filter((m) => m.sender === 'user')
        .map((m) => m.text)
        .slice(-4);
      const stub =
        userBits.length > 0
          ? userBits.join('\n\n')
          : 'Checked in with Manas today.';
      await saveJournalEntry({
        title: 'From Manas',
        body: stub,
        mood: null,
        prompt: 'What stayed with you after talking with Manas?',
        tags: ['Manas'],
      });
      showAlert('Saved to Journal', 'A short stub was added so you do not have to start from scratch.', [
        {
          text: 'Open Journal',
          onPress: () =>
            navigation.navigate('Home', {
              screen: 'Journal',
            }),
        },
        { text: 'Stay here', style: 'cancel' },
      ]);
    } finally {
      setFinishing(false);
    }
  };

  const openTherapy = () => {
    navigation.navigate('Therapy');
  };

  if (!started) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.header}>
          <View style={styles.avatar}>
            <View style={styles.avatarCore} />
          </View>
          <View style={styles.headerCopy}>
            <Text style={styles.headerTitle}>Manas</Text>
            <Text style={styles.headerSub}>Private · Always available</Text>
          </View>
          <SosButton compact />
        </View>

        <View style={styles.pathBody}>
          <Text style={styles.pathEyebrow}>How do you want to begin?</Text>
          <Text style={styles.pathTitle}>I'm here with you</Text>
          <Text style={styles.pathSub}>
            Choose a path. If you get stuck, I'll offer a real tool — not another abstract question.
          </Text>

          {PATHS.map((p) => (
            <TouchableOpacity
              key={p.id}
              style={styles.pathCard}
              onPress={() => choosePath(p)}
              activeOpacity={0.88}
            >
              <View style={styles.pathOrb}>
                <Ionicons name={p.icon} size={20} color={theme.brand.companion} />
              </View>
              <View style={styles.pathCopy}>
                <Text style={styles.pathCardTitle}>{p.title}</Text>
                <Text style={styles.pathCardSub}>{p.subtitle}</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={theme.text.muted} />
            </TouchableOpacity>
          ))}

          <TouchableOpacity style={styles.therapyLink} onPress={openTherapy}>
            <Ionicons name="heart-outline" size={16} color={theme.brand.therapy} />
            <Text style={styles.therapyLinkText}>Prefer a human therapist?</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <View style={styles.avatar}>
          <View style={styles.avatarCore} />
        </View>
        <View style={styles.headerCopy}>
          <Text style={styles.headerTitle}>Manas</Text>
          <Text style={styles.headerSub}>
            {path === 'talk' ? 'Just talking' : 'Working through it'} · Private
          </Text>
        </View>
        <TouchableOpacity onPress={openTherapy} style={styles.therapyChip} accessibilityLabel="Therapy">
          <Ionicons name="heart-outline" size={14} color={theme.brand.therapy} />
        </TouchableOpacity>
        <SosButton compact />
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={8}
      >
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <View>
              <View style={[styles.bubble, item.sender === 'ai' ? styles.aiBubble : styles.userBubble]}>
                <Text style={[styles.messageText, item.sender === 'user' && styles.userMessageText]}>
                  {item.text}
                </Text>
              </View>
              {item.tool ? (
                <TouchableOpacity
                  style={styles.toolCard}
                  onPress={() => openTool(item.tool)}
                  activeOpacity={0.88}
                >
                  <View style={styles.toolOrb}>
                    <Ionicons name="leaf-outline" size={16} color={theme.brand.primary} />
                  </View>
                  <View style={styles.toolCopy}>
                    <Text style={styles.toolTitle}>{item.tool.title}</Text>
                    <Text style={styles.toolBody}>{item.tool.body}</Text>
                  </View>
                  <Text style={styles.toolCta}>Try</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          )}
          contentContainerStyle={styles.chatList}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
        />

        {path === 'problem' && messages.length <= 2 ? (
          <View style={styles.chipsRow}>
            {TOPIC_CHIPS.map((chip) => (
              <TouchableOpacity
                key={chip.id}
                style={styles.chip}
                onPress={() => sendText(chip.label, { topic: chip.id })}
                disabled={sending}
              >
                <Text style={styles.chipText}>{chip.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        ) : (
          <View style={styles.chipsRow}>
            <TouchableOpacity
              style={styles.chip}
              onPress={() => offerToolCard(topic || 'default')}
              disabled={sending}
            >
              <Text style={styles.chipText}>Offer a tool</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.chip, styles.finishChip]}
              onPress={finishToJournal}
              disabled={finishing || messages.length < 2}
            >
              <Text style={[styles.chipText, styles.finishChipText]}>Finish → Journal</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.inputContainer}>
          <TextInput
            style={styles.input}
            placeholder="Share what's on your mind…"
            placeholderTextColor={theme.text.muted}
            value={draft}
            onChangeText={setDraft}
            onSubmitEditing={() => sendText()}
            returnKeyType="send"
            editable={!sending}
          />
          <TouchableOpacity
            style={[styles.sendButton, (!draft.trim() || sending) && styles.sendDisabled]}
            onPress={() => sendText()}
            disabled={!draft.trim() || sending}
          >
            <Text style={styles.sendText}>Send</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function createStyles(theme) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.background.app },
    flex: { flex: 1 },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 16,
      paddingVertical: 12,
      backgroundColor: theme.background.surface,
      borderBottomWidth: 1,
      borderBottomColor: theme.border.subtle,
      gap: 8,
    },
    avatar: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: theme.brand.companionSoft,
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 4,
    },
    avatarCore: {
      width: 18,
      height: 18,
      borderRadius: 9,
      backgroundColor: theme.brand.companion,
    },
    headerCopy: { flex: 1 },
    headerTitle: {
      fontFamily: fontFamily.bold,
      fontSize: 17,
      color: theme.text.primary,
    },
    headerSub: {
      fontFamily: fontFamily.medium,
      fontSize: 12,
      color: theme.text.muted,
      marginTop: 2,
    },
    therapyChip: {
      width: 36,
      height: 36,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: theme.border.subtle,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.isDark ? '#2A1848' : '#F0E8FF',
    },
    pathBody: { flex: 1, paddingHorizontal: 20, paddingTop: 28 },
    pathEyebrow: {
      fontFamily: fontFamily.bold,
      fontSize: 12,
      letterSpacing: 0.8,
      textTransform: 'uppercase',
      color: theme.brand.companion,
      marginBottom: 8,
    },
    pathTitle: {
      fontFamily: fontFamily.bold,
      fontSize: 28,
      letterSpacing: -0.4,
      color: theme.text.primary,
      marginBottom: 8,
    },
    pathSub: {
      fontFamily: fontFamily.regular,
      fontSize: 15,
      lineHeight: 22,
      color: theme.text.secondary,
      marginBottom: 24,
    },
    pathCard: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: theme.background.surface,
      borderRadius: theme.radius.lg,
      borderWidth: 1,
      borderColor: theme.border.subtle,
      padding: 16,
      marginBottom: 12,
    },
    pathOrb: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: theme.brand.companionSoft,
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 12,
    },
    pathCopy: { flex: 1 },
    pathCardTitle: {
      fontFamily: fontFamily.bold,
      fontSize: 16,
      color: theme.text.primary,
      marginBottom: 2,
    },
    pathCardSub: {
      fontFamily: fontFamily.medium,
      fontSize: 13,
      color: theme.text.muted,
    },
    therapyLink: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      marginTop: 16,
      alignSelf: 'center',
      padding: 10,
    },
    therapyLinkText: {
      fontFamily: fontFamily.bold,
      fontSize: 14,
      color: theme.brand.therapy,
    },
    chatList: { padding: 16, paddingBottom: 8 },
    bubble: {
      paddingVertical: 12,
      paddingHorizontal: 16,
      borderRadius: 18,
      marginBottom: 10,
      maxWidth: '82%',
    },
    aiBubble: {
      backgroundColor: theme.background.surface,
      alignSelf: 'flex-start',
      borderWidth: 1,
      borderColor: theme.border.subtle,
      borderBottomLeftRadius: 4,
    },
    userBubble: {
      backgroundColor: theme.brand.primary,
      alignSelf: 'flex-end',
      borderBottomRightRadius: 4,
    },
    messageText: {
      fontFamily: fontFamily.regular,
      color: theme.text.primary,
      fontSize: 15,
      lineHeight: 22,
    },
    userMessageText: { color: theme.text.onPrimary },
    toolCard: {
      flexDirection: 'row',
      alignItems: 'center',
      alignSelf: 'flex-start',
      maxWidth: '90%',
      backgroundColor: theme.brand.primarySoft,
      borderRadius: theme.radius.md,
      borderWidth: 1,
      borderColor: theme.border.subtle,
      padding: 12,
      marginBottom: 12,
      marginTop: -4,
      gap: 10,
    },
    toolOrb: {
      width: 34,
      height: 34,
      borderRadius: 17,
      backgroundColor: theme.background.surface,
      alignItems: 'center',
      justifyContent: 'center',
    },
    toolCopy: { flex: 1 },
    toolTitle: {
      fontFamily: fontFamily.bold,
      fontSize: 14,
      color: theme.brand.primary,
    },
    toolBody: {
      fontFamily: fontFamily.regular,
      fontSize: 12,
      color: theme.text.secondary,
      marginTop: 2,
    },
    toolCta: {
      fontFamily: fontFamily.bold,
      fontSize: 13,
      color: theme.brand.primary,
    },
    chipsRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
      paddingHorizontal: 12,
      paddingBottom: 8,
    },
    chip: {
      backgroundColor: theme.background.surface,
      borderWidth: 1.5,
      borderColor: theme.brand.companion,
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: theme.radius.full,
    },
    chipText: {
      fontFamily: fontFamily.bold,
      fontSize: 13,
      color: theme.text.primary,
    },
    finishChip: {
      backgroundColor: theme.brand.accentSoft,
      borderColor: theme.brand.accent,
    },
    finishChipText: {
      color: theme.text.primary,
    },
    inputContainer: {
      flexDirection: 'row',
      padding: 12,
      gap: 8,
      borderTopWidth: 1,
      borderTopColor: theme.border.subtle,
      backgroundColor: theme.background.surface,
    },
    input: {
      flex: 1,
      backgroundColor: theme.background.app,
      borderWidth: 1,
      borderColor: theme.border.subtle,
      borderRadius: theme.radius.xl,
      paddingHorizontal: 16,
      paddingVertical: 12,
      fontFamily: fontFamily.regular,
      fontSize: 15,
      color: theme.text.primary,
      maxHeight: 100,
    },
    sendButton: {
      backgroundColor: theme.brand.primary,
      borderRadius: theme.radius.xl,
      paddingHorizontal: 18,
      justifyContent: 'center',
      minWidth: 72,
      alignItems: 'center',
    },
    sendDisabled: { opacity: 0.4 },
    sendText: {
      fontFamily: fontFamily.bold,
      color: theme.text.onPrimary,
      fontSize: 15,
    },
  });
}
