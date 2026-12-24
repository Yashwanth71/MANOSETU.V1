// src/storage/secureStore.js
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const USER_ID_KEY = 'MANOSETU_ANON_USER_ID';
const SESSION_MODE_KEY = 'MANOSETU_SESSION_MODE';
const SCREENED_KEY = 'MANOSETU_IS_SCREENED';
const ONBOARDED_KEY = 'MANOSETU_ONBOARDED';
const GOALS_KEY = 'MANOSETU_GOALS';
const MOOD_KEY = 'MANOSETU_TODAY_MOOD';
const MOOD_HISTORY_KEY = 'MANOSETU_MOOD_HISTORY';
const NICKNAME_KEY = 'MANOSETU_NICKNAME';
const THEME_KEY = 'MANOSETU_THEME_MODE';
const ANALYTICS_KEY = 'MANOSETU_ANALYTICS';
const PREFS_KEY = 'MANOSETU_PREFS';
const DEVICE_ID_KEY = 'MANOSETU_DEVICE_ID';
const JOURNAL_INDEX_KEY = 'MANOSETU_JOURNAL_INDEX';
const JOURNAL_ITEM_PREFIX = 'MANOSETU_JOURNAL_ITEM_';

/** Newest journal ids kept in the index; dropped item keys are deleted with the cap. */
const JOURNAL_INDEX_CAP = 60;
const MOOD_NOTE_MAX = 500;
const MOOD_HISTORY_DAYS = 21;

const ALL_STATIC_KEYS = [
  USER_ID_KEY,
  SESSION_MODE_KEY,
  SCREENED_KEY,
  ONBOARDED_KEY,
  GOALS_KEY,
  MOOD_KEY,
  MOOD_HISTORY_KEY,
  NICKNAME_KEY,
  THEME_KEY,
  ANALYTICS_KEY,
  PREFS_KEY,
  DEVICE_ID_KEY,
  JOURNAL_INDEX_KEY,
];

/** Web/dev fallback when SecureStore is unavailable */
const memoryStore = new Map();

/** Local YYYY-MM-DD calendar date (avoids UTC midnight day-shift issues). */
export function getLocalIsoDate(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getUtcIsoDate(date = new Date()) {
  return date.toISOString().slice(0, 10);
}

/**
 * Map a stored mood entry onto the local calendar day.
 * Legacy records used UTC YYYY-MM-DD from toISOString(); if the stored date
 * matches the UTC day of the timestamp (or only the local day), treat it as local.
 */
export function normalizeMoodEntry(entry) {
  if (!entry || typeof entry !== 'object') return entry;
  const tsRaw = entry.timestamp || entry.createdAt;
  if (tsRaw) {
    const ts = new Date(tsRaw);
    if (!Number.isNaN(ts.getTime())) {
      const local = getLocalIsoDate(ts);
      const utc = getUtcIsoDate(ts);
      if (!entry.date || entry.date === local) {
        return { ...entry, date: entry.date || local };
      }
      if (entry.date === utc) {
        return { ...entry, date: local };
      }
    }
  }
  return entry;
}

function moodMatchesLocalDay(entry, localDay) {
  const normalized = normalizeMoodEntry(entry);
  if (normalized?.date === localDay) return true;
  if (!entry?.timestamp) {
    const now = new Date();
    if (
      localDay === getLocalIsoDate(now) &&
      (entry.date === localDay || entry.date === getUtcIsoDate(now))
    ) {
      return true;
    }
  }
  return false;
}

async function setItem(key, value) {
  try {
    if (Platform.OS === 'web') {
      memoryStore.set(key, String(value));
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(key, String(value));
      }
      return;
    }
    await SecureStore.setItemAsync(key, String(value));
  } catch (error) {
    memoryStore.set(key, String(value));
    console.warn(`Error saving ${key}:`, error?.message);
  }
}

async function getItem(key) {
  try {
    if (Platform.OS === 'web') {
      if (typeof localStorage !== 'undefined') {
        return localStorage.getItem(key);
      }
      return memoryStore.get(key) ?? null;
    }
    return await SecureStore.getItemAsync(key);
  } catch (error) {
    console.warn(`Error retrieving ${key}:`, error?.message);
    return memoryStore.get(key) ?? null;
  }
}

async function deleteItem(key) {
  try {
    if (Platform.OS === 'web') {
      memoryStore.delete(key);
      if (typeof localStorage !== 'undefined') {
        localStorage.removeItem(key);
      }
      return;
    }
    await SecureStore.deleteItemAsync(key);
  } catch (error) {
    memoryStore.delete(key);
    console.warn(`Error deleting ${key}:`, error?.message);
  }
}

