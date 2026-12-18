import api from '@/utils/api';

export const getFreeClasses = () => api.get('/community/free-classes').then((res) => res.data);
export const createFreeClass = (payload) => api.post('/community/free-classes', payload).then((res) => res.data);
export const joinFreeClass = (id) => api.post(`/community/free-classes/${id}/join`).then((res) => res.data);

export const getQaSubmissions = (params) => api.get('/community/qa', { params }).then((res) => res.data);
export const createQaSubmission = (payload) => api.post('/community/qa', payload).then((res) => res.data);

export const getChallenges = () => api.get('/community/challenges').then((res) => res.data);
export const createChallenge = (payload) => api.post('/community/challenges', payload).then((res) => res.data);

export const getShowcase = () => api.get('/community/showcase').then((res) => res.data);
export const createShowcase = (payload) => api.post('/community/showcase', payload).then((res) => res.data);
export const likeShowcase = (id) => api.post(`/community/showcase/${id}/like`).then((res) => res.data);
export const commentShowcase = (id, content) => api.post(`/community/showcase/${id}/comments`, { content }).then((res) => res.data);

export const getFriends = () => api.get('/community/friends').then((res) => res.data);
export const requestFriend = (to) => api.post('/community/friends/request', { to }).then((res) => res.data);
export const respondFriend = (requestId, action) => api.post('/community/friends/respond', { requestId, action }).then((res) => res.data);

export const getGroups = () => api.get('/community/groups').then((res) => res.data);
export const createGroup = (payload) => api.post('/community/groups', payload).then((res) => res.data);
export const joinGroup = (id) => api.post(`/community/groups/${id}/join`).then((res) => res.data);
export const moderateGroup = (id, payload) => api.post(`/community/groups/${id}/moderation`, payload).then((res) => res.data);
