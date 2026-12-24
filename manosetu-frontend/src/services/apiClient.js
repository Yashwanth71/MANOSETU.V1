// src/services/apiClient.js
import axios from 'axios';

// Set EXPO_PUBLIC_API_URL in .env when connecting to a running FastAPI backend.
const LOCAL_IP = '10.63.2.162';
const BASE_URL = process.env.EXPO_PUBLIC_API_URL || `http://${LOCAL_IP}:8000/api/v1/assess`;

export const apiClient = axios.create({
  baseURL: BASE_URL,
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
