import apiClient from './api';

const sessionKey = 'damascus_analytics_session';
const getSessionId = () => {
  const existing = localStorage.getItem(sessionKey);
  if (existing) return existing;
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  localStorage.setItem(sessionKey, id);
  return id;
};

export const trackEvent = (eventName: string, path: string, metadata: Record<string, string | number | boolean> = {}) => {
  void apiClient.post('/analytics/events', { eventName, path, sessionId: getSessionId(), metadata }).catch(() => {
    // Analytics must never interrupt the visitor experience.
  });
};
