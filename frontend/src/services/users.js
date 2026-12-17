import api from '@/utils/api';

export const updateMe = async (payload) => {
  const { data } = await api.patch('/users/me', payload);
  return data;
};

export const updateLocation = async ({ lat, lng, address }) => {
  const { data } = await api.patch('/users/me/location', { lat, lng, address });
  return data;
};

export const getContacts = async () => {
  const { data } = await api.get('/users/contacts');
  return data;
};

export const getUserProfile = async (id) => {
  const { data } = await api.get(`/users/${id}`);
  return data;
};
