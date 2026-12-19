const crypto = require('crypto');
const Payment = require('../models/Payment');
const { getPlatformSettings } = require('../utils/settings');
const { fulfillPayment } = require('./paymentController');
const {
  getClientBase,
  getApiBase,
  isEsewaConfigured,
  esewaFormUrl,
  buildEsewaFields,
  esewaStatus,
  parseEsewaCallbackData,
  isKhaltiConfigured,
  khaltiInitiate,
  khaltiLookup,
} = require('../utils/nepalPayments');

const respondError = (res, error) => {
  const statusCode = error.statusCode || 500;
  if (statusCode >= 500) console.error('Nepal payment error:', error);
  return res.status(statusCode).json({ message: error.message || 'Server error' });
};

const createError = (statusCode, message) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const parseAmount = async (raw) => {
  const amount = Number(raw);
  const settings = await getPlatformSettings();
  const minTopup = Number(settings.minTopupInr) || 0;
  if (!Number.isFinite(amount) || !Number.isInteger(amount) || amount < minTopup) {
    throw createError(400, `Enter a whole amount of at least NRS ${minTopup}`);
  }
  if (amount > 500000) {
    throw createError(400, 'Amount is too large for an online top-up');
  }
  const rate = Number(settings.pointsPerRupee) || 1;
  const points = Math.max(Math.round(amount * rate), 1);
  return { amount, points };
};

const getPaymentProviders = async (req, res) => {
  res.json({
    esewa: isEsewaConfigured(),
    khalti: isKhaltiConfigured(),
  });
};

const initiateEsewaPoints = async (req, res) => {
  try {
    if (!isEsewaConfigured()) {
      return res.status(503).json({ message: 'eSewa is not configured yet.' });
    }
    const { amount, points } = await parseAmount(req.body.amountInr);
    const transactionUuid = `SS-${crypto.randomUUID()}`;
    const totalAmount = Number(amount).toFixed(2);
    const apiBase = getApiBase(req);

    await Payment.create({
      user: req.user._id,
      purpose: 'points',
      amountInr: amount,
      points,
      provider: 'esewa',
      status: 'created',
      providerOrderId: transactionUuid,
      meta: { transactionUuid, esewaTotalAmount: totalAmount },
    });

    const fields = buildEsewaFields({
      amount,
      transactionUuid,
      successUrl: `${apiBase}/api/payments/esewa/callback`,
      failureUrl: `${apiBase}/api/payments/esewa/callback?failed=1`,
    });

    return res.status(201).json({
      provider: 'esewa',
      formUrl: esewaFormUrl(),
      fields,
    });
  } catch (error) {
    return respondError(res, error);
  }
};

const esewaCallback = async (req, res) => {
  const clientBase = getClientBase();
  const successRedirect = `${clientBase}/wallet?topup=success`;
  const failureRedirect = `${clientBase}/wallet?topup=failed`;
  try {
    if (req.query.failed) return res.redirect(failureRedirect);

    const data = parseEsewaCallbackData(req.query.data);
    if (!data || !data.transaction_uuid) return res.redirect(failureRedirect);

    const payment = await Payment.findOne({
      provider: 'esewa',
      providerOrderId: String(data.transaction_uuid),
    });
    if (!payment) return res.redirect(failureRedirect);
    if (payment.status === 'paid') return res.redirect(successRedirect);

    const productCode = process.env.ESEWA_PRODUCT_CODE;
    const expectedTotal = payment.meta?.esewaTotalAmount || Number(payment.amountInr).toFixed(2);
    if (
      String(data.total_amount) !== String(expectedTotal)
      || String(data.product_code) !== String(productCode)
    ) {
      payment.status = 'failed';
      await payment.save().catch(() => {});
      return res.redirect(failureRedirect);
    }

    // Never trust the redirect alone. Ask eSewa for the final status.
    const status = await esewaStatus({
      totalAmount: expectedTotal,
      transactionUuid: payment.providerOrderId,
      productCode,
    });

    if (
      !status
      || String(status.status).toUpperCase() !== 'COMPLETE'
      || String(status.total_amount) !== String(expectedTotal)
      || String(status.transaction_uuid) !== String(payment.providerOrderId)
    ) {
      payment.status = 'failed';
      await payment.save().catch(() => {});
      return res.redirect(failureRedirect);
    }

    payment.status = 'paid';
    payment.providerPaymentId = status.ref_id || data.transaction_code || payment.providerOrderId;
    payment.signatureVerified = true;
    await payment.save();

    try {
      await fulfillPayment(payment);
    } catch (error) {
      payment.status = 'created';
      await payment.save().catch(() => {});
      throw error;
    }

    return res.redirect(successRedirect);
  } catch (error) {
    console.error('eSewa callback failed:', error.message || error);
    return res.redirect(failureRedirect);
  }
};

