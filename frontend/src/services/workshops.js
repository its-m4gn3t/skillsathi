import api from '@/utils/api';

export const listWorkshops = async (params = {}) => {
  const { data } = await api.get('/workshops', { params });
  return data;
};

export const getMyWorkshops = async () => {
  const { data } = await api.get('/workshops/my');
  return data;
};

export const getWorkshop = async (id) => {
  const { data } = await api.get(`/workshops/${id}`);
  return data;
};

export const createWorkshop = async (payload) => {
  const { data } = await api.post('/workshops', payload);
  return data;
};

export const updateWorkshop = async (id, payload) => {
  const { data } = await api.put(`/workshops/${id}`, payload);
  return data;
};

export const removeWorkshop = async (id) => {
  const { data } = await api.delete(`/workshops/${id}`);
  return data;
};

export const joinWorkshop = async (id) => {
  const { data } = await api.post(`/workshops/${id}/join`);
  return data;
};

export const leaveWorkshop = async (id) => {
  const { data } = await api.post(`/workshops/${id}/leave`);
  return data;
};
