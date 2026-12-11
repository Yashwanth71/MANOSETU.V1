// src/services/apiClient.js
import axios from 'axios';

/**
 * Remote API is opt-in via EXPO_PUBLIC_API_URL.
 * Without it we stay local-first and skip boot-time auth timeouts against a
 * dead LAN address (previously hardcoded 10.63.2.162).
 */
export const REMOTE_API_URL = (process.env.EXPO_PUBLIC_API_URL || '').trim();
export const isRemoteApiConfigured = () => REMOTE_API_URL.length > 0;

export const apiClient = axios.create({
  baseURL: REMOTE_API_URL || 'http://127.0.0.1:9/api/v1/assess',
  timeout: 8000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// GLOBAL RESPONSE INTERCEPTOR
apiClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const isSilent = !!error?.config?._silent;
    if (!isSilent) {
      if (!error.response) {
        // Use warn instead of error so expected offline/local-first fallbacks
        // do not trigger a blocking red LogBox overlay in Expo Go.
        console.warn('Network unavailable — continuing in local-first mode.', error?.message);
      } else {
        console.warn(`API Error [${error.response.status}]:`, error.response.data);
      }
    }
    return Promise.reject(error);
  }
);