const initiateKhaltiPoints = async (req, res) => {
  try {
    if (!isKhaltiConfigured()) {
      return res.status(503).json({ message: 'Khalti is not configured yet.' });
    }
    const { amount, points } = await parseAmount(req.body.amountInr);
    const amountPaisa = Math.round(amount * 100);
    const purchaseOrderId = `SS-${crypto.randomUUID()}`;
    const clientBase = getClientBase();
    const apiBase = getApiBase(req);

    const payment = await Payment.create({
      user: req.user._id,
      purpose: 'points',
      amountInr: amount,
      points,
      provider: 'khalti',
      status: 'created',
      providerOrderId: purchaseOrderId,
      meta: { amountPaisa, purchaseOrderId },
    });

    try {
      const initiated = await khaltiInitiate({
        amountPaisa,
        purchaseOrderId: String(payment._id),
        purchaseOrderName: `${points} Skillsathi points`,
        returnUrl: `${apiBase}/api/payments/khalti/callback`,
        websiteUrl: clientBase,
      });

      if (!initiated || !initiated.pidx || !initiated.payment_url) {
        throw createError(502, 'Khalti did not return a payment link');
      }

      payment.providerOrderId = initiated.pidx;
      payment.meta = { ...payment.meta, khaltiPidx: initiated.pidx };
      await payment.save();

      return res.status(201).json({
        provider: 'khalti',
        paymentUrl: initiated.payment_url,
      });
    } catch (error) {
      payment.status = 'failed';
      await payment.save().catch(() => {});
      throw error;
    }
  } catch (error) {
    return respondError(res, error);
  }
};

const khaltiCallback = async (req, res) => {
  const clientBase = getClientBase();
  const successRedirect = `${clientBase}/wallet?topup=success`;
  const failureRedirect = `${clientBase}/wallet?topup=failed`;
  try {
    const pidx = String(req.query.pidx || '').trim();
    if (!pidx) return res.redirect(failureRedirect);

    const payment = await Payment.findOne({
      provider: 'khalti',
      providerOrderId: pidx,
    });
    if (!payment) return res.redirect(failureRedirect);
    if (payment.status === 'paid') return res.redirect(successRedirect);

    const lookup = await khaltiLookup(pidx);
    const expectedPaisa = Number(payment.meta?.amountPaisa || Math.round(Number(payment.amountInr) * 100));
    const isCompleted = lookup
      && lookup.status === 'Completed'
      && !lookup.refunded
      && Number(lookup.total_amount) === expectedPaisa
      && String(lookup.pidx) === pidx;

    if (!isCompleted) {
      if (lookup && ['Canceled', 'Expired', 'User canceled'].includes(lookup.status)) {
        payment.status = 'failed';
        await payment.save().catch(() => {});
      }
      return res.redirect(failureRedirect);
    }

    payment.status = 'paid';
    payment.providerPaymentId = lookup.transaction_id || pidx;
    payment.signatureVerified = true;
    await payment.save();

    try {
      await fulfillPayment(payment);
    } catch (error) {
      payment.status = 'created';
      await payment.save().catch(() => {});
      throw error;
    }

    return res.redirect(successRedirect);
  } catch (error) {
    console.error('Khalti callback failed:', error.message || error);
    return res.redirect(failureRedirect);
  }
};

module.exports = {
  getPaymentProviders,
  initiateEsewaPoints,
  esewaCallback,
  initiateKhaltiPoints,
  khaltiCallback,
};
