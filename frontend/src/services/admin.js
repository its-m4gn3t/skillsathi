import api from '@/utils/api';

const get = (url, config) => api.get(url, config).then((res) => res.data);

export const getStats = () => get('/admin/stats');
export const getUsers = (params) => get('/admin/users', { params });
export const createUser = (payload) => api.post('/admin/users', payload).then((res) => res.data);
export const getUserDetails = (id) => get(`/admin/users/${id}`);
export const updateUser = (id, payload) => api.patch(`/admin/users/${id}`, payload).then((res) => res.data);
export const deleteUser = (id) => api.delete(`/admin/users/${id}`).then((res) => res.data);
export const getSkills = (params) => get('/admin/skills', { params });
export const updateSkill = (id, payload) => api.patch(`/admin/skills/${id}`, payload).then((res) => res.data);
export const getBookings = (params) => get('/admin/bookings', { params });
export const getTransactions = (params) => get('/admin/transactions', { params });
export const getPayments = (params) => get('/admin/payments', { params });
export const adjustWallet = (userId, payload) => api.post(`/admin/wallets/${userId}/adjust`, payload).then((res) => res.data);
export const getSupportThreads = () => get('/admin/support/threads');
export const getSupportThread = (userId) => get(`/admin/support/threads/${userId}`);
export const sendSupportReply = (userId, content) => api.post(`/admin/support/threads/${userId}/messages`, { content }).then((res) => res.data);
export const loadSupportPoints = (userId, payload) => api.post(`/admin/support/threads/${userId}/points`, payload).then((res) => res.data);
export const getPlans = () => get('/admin/plans');
export const createPlan = (payload) => api.post('/admin/plans', payload).then((res) => res.data);
export const updatePlan = (id, payload) => api.put(`/admin/plans/${id}`, payload).then((res) => res.data);
export const getAuditLogs = (params) => get('/admin/audit-logs', { params });
export const getSettings = () => get('/admin/settings');
export const updateSettings = (payload) => api.put('/admin/settings', payload).then((res) => res.data);
