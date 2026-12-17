import React, { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Loader2 } from 'lucide-react';

const SCRIPT_ID = 'razorpay-checkout-script';
const SCRIPT_SRC = 'https://checkout.razorpay.com/v1/checkout.js';

const loadRazorpayScript = () => new Promise((resolve, reject) => {
  if (typeof window === 'undefined') return reject(new Error('No window'));
  if (window.Razorpay) return resolve(window.Razorpay);
  const existing = document.getElementById(SCRIPT_ID);
  if (existing) {
    existing.addEventListener('load', () => resolve(window.Razorpay));
    existing.addEventListener('error', () => reject(new Error('Failed to load Razorpay checkout')));
    return;
  }
  const script = document.createElement('script');
  script.id = SCRIPT_ID;
  script.src = SCRIPT_SRC;
  script.async = true;
  script.onload = () => resolve(window.Razorpay);
  script.onerror = () => reject(new Error('Failed to load Razorpay checkout'));
  document.body.appendChild(script);
  return undefined;
});

// eslint-disable-next-line react-refresh/only-export-components
export const openRazorpayCheckout = async (order, { name, email, onSuccess, onDismiss } = {}) => {
  if (!order) throw new Error('Order is required');

  if (order.mock) {
    setTimeout(() => {
      onSuccess?.({
        orderId: order.orderId,
        paymentId: `mock_payment_${Date.now()}`,
        signature: 'mock_signature',
      });
    }, 300);
    return;
  }

  const RazorpayCtor = await loadRazorpayScript();
  const instance = new RazorpayCtor({
    key: order.keyId,
    amount: order.amount,
    currency: order.currency || 'INR',
    name: 'Skillsathi',
    description: order.description || 'Payment',
    order_id: order.orderId,
    prefill: { name: name || '', email: email || '' },
    theme: { color: '#c8641b' },
    handler: (response) => {
      onSuccess?.({
        orderId: order.orderId,
        paymentId: response.razorpay_payment_id,
        signature: response.razorpay_signature,
      });
    },
    modal: {
      ondismiss: () => onDismiss?.(),
    },
  });
  instance.open();
};

const PaymentForm = ({ order, label = 'Pay now', name, email, onSuccess, onDismiss, disabled, className }) => {
  const [loading, setLoading] = useState(false);

  const handleClick = async () => {
    setLoading(true);
    try {
      await openRazorpayCheckout(order, { name, email, onSuccess, onDismiss });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button type="button" onClick={handleClick} disabled={disabled || loading} className={className}>
      {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
      {label}
    </Button>
  );
};

export default PaymentForm;
