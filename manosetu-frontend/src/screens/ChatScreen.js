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
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../theme';
import { showAlert } from '../utils/alert';
import { bumpAnalytics } from '../storage/secureStore';

const QUICK_REPLIES = [
  'I feel anxious',
  'Help me unwind',
  'I need to vent',
  'Sleep tips',
];

const STARTER = {
  id: '1',
  text: "Hello — I'm Manas, your ManoSetu companion. How are you feeling today?",
  sender: 'ai',
};

export default function ChatScreen() {
  const { theme } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const [messages, setMessages] = useState([STARTER]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const listRef = useRef(null);

  const append = (msg) => {
    setMessages((prev) => [...prev, msg]);
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 80);
  };

  const sendText = async (raw) => {
    const text = (raw ?? draft).trim();
    if (!text || sending) return;

    setDraft('');
    setSending(true);
    append({ id: String(Date.now()), text, sender: 'user' });
    bumpAnalytics('chatMessages');

    setTimeout(() => {
      append({
        id: String(Date.now() + 1),
        text: reflectiveReply(text),
        sender: 'ai',
      });
      setSending(false);
    }, 650);
  };

  const openCrisis = () => {
    showAlert(
      'Crisis support',
      'If you are in immediate danger, call your local emergency number. In India you can dial AASRA (91-9820466726) or iCall (9152987821).',
      [
        { text: 'Close', style: 'cancel' },
        {
          text: Platform.OS === 'web' ? 'OK' : 'Call AASRA',
          onPress: () => {
            if (Platform.OS !== 'web') {
              Linking.openURL('tel:919820466726');
            }
          },
        },
      ]
    );
  };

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
        <TouchableOpacity style={styles.sosBtn} onPress={openCrisis} accessibilityLabel="Crisis SOS">
          <Text style={styles.sosText}>SOS</Text>
        </TouchableOpacity>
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
            <View style={[styles.bubble, item.sender === 'ai' ? styles.aiBubble : styles.userBubble]}>
              <Text style={[styles.messageText, item.sender === 'user' && styles.userMessageText]}>
                {item.text}
              </Text>
            </View>
          )}
          contentContainerStyle={styles.chatList}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
        />

        <View style={styles.chipsRow}>
          {QUICK_REPLIES.map((chip) => (
            <TouchableOpacity
              key={chip}
              style={styles.chip}
              onPress={() => sendText(chip)}
              disabled={sending}
            >
              <Text style={styles.chipText}>{chip}</Text>
            </TouchableOpacity>
          ))}
        </View>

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

function reflectiveReply(userText) {
  const lower = userText.toLowerCase();
  if (lower.includes('anxious') || lower.includes('anxiety')) {
    return "Anxiety can feel loud. Let's slow the moment — what's one thing you can see or hear around you right now?";
  }
  if (lower.includes('sleep')) {
    return 'Sleep often improves when the day softens. Would a short wind-down routine or a quiet check-in help tonight?';
  }
  if (lower.includes('unwind') || lower.includes('stress')) {
    return "You're allowed to pause. Want a 60-second grounding exercise, or would you rather just talk it through?";
  }
  if (lower.includes('vent')) {
    return "I'm here to listen — no fixing unless you ask. Say whatever you need to get off your chest.";
  }
  return "Thank you for sharing that. I'm here with you. Tell me a little more about what's weighing on you.";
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
    },
    avatar: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: theme.brand.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 12,
    },
    avatarCore: {
      width: 18,
      height: 18,
      borderRadius: 9,
      backgroundColor: theme.brand.primary,
    },
    headerCopy: { flex: 1 },
    headerTitle: { fontSize: 17, fontWeight: '700', color: theme.text.primary },
    headerSub: { fontSize: 12, color: theme.brand.wellness, fontWeight: '600', marginTop: 2 },
    sosBtn: {
      backgroundColor: theme.crisis.soft,
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: theme.radius.full,
      borderWidth: 1,
      borderColor: theme.crisis.border,
    },
    sosText: { color: theme.crisis.text, fontWeight: '800', fontSize: 12, letterSpacing: 0.5 },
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
    messageText: { color: theme.text.primary, fontSize: 15, lineHeight: 22 },
    userMessageText: { color: theme.text.onPrimary },
    chipsRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
      paddingHorizontal: 12,
      paddingBottom: 8,
    },
    chip: {
      backgroundColor: theme.brand.accentSoft,
      borderWidth: 1,
      borderColor: theme.isDark ? theme.colors.orange[800] : theme.colors.orange[200],
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: theme.radius.full,
    },
    chipText: { fontSize: 13, color: theme.brand.accentText, fontWeight: '600' },
    inputContainer: {
      flexDirection: 'row',
      padding: 12,
      backgroundColor: theme.background.surface,
      borderTopWidth: 1,
      borderColor: theme.border.subtle,
      alignItems: 'center',
    },
    input: {
      flex: 1,
      paddingVertical: 12,
      paddingHorizontal: 16,
      borderWidth: 1.5,
      borderColor: theme.border.subtle,
      borderRadius: theme.radius.full,
      marginRight: 10,
      backgroundColor: theme.background.app,
      color: theme.text.primary,
      fontSize: 15,
    },
    sendButton: {
      backgroundColor: theme.brand.primary,
      paddingHorizontal: 18,
      paddingVertical: 12,
      borderRadius: theme.radius.full,
    },
    sendDisabled: { opacity: 0.45 },
    sendText: {
      color: theme.text.onPrimary,
      fontWeight: '700',
    },
  });
}
