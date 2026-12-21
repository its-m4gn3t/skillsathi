import api from '@/utils/api';

export const checkin = (minutes = 0) => api.post('/attendance/checkin', { minutes }).then((r) => r.data);
export const getStreak = () => api.get('/attendance/streak').then((r) => r.data);
export const getCalendar = (month) => api.get('/attendance/calendar', { params: { month } }).then((r) => r.data);