export const saveUserId = async (userId) => {
  await setItem(USER_ID_KEY, userId);
};

export const getUserId = async () => getItem(USER_ID_KEY);

export const saveDeviceId = async (deviceId) => {
  await setItem(DEVICE_ID_KEY, String(deviceId));
};

export const getDeviceId = async () => getItem(DEVICE_ID_KEY);

export const deleteUserId = async () => {
  await deleteItem(USER_ID_KEY);
};

export const saveSessionMode = async (mode) => {
  await setItem(SESSION_MODE_KEY, mode === 'online' ? 'online' : 'offline');
};

export const getSessionMode = async () => (await getItem(SESSION_MODE_KEY)) || 'offline';

export const saveScreeningStatus = async (status) => {
  await setItem(SCREENED_KEY, status);
};

export const getScreeningStatus = async () => getItem(SCREENED_KEY);

export const saveOnboardingStatus = async (status) => {
  await setItem(ONBOARDED_KEY, status);
};

export const getOnboardingStatus = async () => getItem(ONBOARDED_KEY);

export const saveGoals = async (goals) => {
  await setItem(GOALS_KEY, JSON.stringify(goals));
};

export const getGoals = async () => {
  const raw = await getItem(GOALS_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

/**
 * Rich mood check-in: stores mood, intensity (1-5), emotion tags, factors,
 * optional short note, and timestamp. Updates both today's summary and history.
 */
export const saveMoodCheckIn = async ({
  mood,
  intensity = 3,
  emotions = [],
  factors = [],
  note = '',
}) => {
  const now = new Date();
  const date = getLocalIsoDate(now);
  const entry = {
    id: `mood_${now.getTime()}`,
    mood,
    intensity,
    emotions: Array.isArray(emotions) ? emotions.filter(Boolean) : [],
    factors: Array.isArray(factors) ? factors.filter(Boolean) : [],
    note: String(note || '').trim().slice(0, MOOD_NOTE_MAX),
    date,
    timestamp: now.toISOString(),
  };

  await setItem(MOOD_KEY, JSON.stringify(entry));

  const history = await getMoodHistory();
  // One record per local calendar day so streak/chart lookups stay stable.
  const withoutDay = history.filter((item) => item.date !== date);
  const next = [...withoutDay, entry].slice(-MOOD_HISTORY_DAYS);
  await setItem(MOOD_HISTORY_KEY, JSON.stringify(next));
  await bumpAnalytics('checkIns', 1);
  return entry;
};

export const saveTodayMood = async (mood) => saveMoodCheckIn({ mood });

export const getTodayMoodEntry = async () => {
  const raw = await getItem(MOOD_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    const today = getLocalIsoDate();
    if (!moodMatchesLocalDay(parsed, today)) return null;
    return { ...normalizeMoodEntry(parsed), date: today };
  } catch {
    return null;
  }
};

export const getTodayMood = async () => {
  const entry = await getTodayMoodEntry();
  return entry?.mood || null;
};

export const getMoodHistory = async () => {
  const raw = await getItem(MOOD_HISTORY_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((entry) => normalizeMoodEntry(entry));
  } catch {
    return [];
  }
};

/**
 * Journal CRUD — each entry is stored under its own key to stay well below
 * SecureStore's per-key size limits while keeping full local-first privacy.
 */
async function getJournalIndex() {
  const raw = await getItem(JOURNAL_INDEX_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export const getJournalEntries = async () => {
  const ids = await getJournalIndex();
  if (!ids.length) return [];
  const entries = await Promise.all(
    ids.map(async (id) => {
      const raw = await getItem(`${JOURNAL_ITEM_PREFIX}${id}`);
      if (!raw) return null;
      try {
        return JSON.parse(raw);
      } catch {
        return null;
      }
    })
  );
  return entries
    .filter(Boolean)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
};

export const saveJournalEntry = async ({
  title = '',
  body = '',
  mood = null,
  prompt = '',
  tags = [],
}) => {
  const now = new Date();
  const id = `${now.getTime()}_${Math.random().toString(36).slice(2, 6)}`;
  const entry = {
    id,
    title: String(title || '').trim(),
    body: String(body || '').trim(),
    mood: mood || null,
    prompt: String(prompt || '').trim(),
    tags: Array.isArray(tags) ? tags : [],
    date: getLocalIsoDate(now),
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  };

  await setItem(`${JOURNAL_ITEM_PREFIX}${id}`, JSON.stringify(entry));
  const ids = await getJournalIndex();
  const combined = [id, ...ids.filter((existing) => existing !== id)];
  const nextIds = combined.slice(0, JOURNAL_INDEX_CAP);
  const droppedIds = combined.slice(JOURNAL_INDEX_CAP);
  await Promise.all(droppedIds.map((dropId) => deleteItem(`${JOURNAL_ITEM_PREFIX}${dropId}`)));
  await setItem(JOURNAL_INDEX_KEY, JSON.stringify(nextIds));
  await bumpAnalytics('journalEntries', 1);
  return entry;
};

export const updateJournalEntry = async (id, patch) => {
  const raw = await getItem(`${JOURNAL_ITEM_PREFIX}${id}`);
  if (!raw) return null;
  try {
    const existing = JSON.parse(raw);
    const updated = {
      ...existing,
      ...patch,
      title: patch.title !== undefined ? String(patch.title).trim() : existing.title,
      body: patch.body !== undefined ? String(patch.body).trim() : existing.body,
      updatedAt: new Date().toISOString(),
    };
    await setItem(`${JOURNAL_ITEM_PREFIX}${id}`, JSON.stringify(updated));
    return updated;
  } catch {
    return null;
  }
};

export const deleteJournalEntry = async (id) => {
  await deleteItem(`${JOURNAL_ITEM_PREFIX}${id}`);
  const ids = await getJournalIndex();
  const nextIds = ids.filter((existing) => existing !== id);
  await setItem(JOURNAL_INDEX_KEY, JSON.stringify(nextIds));
};

export const saveNickname = async (name) => {
  await setItem(NICKNAME_KEY, String(name || '').trim() || 'Friend');
};

export const getNickname = async () => getItem(NICKNAME_KEY);

export const saveThemeMode = async (mode) => {
  await setItem(THEME_KEY, mode);
};

export const getThemeMode = async () => getItem(THEME_KEY);

const DEFAULT_PREFS = {
  dailyReminder: true,
  reminderTime: 'Evening',
  autoSaveMoodNoteToJournal: true,
};

export const getPreferences = async () => {
  const raw = await getItem(PREFS_KEY);
  if (!raw) return { ...DEFAULT_PREFS };
  try {
    return { ...DEFAULT_PREFS, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_PREFS };
  }
};

export const savePreferences = async (patch) => {
  const current = await getPreferences();
  const next = { ...current, ...patch };
  await setItem(PREFS_KEY, JSON.stringify(next));
  return next;
};

export const getAnalytics = async () => {
  const raw = await getItem(ANALYTICS_KEY);
  if (!raw) {
    return {
      chatMessages: 0,
      manasSessions: 0,
      roomsJoined: 0,
      bookingsRequested: 0,
      checkIns: 0,
      journalEntries: 0,
    };
  }
  try {
    return {
      chatMessages: 0,
      manasSessions: 0,
      roomsJoined: 0,
      bookingsRequested: 0,
      checkIns: 0,
      journalEntries: 0,
      ...JSON.parse(raw),
    };
  } catch {
    return {
      chatMessages: 0,
      manasSessions: 0,
      roomsJoined: 0,
      bookingsRequested: 0,
      checkIns: 0,
      journalEntries: 0,
    };
  }
};

export const bumpAnalytics = async (field, by = 1) => {
  const current = await getAnalytics();
  const next = { ...current, [field]: (current[field] || 0) + by };
  await setItem(ANALYTICS_KEY, JSON.stringify(next));
  return next;
};

function collectLeftoverJournalKeys() {
  const keys = new Set();
  for (const key of memoryStore.keys()) {
    if (String(key).startsWith(JOURNAL_ITEM_PREFIX)) keys.add(key);
  }
  if (Platform.OS === 'web' && typeof localStorage !== 'undefined') {
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (key && key.startsWith(JOURNAL_ITEM_PREFIX)) keys.add(key);
    }
  }
  return keys;
}

/** Clear all local ManoSetu data, including every journal entry. */
export const clearAllUserData = async ({ keepTheme = false } = {}) => {
  const theme = keepTheme ? await getThemeMode() : null;
  const journalIds = await getJournalIndex();
  const journalKeys = new Set(journalIds.map((id) => `${JOURNAL_ITEM_PREFIX}${id}`));
  for (const leftover of collectLeftoverJournalKeys()) {
    journalKeys.add(leftover);
  }
  await Promise.all([...ALL_STATIC_KEYS, ...journalKeys].map((key) => deleteItem(key)));
  if (keepTheme && theme) {
    await saveThemeMode(theme);
  }
};

export const clearSessionKeepProfilePrefs = async () => {
  await deleteItem(USER_ID_KEY);
  await deleteItem(SESSION_MODE_KEY);
};
