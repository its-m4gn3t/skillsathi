import api from '@/utils/api';

export const getPlans = async () => {
  const { data } = await api.get('/billing/plans');
  return data;
};

export const getBillingMe = async () => {
  const { data } = await api.get('/billing/me');
  return data;
};

export const getWallet = async () => {
  const { data } = await api.get('/wallet');
  return data;
};

export const getWalletTransactions = async ({ page = 1, limit = 20 } = {}) => {
  const { data } = await api.get('/wallet/transactions', { params: { page, limit } });
  return data;
};

export const createPointsOrder = async (amountInr) => {
  const { data } = await api.post('/payments/points/order', { amountInr });
  return data;
};

export const createSubscriptionOrder = async (planCode, billingInterval) => {
  const { data } = await api.post('/payments/subscription/order', {
    planCode,
    billingInterval,
  });
  return data;
};

export const verifyPayment = async (payload) => {
  const { data } = await api.post('/payments/verify', payload);
  return data;
};

export const getPaymentProviders = async () => {
  const { data } = await api.get('/payments/providers');
  return data;
};

export const initiateEsewaPoints = async (amountInr) => {
  const { data } = await api.post('/payments/esewa/initiate', { amountInr });
  return data;
};

export const initiateKhaltiPoints = async (amountInr) => {
  const { data } = await api.post('/payments/khalti/initiate', { amountInr });
  return data;
};
