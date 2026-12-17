import api from '@/utils/api';

export const getQuote = async ({ skillId, durationMinutes = 60 }) => {
  const { data } = await api.post('/bookings/quote', { skillId, durationMinutes });
  return data;
};

export const createBooking = async (payload) => {
  const { data } = await api.post('/bookings', payload);
  return data;
};

export const getMyBookings = async () => {
  const { data } = await api.get('/bookings');
  return data;
};

export const getGuruBookings = async () => {
  const { data } = await api.get('/bookings/guru');
  return data;
};

export const cancelBooking = async (id, reason = '') => {
  const { data } = await api.patch(`/bookings/${id}/cancel`, { reason });
  return data;
};

export const updateBookingStatus = async (id, status) => {
  const { data } = await api.patch(`/bookings/${id}/status`, { status });
  return data;
};

export const payForBooking = async (bookingId) => {
  const { data } = await api.post('/payments/booking/order', { bookingId });
  return data;
};

export const verifyPayment = async (payload) => {
  const { data } = await api.post('/payments/verify', payload);
  return data;
};
