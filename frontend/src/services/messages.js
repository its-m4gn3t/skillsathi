import api from '@/utils/api';

export const getThreads = async () => {
  const { data } = await api.get('/messages/threads');
  return data;
};

export const getMessages = async (userId, { before, limit = 30 } = {}) => {
  const params = { limit };
  if (before) params.before = before;
  const { data } = await api.get(`/messages/${userId}`, { params });
  return data;
};

export const markRead = async (userId) => {
  const { data } = await api.post(`/messages/${userId}/read`);
  return data;
};

export const sendMessageRest = async (userId, content) => {
  const { data } = await api.post(`/messages/${userId}`, { content });
  return data;
};
