import api from '@/utils/api';

export const listJobs = async ({ q = '', skill = '' } = {}) => {
  const { data } = await api.get('/jobs', { params: { q: q || undefined, skill: skill || undefined } });
  return data;
};

export const getJob = async (id) => {
  const { data } = await api.get(`/jobs/${id}`);
  return data;
};

export const createJob = async (payload) => {
  const { data } = await api.post('/jobs', payload);
  return data;
};

export const closeJob = async (id) => {
  const { data } = await api.patch(`/jobs/${id}/close`);
  return data;
};

export const applyToJob = async (id, note = '') => {
  const { data } = await api.post(`/jobs/${id}/apply`, { note });
  return data;
};

export const getJobApplicants = async (id) => {
  const { data } = await api.get(`/jobs/${id}/applicants`);
  return data;
};

export const getMyApplications = async () => {
  const { data } = await api.get('/jobs/applications/mine');
  return data;
};
