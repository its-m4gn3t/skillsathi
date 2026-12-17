const crypto = require('crypto');
const Razorpay = require('razorpay');

let razorpayInstance = null;

const isRazorpayConfigured = () => Boolean(
  process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET
);

const isMockPaymentsAllowed = () => !isRazorpayConfigured() && (
  process.env.NODE_ENV !== 'production' || process.env.ALLOW_MOCK_PAYMENTS === 'true'
);

const getRazorpay = () => {
  if (!isRazorpayConfigured()) return null;
  if (!razorpayInstance) {
    razorpayInstance = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET,
    });
  }
  return razorpayInstance;
};

const createError = (statusCode, message) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const safeCompare = (expected, received) => {
  const expectedBuffer = Buffer.from(String(expected));
  const receivedBuffer = Buffer.from(String(received));
  if (expectedBuffer.length !== receivedBuffer.length) return false;
  return crypto.timingSafeEqual(expectedBuffer, receivedBuffer);
};

const createRazorpayOrder = async ({ amountInr, receipt, notes }) => {
  const amount = Math.round(Number(amountInr) * 100);
  if (!Number.isFinite(amount) || amount <= 0) {
    throw createError(400, 'Invalid order amount');
  }

  const keyId = process.env.RAZORPAY_KEY_ID;

  if (!isRazorpayConfigured()) {
    if (!isMockPaymentsAllowed()) {
      throw createError(503, 'Razorpay is not configured');
    }
    return {
      orderId: `mock_order_${Date.now()}_${crypto.randomBytes(6).toString('hex')}`,
      amount,
      currency: 'INR',
      keyId: 'rzp_test_mock',
      mock: true,
    };
  }

  const instance = getRazorpay();
  const order = await instance.orders.create({
    amount,
    currency: 'INR',
    receipt: receipt ? String(receipt).slice(0, 40) : undefined,
    notes: notes || undefined,
  });

  return {
    orderId: order.id,
    amount: order.amount,
    currency: order.currency || 'INR',
    keyId,
    mock: false,
  };
};

const isMockOrderId = (orderId) => typeof orderId === 'string' && orderId.startsWith('mock_order_');

const verifyRazorpaySignature = ({ orderId, paymentId, signature }) => {
  if (!orderId || !paymentId) return false;

  if (isMockOrderId(orderId)) {
    if (!isMockPaymentsAllowed()) return false;
    const normalizedSignature = signature == null ? '' : String(signature);
    return Boolean(paymentId) && ['mock_signature', 'mock', ''].includes(normalizedSignature);
  }

  if (!isRazorpayConfigured() || !signature) return false;

  const expectedSignature = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');

  return safeCompare(expectedSignature, signature);
};

const verifyWebhookSignature = (rawBody, signature) => {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) {
    return process.env.NODE_ENV !== 'production';
  }
  if (rawBody === undefined || rawBody === null || !signature) return false;

  const body = Buffer.isBuffer(rawBody)
    ? rawBody
    : Buffer.from(typeof rawBody === 'string' ? rawBody : JSON.stringify(rawBody));

  const expectedSignature = crypto
    .createHmac('sha256', secret)
    .update(body)
    .digest('hex');

  return safeCompare(expectedSignature, signature);
};

module.exports = {
  isRazorpayConfigured,
  getRazorpay,
  createRazorpayOrder,
  verifyRazorpaySignature,
  verifyWebhookSignature,
};
