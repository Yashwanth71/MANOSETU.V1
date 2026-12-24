// src/storage/secureStore.js
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const USER_ID_KEY = 'MANOSETU_ANON_USER_ID';
const SCREENED_KEY = 'MANOSETU_IS_SCREENED';
const ONBOARDED_KEY = 'MANOSETU_ONBOARDED';
const GOALS_KEY = 'MANOSETU_GOALS';
const MOOD_KEY = 'MANOSETU_TODAY_MOOD';
const MOOD_HISTORY_KEY = 'MANOSETU_MOOD_HISTORY';
const NICKNAME_KEY = 'MANOSETU_NICKNAME';
const THEME_KEY = 'MANOSETU_THEME_MODE';
const ANALYTICS_KEY = 'MANOSETU_ANALYTICS';

const ALL_KEYS = [
  USER_ID_KEY,
  SCREENED_KEY,
  ONBOARDED_KEY,
  GOALS_KEY,
  MOOD_KEY,
  MOOD_HISTORY_KEY,
  NICKNAME_KEY,
  THEME_KEY,
  ANALYTICS_KEY,
];

/** Web/dev fallback when SecureStore is unavailable */
const memoryStore = new Map();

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
    console.error(`❌ Error saving ${key}:`, error);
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
    console.error(`❌ Error retrieving ${key}:`, error);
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
    console.error(`❌ Error deleting ${key}:`, error);
  }
}

export const saveUserId = async (userId) => {
  await setItem(USER_ID_KEY, userId);
  console.log('✅ User ID securely saved to device.');
};

export const getUserId = async () => getItem(USER_ID_KEY);

export const deleteUserId = async () => {
  await deleteItem(USER_ID_KEY);
  console.log('🗑️ User ID deleted (Session Wiped).');
};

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
    return JSON.parse(raw);
  } catch {
    return [];
  }
};

export const saveTodayMood = async (mood) => {
  const date = new Date().toISOString().slice(0, 10);
  const payload = { mood, date };
  await setItem(MOOD_KEY, JSON.stringify(payload));

  const history = await getMoodHistory();
  const withoutToday = history.filter((entry) => entry.date !== date);
  withoutToday.push(payload);
  // Keep last 14 days
  const trimmed = withoutToday.slice(-14);
  await setItem(MOOD_HISTORY_KEY, JSON.stringify(trimmed));
};

export const getTodayMood = async () => {
  const raw = await getItem(MOOD_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    const today = new Date().toISOString().slice(0, 10);
    return parsed.date === today ? parsed.mood : null;
  } catch {
    return null;
  }
};

export const getMoodHistory = async () => {
  const raw = await getItem(MOOD_HISTORY_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export const saveNickname = async (name) => {
  await setItem(NICKNAME_KEY, name);
};

export const getNickname = async () => getItem(NICKNAME_KEY);

export const saveThemeMode = async (mode) => {
  await setItem(THEME_KEY, mode);
};

export const getThemeMode = async () => getItem(THEME_KEY);

export const getAnalytics = async () => {
  const raw = await getItem(ANALYTICS_KEY);
  if (!raw) {
    return { chatMessages: 0, roomsJoined: 0, bookingsRequested: 0, checkIns: 0 };
  }
  try {
    return {
      chatMessages: 0,
      roomsJoined: 0,
      bookingsRequested: 0,
      checkIns: 0,
      ...JSON.parse(raw),
    };
  } catch {
    return { chatMessages: 0, roomsJoined: 0, bookingsRequested: 0, checkIns: 0 };
  }
};

export const bumpAnalytics = async (field, by = 1) => {
  const current = await getAnalytics();
  const next = { ...current, [field]: (current[field] || 0) + by };
  await setItem(ANALYTICS_KEY, JSON.stringify(next));
  return next;
};

/** Clear local ManoSetu data. Optionally keep dark/light preference. */
export const clearAllUserData = async ({ keepTheme = false } = {}) => {
  const theme = keepTheme ? await getThemeMode() : null;
  await Promise.all(ALL_KEYS.map((key) => deleteItem(key)));
  if (keepTheme && theme) {
    await saveThemeMode(theme);
  }
};

export const clearSessionKeepProfilePrefs = async () => {
  await deleteItem(USER_ID_KEY);
};
