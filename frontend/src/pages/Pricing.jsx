import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Check, Sparkles, Loader2, ShieldCheck, Coins } from 'lucide-react';
import useAuthStore from '@/store/authStore';
import { getPlans, getBillingMe, createSubscriptionOrder, verifyPayment } from '@/services/billing';
import { openRazorpayCheckout } from '@/components/Payments/PaymentForm';
import PageHeader from '@/components/ui/PageHeader';
import SegmentedControl from '@/components/ui/SegmentedControl';
import EmptyState from '@/components/ui/EmptyState';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';

const faqs = [
  {
    q: 'How do points work?',
    a: 'You add points by contacting the admin from your wallet. NRS 1 = 1 point. Voice and video calls use 10 points per minute and paid sessions show the platform fee before you confirm.',
  },
  {
    q: 'What does a premium plan add?',
    a: 'Shishya Plus gives 100 bonus points every month and priority booking support. Guru Pro lowers your booking commission to 5% and adds earning insights.',
  },
  {
    q: 'Can I cancel a plan?',
    a: 'Yes. Your plan stays active until the end of the paid period and then returns to Starter automatically.',
  },
  {
    q: 'Is my payment secure?',
    a: 'Payments run through Razorpay. Skillsathi does not store your card details.',
  },
];

const Pricing = () => {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const refreshUser = useAuthStore((state) => state.refreshUser);
  const [plans, setPlans] = useState([]);
  const [billing, setBilling] = useState(null);
  const [billingInterval, setBillingInterval] = useState('monthly');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [payingCode, setPayingCode] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const plansRes = await getPlans();
      setPlans(Array.isArray(plansRes?.plans) ? plansRes.plans : []);
      if (user) {
        const meRes = await getBillingMe().catch(() => null);
        setBilling(meRes);
      }
    } catch (err) {
      setError(err?.response?.data?.message || 'Could not load plans right now.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  const sortedPlans = useMemo(() => {
    const score = (plan) => {
      if (plan.popular) return 0;
      return plan.audience === 'all' ? 1 : 2;
    };
    return [...plans].sort((a, b) => score(a) - score(b) || (a.order || 0) - (b.order || 0));
  }, [plans]);

  const pricing = billing?.pricing || {
    pointsPerRupee: 1, callPointsPerMinute: 10, bookingCommissionRate: 0.1, callPlatformShare: 0.2, minTopupInr: 100,
  };
  const activeCode = billing?.plan?.code || (user ? 'free' : null);
  const currentAudience = user?.role || null;

  const handleChoose = async (plan) => {
    if (!user) {
      navigate('/signup', { state: { from: '/pricing' } });
      return;
    }
    const price = billingInterval === 'yearly' ? Number(plan.priceYearly) : Number(plan.priceMonthly);
    if (!price) {
      navigate('/dashboard');
      return;
    }
    setPayingCode(plan.code);
    try {
      const orderRes = await createSubscriptionOrder(plan.code, billingInterval);
      const order = orderRes?.order;
      await openRazorpayCheckout(order, {
        name: user?.name,
        email: user?.email,
        onSuccess: async ({ orderId, paymentId, signature }) => {
          try {
            await verifyPayment({ orderId, paymentId, signature, purpose: 'subscription' });
            toast.success(`${plan.name} is now active.`);
            await Promise.all([refreshUser(), load()]);
          } catch (err) {
            toast.error(err?.response?.data?.message || 'Payment verification failed.');
          } finally {
            setPayingCode('');
          }
        },
        onDismiss: () => {
          setPayingCode('');
          toast('Checkout cancelled.');
        },
      });
    } catch (err) {
      setPayingCode('');
      toast.error(err?.response?.data?.message || 'Could not start checkout.');
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Plans"
        title="Learn more. Teach proudly."
        subtitle="Start free, then pick a plan that fits how you learn or teach. Prices in NRS."
        actions={(
          <SegmentedControl
            value={billingInterval}
            onChange={setBillingInterval}
            options={[
              { value: 'monthly', label: 'Monthly' },
              { value: 'yearly', label: 'Yearly · 2 months free' },
            ]}
          />
        )}
      />

      {error ? (
        <Card className="flex flex-col items-start gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-destructive">{error}</p>
          <Button size="sm" variant="outline" onClick={load}>Retry</Button>
        </Card>
      ) : null}

      {loading ? (
        <div className="grid gap-4 md:grid-cols-3">
          {[0, 1, 2].map((item) => <Skeleton key={item} className="h-96 rounded-3xl" />)}
        </div>
      ) : sortedPlans.length === 0 ? (
        <Card className="p-0">
          <EmptyState
            icon={Sparkles}
            title="No plans available"
            description="Plans will show here once they are published."
          />
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-3">
          {sortedPlans.map((plan) => {
            const price = billingInterval === 'yearly' ? Number(plan.priceYearly) : Number(plan.priceMonthly);
            const isCurrent = activeCode === plan.code;
            const targeted = currentAudience && plan.audience === currentAudience;
            const features = Array.isArray(plan.features) ? plan.features : [];
            const busy = payingCode === plan.code;

            return (
              <Card
                key={plan.code}
                className={`relative flex h-full flex-col p-5 sm:p-6 ${
                  plan.popular ? 'border-primary/60 shadow-lift' : ''
                }`}
              >
                {plan.popular ? (
                  <Badge className="absolute -top-2.5 left-5 bg-primary text-primary-foreground">Most popular</Badge>
                ) : null}
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="font-display text-2xl font-semibold tracking-tight">{plan.name}</h2>
                    <p className="mt-0.5 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                      {plan.audience === 'all' ? 'For everyone' : `For ${plan.audience === 'Shishya' ? 'learners' : plan.audience === 'Guru' ? 'Gurus' : plan.audience}`}
                    </p>
                  </div>
                  {targeted ? <Badge variant="secondary">For you</Badge> : null}
                </div>

                <div className="mt-4 flex items-end gap-1.5">
                  <span className="font-display text-4xl font-semibold leading-none tracking-tight">NRS {price}</span>
                  {price > 0 ? (
                    <span className="pb-1 text-sm text-muted-foreground">/ {billingInterval === 'yearly' ? 'year' : 'month'}</span>
                  ) : null}
                </div>
                {billingInterval === 'yearly' && Number(plan.priceMonthly) > 0 ? (
                  <p className="mt-1 text-xs text-muted-foreground">
                    NRS {Number(plan.priceMonthly)} if billed monthly
                  </p>
                ) : null}

                <ul className="mt-5 flex-1 space-y-2.5">
                  {features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2 text-sm text-foreground">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
                      <span>{feature}</span>
                    </li>
                  ))}
                  {plan.commissionRate != null && Number(plan.commissionRate) < 1 ? (
                    <li className="flex items-start gap-2 text-sm text-foreground">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
                      <span>{Math.round(Number(plan.commissionRate) * 100)}% booking commission</span>
                    </li>
                  ) : null}
                </ul>

                <div className="mt-6">
                  {isCurrent ? (
                    <Button variant="outline" className="w-full" disabled>Current plan</Button>
                  ) : (
                    <Button
                      className="w-full"
                      variant={plan.popular ? 'default' : 'outline'}
                      onClick={() => handleChoose(plan)}
                      disabled={Boolean(payingCode)}
                    >
                      {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                      {!user ? 'Create an account' : Number(price) === 0 ? 'Switch to Starter' : 'Choose plan'}
                    </Button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <section className="grid gap-4 rounded-3xl border border-border bg-gradient-to-br from-accent to-card p-5 sm:grid-cols-3 sm:p-6">
        <div className="flex items-start gap-3">
          <Coins className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
          <div>
            <p className="text-sm font-semibold">NRS 100 = {100 * Number(pricing.pointsPerRupee || 1)} points</p>
            <p className="text-xs text-muted-foreground">Contact the admin from your wallet to load points.</p>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
          <div>
            <p className="text-sm font-semibold">{pricing.callPointsPerMinute} pts per minute</p>
            <p className="text-xs text-muted-foreground">Voice and video calls between booked Gurus and learners.</p>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
          <div>
            <p className="text-sm font-semibold">{Math.round(Number(pricing.bookingCommissionRate || 0) * 100)}% booking fee</p>
            <p className="text-xs text-muted-foreground">Guru Pro lowers this to 5%. Shown before every payment.</p>
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-2xl font-semibold tracking-tight">Questions</h2>
        <div className="space-y-2">
          {faqs.map((faq) => (
            <details key={faq.q} className="group rounded-2xl border border-border bg-card p-4 shadow-paper">
              <summary className="cursor-pointer list-none text-sm font-semibold text-foreground">
                {faq.q}
              </summary>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{faq.a}</p>
            </details>
          ))}
        </div>
      </section>

      <p className="text-center text-xs text-muted-foreground">
        Already have an account? <Link to="/login" className="font-semibold text-primary underline-offset-4 hover:underline">Log in</Link>
      </p>
    </div>
  );
};

export default Pricing;
