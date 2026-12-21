const mongoose = require('mongoose');
const Payment = require('../models/Payment');
const Booking = require('../models/Booking');
const Plan = require('../models/Plan');
const Subscription = require('../models/Subscription');
const { getPlatformSettings } = require('../utils/settings');
const {
  createRazorpayOrder,
  verifyRazorpaySignature,
  verifyWebhookSignature,
} = require('../utils/payments');
const { creditWallet, getOrCreateWallet } = require('../utils/wallet');

const respondError = (res, error) => {
  const statusCode = error.statusCode || 500;
  if (statusCode >= 500) console.error('Payment error:', error);
  const body = { message: error.message || 'Server error' };
  if (typeof error.code === 'string') body.code = error.code;
  return res.status(statusCode).json(body);
};

const createError = (statusCode, message) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const parseIntegerAmount = (value) => {
  if (value === undefined || value === null || value === '') return null;
  const amount = Number(value);
  return Number.isInteger(amount) ? amount : null;
};

const computePoints = (amountInr, pointsPerRupee) => {
  const rate = Number(pointsPerRupee) || 1;
  return Math.max(Math.round(Number(amountInr) * rate), 1);
};

const computeExpiry = (billingInterval, from = new Date()) => {
  const expiresAt = new Date(from);
  if (billingInterval === 'yearly') {
    expiresAt.setFullYear(expiresAt.getFullYear() + 1);
  } else {
    expiresAt.setMonth(expiresAt.getMonth() + 1);
  }
  return expiresAt;
};

const createPointsOrder = async (req, res) => {
  try {
    const amountInr = parseIntegerAmount(req.body.amountInr);
    const settings = await getPlatformSettings();
    const minTopupInr = Number(settings.minTopupInr) || 0;

    if (amountInr === null || amountInr < minTopupInr) {
      return res.status(400).json({
        message: `Minimum top-up amount is NRS ${minTopupInr}`,
      });
    }

    const points = computePoints(amountInr, settings.pointsPerRupee);
    const order = await createRazorpayOrder({
      amountInr,
      receipt: `points_${req.user._id}`,
      notes: { purpose: 'points', userId: String(req.user._id) },
    });

    await Payment.create({
      user: req.user._id,
      purpose: 'points',
      amountInr,
      points,
      status: 'created',
      providerOrderId: order.orderId,
      meta: { receipt: `points_${req.user._id}` },
    });

    res.status(201).json({
      order: {
        ...order,
        amountInr,
        points,
      },
    });
  } catch (error) {
    respondError(res, error);
  }
};

const createBookingOrder = async (req, res) => {
  try {
    const { bookingId } = req.body;

    if (!bookingId || !mongoose.isValidObjectId(bookingId)) {
      return res.status(400).json({ message: 'Valid bookingId is required' });
    }

    const booking = await Booking.findById(bookingId);
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }
    if (String(booking.shishya) !== String(req.user._id)) {
      return res.status(403).json({ message: 'You are not allowed to pay for this booking' });
    }
    if (booking.status !== 'Pending') {
      return res.status(400).json({
        message: `Booking is not payable in its current status (${booking.status})`,
      });
    }

    const amountInr = Number(booking.totalAmount);
    if (!Number.isFinite(amountInr) || amountInr <= 0) {
      return res.status(400).json({ message: 'Booking has no payable amount' });
    }

    const order = await createRazorpayOrder({
      amountInr,
      receipt: `booking_${booking._id}`,
      notes: {
        purpose: 'booking',
        bookingId: String(booking._id),
        userId: String(req.user._id),
      },
    });

    await Payment.create({
      user: req.user._id,
      purpose: 'booking',
      amountInr,
      status: 'created',
      providerOrderId: order.orderId,
      meta: { bookingId: booking._id },
    });

    await Booking.updateOne(
      { _id: booking._id },
      { $set: { 'paymentDetails.razorpayOrderId': order.orderId } }
    );

    res.status(201).json({
      order: {
        ...order,
        amountInr,
      },
    });
  } catch (error) {
    respondError(res, error);
  }
};

