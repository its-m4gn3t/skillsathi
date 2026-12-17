import api from '@/utils/api';

export const getIceServers = async () => {
  const { data } = await api.get('/calls/ice-servers');
  return data;
};

export const getCallHistory = async (bookingId) => {
  const { data } = await api.get('/calls/history', { params: bookingId ? { bookingId } : {} });
  return data;
};

export const getCall = async (id) => {
  const { data } = await api.get(`/calls/${id}`);
  return data;
};
