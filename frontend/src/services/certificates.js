import api from '@/utils/api';

export const verifyCertificate = async (hash) => {
  const { data } = await api.get(`/certificates/verify/${encodeURIComponent(hash)}`);
  return data;
};

export const getMyCertificates = async () => {
  const { data } = await api.get('/certificates/mine');
  return data;
};

export const downloadCertificate = async (id) => {
  const { data } = await api.get(`/certificates/${encodeURIComponent(id)}/download`);
  return data;
};

export const previewCertificate = async (id) => {
  const { data } = await api.get(`/certificates/${encodeURIComponent(id)}/preview`);
  return data;
};
