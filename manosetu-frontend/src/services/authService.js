// src/services/authService.js
import { apiClient, isRemoteApiConfigured } from './apiClient';
import {
  saveUserId,
  saveSessionMode,
  getUserId,
  getDeviceId,
  saveDeviceId,
} from '../storage/secureStore';
import * as Application from 'expo-application';
import { Platform } from 'react-native';

function fallbackDeviceId() {
  return `MANOSETU-DEVICE-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
}

async function resolveDeviceId() {
  const stored = await getDeviceId();
  if (stored) return stored;

  let resolved = null;
  try {
    if (Platform.OS === 'ios') {
      resolved = await Application.getIosIdForVendorAsync();
    } else if (Platform.OS === 'android') {
      resolved = Application.getAndroidId();
    }
  } catch {
    // Fallback below when hardware ID is unavailable (e.g. web or simulator)
  }

  const deviceId = resolved || fallbackDeviceId();
  await saveDeviceId(deviceId);
  return deviceId;
}

export const AuthService = {
  /**
   * Generates a stateless anonymous session and saves the UUID to the device.
   * Skips remote call instantly when EXPO_PUBLIC_API_URL is unset (local-first).
   * Reuses a persisted device id and keeps an existing non-guest user id.
   */
  initializeAnonymousSession: async ({ timeoutMs = 3000 } = {}) => {
    if (!isRemoteApiConfigured()) {
      const err = new Error('Remote API not configured — using local guest session');
      console.warn('AuthService offline fallback:', err.message);
      throw err;
    }

    try {
      const deviceId = await resolveDeviceId();
      const existingUserId = await getUserId();

      const response = await apiClient.post(
        '/auth/anonymous',
        {
          device_id_raw: deviceId,
          org_code: 'DEFAULT',
        },
        {
          timeout: timeoutMs,
          _silent: true,
        }
      );

      if (response?.status === 'success' && response?.user_id) {
        const keepExisting =
          Boolean(existingUserId) && !String(existingUserId).startsWith('guest-');
        const nextId = keepExisting ? existingUserId : response.user_id;
        if (!keepExisting) {
          await saveUserId(nextId);
        }
        await saveSessionMode('online');
        return nextId;
      }

      throw new Error('Invalid response from auth server');
    } catch (error) {
      // Non-fatal warning so Expo Go does not pop a full-screen LogBox error
      // when falling back to local guest mode.
      console.warn('AuthService offline fallback:', error?.message || 'Unable to reach server');
      throw error;
    }
  },
};
