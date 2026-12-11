// src/services/authService.js
import { apiClient, isRemoteApiConfigured } from './apiClient';
import { saveUserId, saveSessionMode } from '../storage/secureStore';
import * as Application from 'expo-application';
import { Platform } from 'react-native';

async function resolveDeviceId() {
  try {
    if (Platform.OS === 'ios') {
      const id = await Application.getIosIdForVendorAsync();
      if (id) return id;
    } else if (Platform.OS === 'android') {
      const id = Application.getAndroidId();
      if (id) return id;
    }
  } catch {
    // Fallback below when hardware ID is unavailable (e.g. web or simulator)
  }
  return `MANOSETU-DEVICE-${Date.now()}`;
}

export const AuthService = {
  /**
   * Generates a stateless anonymous session and saves the UUID to the device.
   * Skips remote call instantly when EXPO_PUBLIC_API_URL is unset (local-first).
   */
  initializeAnonymousSession: async ({ timeoutMs = 3000 } = {}) => {
    if (!isRemoteApiConfigured()) {
      const err = new Error('Remote API not configured — using local guest session');
      console.warn('AuthService offline fallback:', err.message);
      throw err;
    }

    try {
      const deviceId = await resolveDeviceId();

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
        await saveUserId(response.user_id);
        await saveSessionMode('online');
        return response.user_id;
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
