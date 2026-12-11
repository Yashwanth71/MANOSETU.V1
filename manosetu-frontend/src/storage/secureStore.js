// src/storage/secureStore.js
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const USER_ID_KEY = 'MANOSETU_ANON_USER_ID';
const SCREENED_KEY = 'MANOSETU_IS_SCREENED';
const ONBOARDED_KEY = 'MANOSETU_ONBOARDED';
const GOALS_KEY = 'MANOSETU_GOALS';
const MOOD_KEY = 'MANOSETU_TODAY_MOOD';
const NICKNAME_KEY = 'MANOSETU_NICKNAME';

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
  const payload = { mood, date: new Date().toISOString().slice(0, 10) };
  await setItem(MOOD_KEY, JSON.stringify(payload));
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

export const saveNickname = async (name) => {
  await setItem(NICKNAME_KEY, name);
};

export const getNickname = async () => getItem(NICKNAME_KEY);