const createSubscriptionOrder = async (req, res) => {
  try {
    const { planCode, billingInterval } = req.body;

    if (!planCode) {
      return res.status(400).json({ message: 'planCode is required' });
    }
    if (!['monthly', 'yearly'].includes(billingInterval)) {
      return res.status(400).json({ message: 'billingInterval must be monthly or yearly' });
    }

    const plan = await Plan.findOne({ code: String(planCode), active: true });
    if (!plan) {
      return res.status(404).json({ message: 'Plan not found' });
    }

    const amountInr = Number(
      billingInterval === 'yearly' ? plan.priceYearly : plan.priceMonthly
    );
    if (!Number.isFinite(amountInr) || amountInr <= 0) {
      return res.status(400).json({ message: 'This plan does not require a payment' });
    }

    const order = await createRazorpayOrder({
      amountInr,
      receipt: `sub_${plan.code}`,
      notes: {
        purpose: 'subscription',
        planCode: plan.code,
        billingInterval,
        userId: String(req.user._id),
      },
    });

    await Payment.create({
      user: req.user._id,
      purpose: 'subscription',
      amountInr,
      planCode: plan.code,
      billingInterval,
      status: 'created',
      providerOrderId: order.orderId,
      meta: { planCode: plan.code, billingInterval },
    });

    res.status(201).json({
      order: {
        ...order,
        amountInr,
        planCode: plan.code,
        billingInterval,
      },
    });
  } catch (error) {
    respondError(res, error);
  }
};

const confirmBookingPayment = async (payment) => {
  const bookingId = payment.meta && payment.meta.bookingId;
  if (!bookingId) {
    throw createError(400, 'Booking reference missing for payment');
  }

  const booking = await Booking.findOne({ _id: bookingId, shishya: payment.user });
  if (!booking) {
    throw createError(404, 'Booking not found for this payment');
  }

  if (booking.status === 'Confirmed' && booking.paymentDetails
    && booking.paymentDetails.paymentStatus === 'Paid') {
    return booking;
  }

  const update = {
    $set: {
      'paymentDetails.paymentStatus': 'Paid',
      status: 'Confirmed',
    },
    $push: {
      statusHistory: {
        status: 'Confirmed',
        at: new Date(),
        by: payment.user,
      },
    },
  };
  if (payment.providerPaymentId) {
    update.$set['paymentDetails.razorpayPaymentId'] = payment.providerPaymentId;
  }

  const updatedBooking = await Booking.findOneAndUpdate(
    { _id: booking._id, shishya: payment.user },
    update,
    { new: true }
  );

  if (!updatedBooking) {
    throw createError(404, 'Booking not found for this payment');
  }
  return updatedBooking;
};

const activateSubscription = async (payment) => {
  const plan = await Plan.findOne({ code: payment.planCode });
  if (!plan) {
    throw createError(404, 'Plan not found for this payment');
  }

  // Idempotency: never activate the same paid payment twice.
  const existing = await Subscription.findOne({ paymentId: payment._id });
  if (existing && existing.status === 'active' && existing.expiresAt > new Date()) {
    return {
      subscription: existing,
      plan,
      wallet: await getOrCreateWallet(payment.user),
    };
  }

  const now = new Date();
  const expiresAt = computeExpiry(payment.billingInterval, now);

  await Subscription.updateMany(
    { user: payment.user, status: 'active' },
    { $set: { status: 'cancelled' } }
  );

  const subscription = await Subscription.create({
    user: payment.user,
    planCode: payment.planCode,
    status: 'active',
    billingInterval: payment.billingInterval,
    startedAt: now,
    expiresAt,
    paymentId: payment._id,
  });

  try {
    const { logAudit } = require('../utils/audit');
    await logAudit({
      actor: payment.user,
      action: 'subscription.activated',
      targetType: 'Subscription',
      targetId: subscription._id,
      meta: { planCode: payment.planCode, billingInterval: payment.billingInterval, paymentId: String(payment._id) },
    });
  } catch (auditError) {
    console.error('Subscription audit failed:', auditError.message);
  }

  const result = { subscription, plan };

  const includedPoints = Number(plan.includedPoints) || 0;
  if (includedPoints > 0) {
    const credited = await creditWallet({
      userId: payment.user,
      points: includedPoints,
      type: 'plan_bonus',
      description: `${plan.name} plan bonus`,
      refType: 'Subscription',
      refId: subscription._id,
      idempotencyKey: `sub:${payment._id}`,
    });
    result.wallet = credited.wallet;
  } else {
    result.wallet = await getOrCreateWallet(payment.user);
  }

  return result;
};

const fulfillPayment = async (payment) => {
  const result = { payment };

  if (payment.purpose === 'points') {
    let points = Number(payment.points);
    if (!Number.isInteger(points) || points <= 0) {
      const settings = await getPlatformSettings();
      points = computePoints(payment.amountInr, settings.pointsPerRupee);
    }
    const credited = await creditWallet({
      userId: payment.user,
      points,
      type: 'topup',
      description: `Points top-up NRS ${payment.amountInr}`,
      refType: 'Payment',
      refId: payment._id,
      idempotencyKey: `payment:${payment._id}`,
    });
    result.wallet = credited.wallet;
  } else if (payment.purpose === 'booking') {
    result.booking = await confirmBookingPayment(payment);
  } else if (payment.purpose === 'subscription') {
    const subscriptionResult = await activateSubscription(payment);
    result.subscription = subscriptionResult.subscription;
    result.plan = subscriptionResult.plan;
    result.wallet = subscriptionResult.wallet;
  }

  return result;
};

