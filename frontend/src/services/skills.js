import api from '@/utils/api';

export const searchSkills = async (params = {}) => {
  const { data } = await api.get('/skills', { params });
  return data;
};

export const getNearbySkills = async (params = {}) => {
  const { data } = await api.get('/skills/nearby', { params });
  return data;
};

export const getSuggestions = async (q) => {
  const { data } = await api.get('/skills/suggestions', { params: { q } });
  return data;
};

export const getSkill = async (id) => {
  const { data } = await api.get(`/skills/${id}`);
  return data;
};

export const getMySkills = async () => {
  const { data } = await api.get('/skills/my-skills');
  return data;
};

export const createSkill = async (formData) => {
  const { data } = await api.post('/skills', formData);
  return data;
};

export const updateSkill = async (id, formData) => {
  const { data } = await api.put(`/skills/${id}`, formData);
  return data;
};

export const deleteSkill = async (id) => {
  const { data } = await api.delete(`/skills/${id}`);
  return data;
};

export const getGuruProfile = async (id) => {
  const { data } = await api.get(`/users/${id}`);
  return data;
};
