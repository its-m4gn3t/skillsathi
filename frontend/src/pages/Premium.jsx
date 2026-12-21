import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Check, Loader2, ShieldCheck, Award, XCircle } from 'lucide-react';
import useAuthStore from '@/store/authStore';
import { createSubscriptionOrder, verifyPayment } from '@/services/billing';
import { openRazorpayCheckout } from '@/components/Payments/PaymentForm';
import api from '@/utils/api';
import PageHeader from '@/components/ui/PageHeader';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';

const BENEFITS = [
  'Download all eligible certificate PDFs',
  'Access certificates from different categories',
  'Download achievement certificates',
  'Premium achievement profile',
  'Shareable verified certificate links',
  'Certificate re-downloads',
];

const Premium = () => {
  const user = useAuthStore((state) => state.user);
  const refreshUser = useAuthStore((state) => state.refreshUser);
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      if (user) {
        const res = await api.get('/premium/status');
        setStatus(res.data || null);
      }
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  const upgrade = async () => {
    if (!user) return;
    setPaying(true);
    try {
      const orderRes = await createSubscriptionOrder('premium', 'yearly');
      const order = orderRes?.order;
      await openRazorpayCheckout(order, {
        name: user?.name,
        email: user?.email,
        onSuccess: async ({ orderId, paymentId, signature }) => {
          try {
            await verifyPayment({ orderId, paymentId, signature, purpose: 'subscription' });
            toast.success('Premium is now active.');
            await Promise.all([refreshUser?.(), load()]);
          } catch (err) {
            toast.error(err?.response?.data?.message || 'Payment verification failed.');
          } finally {
            setPaying(false);
          }
        },
        onDismiss: () => {
          setPaying(false);
          toast('Checkout cancelled.');
        },
      });
    } catch (err) {
      setPaying(false);
      toast.error(err?.response?.data?.message || 'Could not start checkout.');
    }
  };

  const premium = Boolean(status?.premium);
  const subscription = status?.subscription;
  const price = Number(status?.priceYearly || 5000);

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="SkillSathi Premium"
        title="Download every certificate you earn"
        subtitle="Earning and previewing certificates is free. Premium unlocks official PDF downloads."
      />

      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-40 rounded-2xl" />
          <Skeleton className="h-48 rounded-2xl" />
        </div>
      ) : (
        <>
          <Card className="relative overflow-hidden border-primary/40 p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="font-display text-3xl font-semibold tracking-tight">NPR {price}</h2>
                  <span className="text-sm text-muted-foreground">/ year</span>
                </div>
                <p className="mt-1 text-sm text-muted-foreground">
                  About NPR {Math.round(price / 12)} per month. One annual membership unlocks every eligible certificate.
                </p>
              </div>
              <Badge variant={premium ? 'success' : 'secondary'}>
                {premium ? 'Premium active' : 'Free member'}
              </Badge>
            </div>

            {premium && subscription ? (
              <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl border border-border bg-accent/50 p-3 text-sm">
                <ShieldCheck className="h-4 w-4 text-success" aria-hidden="true" />
                <span>
                  Active until {new Date(subscription.expiresAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
                </span>
              </div>
            ) : (
              <div className="mt-4">
                {user ? (
                  <Button onClick={upgrade} disabled={paying}>
                    {paying ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : null}
                    Upgrade to Premium
                  </Button>
                ) : (
                  <Link to="/login">
                    <Button>Log in to upgrade</Button>
                  </Link>
                )}
              </div>
            )}
          </Card>

          <Card className="p-6">
            <h2 className="font-display text-xl font-semibold tracking-tight">What Premium includes</h2>
            <ul className="mt-4 grid gap-2.5 sm:grid-cols-2">
              {BENEFITS.map((benefit) => (
                <li key={benefit} className="flex items-start gap-2 text-sm">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
                  <span>{benefit}</span>
                </li>
              ))}
            </ul>
            <div className="mt-5 grid gap-2 rounded-xl border border-border bg-card p-4 text-sm">
              <p className="font-semibold">Always free</p>
              <p className="text-muted-foreground">Earn badges · Earn certificates · Preview certificates · Verify a certificate</p>
            </div>
          </Card>

          <Card className="p-5">
            <div className="flex items-center gap-2">
              <Award className="h-4 w-4 text-primary" aria-hidden="true" />
              <h2 className="font-display text-lg font-semibold tracking-tight">Your membership</h2>
            </div>
            <div className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
              <div className="flex items-center gap-2">
                <span className="text-muted-foreground">Status:</span>
                <span className="font-medium">{premium ? 'Premium' : 'Free'}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-muted-foreground">Role:</span>
                <span className="font-medium">{user?.role || 'Guest'}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-muted-foreground">UID:</span>
                <span className="font-medium">{user?.uid || '—'}</span>
              </div>
            </div>
            {status?.payments?.length ? (
              <div className="mt-4">
                <p className="mb-2 text-xs font-medium text-muted-foreground">Payment history</p>
                <ul className="space-y-1.5">
                  {status.payments.map((p) => (
                    <li key={p._id} className="flex items-center justify-between rounded-lg border border-border px-3 py-2 text-xs">
                      <span>
                        NPR {p.amountInr} · {p.provider} · {new Date(p.createdAt).toLocaleDateString('en-IN')}
                      </span>
                      <span className={p.status === 'paid' ? 'text-success' : 'text-muted-foreground'}>
                        {p.status === 'paid' ? <Check className="h-3.5 w-3.5" /> : <XCircle className="h-3.5 w-3.5" />}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </Card>

          <p className="text-center text-xs text-muted-foreground">
            Certificate verification stays free for everyone. Employers can verify any certificate with its link.
          </p>
        </>
      )}
    </div>
  );
};

export default Premium;
