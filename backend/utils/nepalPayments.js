const crypto = require('crypto');

const trimSlash = (value) => String(value || '').replace(/\/+$/, '');

const getClientBase = () => {
  const raw = process.env.CLIENT_URL || 'http://localhost:5173';
  const first = raw.split(',').map((s) => s.trim()).filter(Boolean)[0];
  return trimSlash(first || 'http://localhost:5173');
};

const getApiBase = (req) => {
  if (!req) return '';
  return `${req.protocol}://${req.get('host')}`;
};

// ---------- eSewa ePay v2 ----------

const esewaBaseUrl = () => trimSlash(process.env.ESEWA_BASE_URL || 'https://rc-epay.esewa.com.np');
const esewaFormUrl = () => `${esewaBaseUrl()}/api/epay/main/v2/form`;

const isEsewaConfigured = () => Boolean(
  process.env.ESEWA_PRODUCT_CODE && process.env.ESEWA_SECRET_KEY
);

const esewaSignature = ({ totalAmount, transactionUuid, productCode }) => {
  const secret = process.env.ESEWA_SECRET_KEY || '';
  const message = `total_amount=${totalAmount},transaction_uuid=${transactionUuid},product_code=${productCode}`;
  return crypto.createHmac('sha256', secret).update(message).digest('base64');
};

const buildEsewaFields = ({
  amount,
  transactionUuid,
  successUrl,
  failureUrl,
}) => {
  const productCode = process.env.ESEWA_PRODUCT_CODE;
  const totalAmount = Number(amount).toFixed(2);
  const signature = esewaSignature({ totalAmount, transactionUuid, productCode });
  return {
    amount: totalAmount,
    tax_amount: '0',
    total_amount: totalAmount,
    transaction_uuid: transactionUuid,
    product_code: productCode,
    product_service_charge: '0',
    product_delivery_charge: '0',
    success_url: successUrl,
    failure_url: failureUrl,
    signed_field_names: 'total_amount,transaction_uuid,product_code',
    signature,
  };
};

const esewaStatus = async ({ totalAmount, transactionUuid, productCode }) => {
  const params = new URLSearchParams({
    product_code: productCode,
    total_amount: String(totalAmount),
    transaction_uuid: String(transactionUuid),
  });
  const response = await fetch(`${esewaBaseUrl()}/api/epay/transaction/status/?${params.toString()}`);
  if (!response.ok) {
    throw new Error(`eSewa status check failed (${response.status})`);
  }
  return response.json();
};

const parseEsewaCallbackData = (encoded) => {
  if (!encoded) return null;
  try {
    const decoded = Buffer.from(String(encoded), 'base64').toString('utf8');
    const data = JSON.parse(decoded);
    return data && typeof data === 'object' ? data : null;
  } catch {
    return null;
  }
};

// ---------- Khalti ePayment v2 ----------

const khaltiBaseUrl = () => trimSlash(process.env.KHALTI_BASE_URL || 'https://dev.khalti.com/api/v2');

const isKhaltiConfigured = () => Boolean(process.env.KHALTI_SECRET_KEY);

const khaltiRequest = async (path, body) => {
  const response = await fetch(`${khaltiBaseUrl()}${path}`, {
    method: 'POST',
    headers: {
      Authorization: `key ${process.env.KHALTI_SECRET_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const detail = (data && (data.detail || data.message || data.error_key)) || `Khalti request failed (${response.status})`;
    throw new Error(typeof detail === 'string' ? detail : JSON.stringify(detail));
  }
  return data;
};

const khaltiInitiate = async ({
  amountPaisa,
  purchaseOrderId,
  purchaseOrderName,
  returnUrl,
  websiteUrl,
}) => khaltiRequest('/epayment/initiate/', {
  return_url: returnUrl,
  website_url: websiteUrl,
  amount: amountPaisa,
  purchase_order_id: purchaseOrderId,
  purchase_order_name: purchaseOrderName || 'Skillsathi points',
});

const khaltiLookup = async (pidx) => khaltiRequest('/epayment/lookup/', { pidx });

module.exports = {
  getClientBase,
  getApiBase,
  isEsewaConfigured,
  esewaBaseUrl,
  esewaFormUrl,
  esewaSignature,
  buildEsewaFields,
  esewaStatus,
  parseEsewaCallbackData,
  isKhaltiConfigured,
  khaltiBaseUrl,
  khaltiInitiate,
  khaltiLookup,
};
