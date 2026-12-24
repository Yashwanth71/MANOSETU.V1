import { apiClient } from './apiClient';

/**
 * Manas AI chat service — wired for backend when /chat endpoints are available.
 * ChatScreen currently uses a local reflective fallback for offline UX.
 */
export const ChatService = {
  sendMessage: async ({ userId, message, sessionId }) => {
    return apiClient.post('/chat/message', {
      user_id: userId,
      message,
      session_id: sessionId,
    });
  },
};
