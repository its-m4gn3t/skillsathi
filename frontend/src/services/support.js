import api from '@/utils/api';

export const getSupportChat = async () => {
  const { data } = await api.get('/support/chat');
  return data;
};

export const sendSupportMessage = async (content) => {
  const { data } = await api.post('/support/chat', { content });
  return data;
};