const buildPaidResponse = async (payment) => {
  const response = { payment };

  if (payment.purpose === 'points') {
    response.wallet = await getOrCreateWallet(payment.user);
  } else if (payment.purpose === 'booking') {
    const bookingId = payment.meta && payment.meta.bookingId;
    if (bookingId) {
      response.booking = await Booking.findById(bookingId);
    }
  } else if (payment.purpose === 'subscription') {
    response.subscription = await Subscription.findOne({ paymentId: payment._id })
      || await Subscription.findOne({
        user: payment.user,
        planCode: payment.planCode,
        status: 'active',
      }).sort({ createdAt: -1 });
    if (payment.planCode) {
      response.plan = await Plan.findOne({ code: payment.planCode });
    }
    response.wallet = await getOrCreateWallet(payment.user);
  }

  return response;
};

const verifyPayment = async (req, res) => {
  try {
    const { orderId, paymentId, signature } = req.body;

    if (!orderId || !paymentId) {
      return res.status(400).json({ message: 'orderId and paymentId are required' });
    }

    const payment = await Payment.findOne({
      providerOrderId: orderId,
      user: req.user._id,
    });

    if (!payment) {
      return res.status(404).json({ message: 'Payment not found' });
    }

    if (payment.status === 'paid') {
      return res.json(await buildPaidResponse(payment));
    }

    const isValid = verifyRazorpaySignature({ orderId, paymentId, signature });
    if (!isValid) {
      payment.status = 'failed';
      await payment.save();
      return res.status(400).json({ message: 'Payment verification failed' });
    }

    payment.status = 'paid';
    payment.providerPaymentId = paymentId;
    payment.signatureVerified = true;
    await payment.save();

    try {
      const result = await fulfillPayment(payment);
      return res.json(result);
    } catch (error) {
      payment.status = 'created';
      await payment.save().catch(() => {});
      throw error;
    }
  } catch (error) {
    respondError(res, error);
  }
};

const parseWebhookEvent = (req) => {
  if (Buffer.isBuffer(req.body)) {
    return JSON.parse(req.body.toString('utf8') || '{}');
  }
  if (typeof req.body === 'string') {
    return JSON.parse(req.body || '{}');
  }
  if (req.body && typeof req.body === 'object') {
    return req.body;
  }
  if (Buffer.isBuffer(req.rawBody)) {
    return JSON.parse(req.rawBody.toString('utf8') || '{}');
  }
  return {};
};

const webhookHandler = async (req, res) => {
  try {
    const signature = req.headers['x-razorpay-signature'];
    const rawBody = req.rawBody || (Buffer.isBuffer(req.body) ? req.body : undefined);
    const signaturePayload = rawBody !== undefined ? rawBody : req.body;

    if (!verifyWebhookSignature(signaturePayload, signature)) {
      return res.status(400).json({ message: 'Invalid webhook signature' });
    }

    const event = parseWebhookEvent(req);
    if (!['payment.captured', 'order.paid'].includes(event.event)) {
      return res.json({ received: true });
    }

    const paymentEntity = event.payload && event.payload.payment && event.payload.payment.entity;
    const orderEntity = event.payload && event.payload.order && event.payload.order.entity;
    const orderId = (paymentEntity && paymentEntity.order_id)
      || (orderEntity && orderEntity.id);
    const providerPaymentId = paymentEntity && paymentEntity.id;

    if (!orderId) {
      return res.json({ received: true });
    }

    const payment = await Payment.findOne({ providerOrderId: orderId });
    if (!payment || payment.status === 'paid') {
      return res.json({ received: true });
    }

    payment.status = 'paid';
    if (providerPaymentId) payment.providerPaymentId = providerPaymentId;
    payment.signatureVerified = true;
    await payment.save();

    try {
      await fulfillPayment(payment);
    } catch (error) {
      payment.status = 'created';
      await payment.save().catch(() => {});
      throw error;
    }

    return res.json({ received: true });
  } catch (error) {
    console.error('Razorpay webhook processing failed:', error);
    return res.status(500).json({ message: 'Webhook processing failed' });
  }
};

module.exports = {
  fulfillPayment,
  createPointsOrder,
  createBookingOrder,
  createSubscriptionOrder,
  verifyPayment,
  webhookHandler,
};
