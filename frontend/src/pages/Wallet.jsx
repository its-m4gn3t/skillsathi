import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Coins, Plus, PhoneCall, ArrowDownLeft, ArrowUpRight, RefreshCw, Sparkles,
  ReceiptText, Loader2,
} from 'lucide-react';
import useAuthStore from '@/store/authStore';
import {
  getBillingMe, getWallet, getWalletTransactions, createPointsOrder, verifyPayment,
} from '@/services/billing';
import { openRazorpayCheckout } from '@/components/Payments/PaymentForm';
import PageHeader from '@/components/ui/PageHeader';
import EmptyState from '@/components/ui/EmptyState';
import StatCard from '@/components/ui/StatCard';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { Badge } from '@/components/ui/Badge';
import BottomSheet from '@/components/ui/BottomSheet';
import { Skeleton } from '@/components/ui/Skeleton';

const QUICK_AMOUNTS = [100, 250, 500, 1000];

const TYPE_META = {
  topup: { label: 'Top-up', icon: ArrowDownLeft, tone: 'text-success' },
  plan_bonus: { label: 'Plan bonus', icon: Sparkles, tone: 'text-success' },
  refund: { label: 'Refund', icon: ArrowDownLeft, tone: 'text-success' },
  admin_adjust: { label: 'Admin adjustment', icon: RefreshCw, tone: 'text-muted-foreground' },
  call_earning: { label: 'Call earning', icon: ArrowUpRight, tone: 'text-success' },
  call_charge: { label: 'Call charge', icon: PhoneCall, tone: 'text-destructive' },
  booking_commission: { label: 'Booking fee', icon: ReceiptText, tone: 'text-destructive' },
};

const formatPoints = (points) => `${points > 0 ? '+' : ''}${Number(points || 0).toLocaleString('en-IN')} pts`;

const Wallet = () => {
  const user = useAuthStore((state) => state.user);
  const refreshUser = useAuthStore((state) => state.refreshUser);
  const [billing, setBilling] = useState(null);
  const [balance, setBalance] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [topupOpen, setTopupOpen] = useState(false);
  const [amount, setAmount] = useState(100);
  const [customAmount, setCustomAmount] = useState('');
  const [paying, setPaying] = useState(false);

  const pricing = billing?.pricing || {
    pointsPerRupee: 1, callPointsPerMinute: 10, minTopupInr: 100,
  };
  const pointsPerRupee = Number(pricing.pointsPerRupee) || 1;
  const minTopup = Number(pricing.minTopupInr) || 100;

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [meRes, walletRes, txRes] = await Promise.all([
        getBillingMe(),
        getWallet(),
        getWalletTransactions({ page: 1, limit: 20 }),
      ]);
      setBilling(meRes);
      setBalance(Number(walletRes?.wallet?.balancePoints ?? 0));
      setTransactions(Array.isArray(txRes?.items) ? txRes.items : []);
      setPage(txRes?.page || 1);
      setTotalPages(txRes?.totalPages || 1);
    } catch (err) {
      setError(err?.response?.data?.message || 'Could not load your wallet.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const loadMore = async () => {
    setLoadingMore(true);
    try {
      const txRes = await getWalletTransactions({ page: page + 1, limit: 20 });
      setTransactions((prev) => [...prev, ...(Array.isArray(txRes?.items) ? txRes.items : [])]);
      setPage(txRes?.page || page + 1);
      setTotalPages(txRes?.totalPages || totalPages);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not load more transactions.');
    } finally {
      setLoadingMore(false);
    }
  };

  const selectedAmount = customAmount ? Number(customAmount) : amount;
  const calculatedPoints = useMemo(() => {
    const value = Number(selectedAmount);
    if (!Number.isFinite(value) || value <= 0) return 0;
    return Math.round(value * pointsPerRupee);
  }, [selectedAmount, pointsPerRupee]);

  const startTopup = async () => {
    const value = Number(selectedAmount);
    if (!Number.isInteger(value) || value < minTopup) {
      toast.error(`Minimum top-up is ₹${minTopup}.`);
      return;
    }
    setPaying(true);
    try {
      const orderRes = await createPointsOrder(value);
      const order = orderRes?.order;
      await openRazorpayCheckout(order, {
        name: user?.name,
        email: user?.email,
        onSuccess: async ({ orderId, paymentId, signature }) => {
          try {
            await verifyPayment({ orderId, paymentId, signature, purpose: 'points' });
            toast.success(`${calculatedPoints} points added to your wallet.`);
            setTopupOpen(false);
            setCustomAmount('');
            await Promise.all([loadAll(), refreshUser()]);
          } catch (err) {
            toast.error(err?.response?.data?.message || 'Payment verification failed.');
          } finally {
            setPaying(false);
          }
        },
        onDismiss: () => {
          setPaying(false);
          toast('Top-up cancelled.');
        },
      });
    } catch (err) {
      setPaying(false);
      toast.error(err?.response?.data?.message || 'Could not start the top-up.');
    }
  };

  const shownBalance = balance ?? Number(user?.wallet?.balancePoints ?? 0);

  if (loading) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-10 w-48 rounded-2xl" />
        <Skeleton className="h-40 w-full rounded-3xl" />
        <div className="grid gap-4 sm:grid-cols-3">
          {[0, 1, 2].map((item) => <Skeleton key={item} className="h-28 rounded-2xl" />)}
        </div>
        {[0, 1, 2].map((item) => <Skeleton key={item} className="h-16 w-full rounded-2xl" />)}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Wallet"
        title="Points wallet"
        subtitle={`₹100 = ${100 * pointsPerRupee} points. Calls cost ${pricing.callPointsPerMinute} points per minute.`}
        actions={(
          <Button variant="outline" size="sm" onClick={loadAll}>
            <RefreshCw className="mr-1.5 h-4 w-4" /> Refresh
          </Button>
        )}
      />

      {error ? (
        <Card className="flex flex-col items-start gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-destructive">{error}</p>
          <Button size="sm" variant="outline" onClick={loadAll}>Retry</Button>
        </Card>
      ) : null}

      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary/25 via-accent to-card p-5 sm:p-7">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Balance</p>
        <div className="mt-2 flex flex-wrap items-end gap-3">
          <p className="font-display text-5xl font-semibold leading-none tracking-tight">
            {Number(shownBalance).toLocaleString('en-IN')}
          </p>
          <span className="pb-1 text-sm font-semibold text-muted-foreground">points</span>
        </div>
        <p className="mt-2 text-sm text-muted-foreground">
          Worth about ₹{Math.round(Number(shownBalance) / pointsPerRupee).toLocaleString('en-IN')} in top-ups
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          <Button onClick={() => setTopupOpen(true)}>
            <Plus className="h-4 w-4" /> Add points
          </Button>
          <Link to="/pricing">
            <Button variant="outline">View plans</Button>
          </Link>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Rate"
          value={`${pricing.callPointsPerMinute} pts/min`}
          hint="For voice and video calls"
          icon={PhoneCall}
          tone="accent"
        />
        <StatCard
          label="Booking fee"
          value={`${Math.round(Number(pricing.bookingCommissionRate || 0) * 100)}%`}
          hint="Platform fee on paid sessions"
          icon={ReceiptText}
        />
        <StatCard
          label="Current plan"
          value={billing?.plan?.name || 'Starter'}
          hint={billing?.plan?.expiresAt ? `Renews/ends ${new Date(billing.plan.expiresAt).toLocaleDateString('en-IN')}` : 'Free plan'}
          icon={Sparkles}
          tone="success"
        />
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-xl font-semibold tracking-tight">Transactions</h2>
          <Badge variant="secondary">{transactions.length} shown</Badge>
        </div>
        {transactions.length === 0 ? (
          <Card className="p-0">
            <EmptyState
              icon={Coins}
              title="No transactions yet"
              description="Add points to start booking calls and premium sessions."
              action={<Button size="sm" onClick={() => setTopupOpen(true)}><Plus className="h-4 w-4" /> Add points</Button>}
            />
          </Card>
        ) : (
          <div className="space-y-2">
            {transactions.map((tx) => {
              const meta = TYPE_META[tx.type] || { label: tx.type, icon: Coins, tone: 'text-muted-foreground' };
              const Icon = meta.icon;
              const positive = Number(tx.points) >= 0;
              return (
                <Card key={tx._id} className="flex items-center gap-3 rounded-2xl p-3.5">
                  <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent ${meta.tone}`}>
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{tx.description || meta.label}</p>
                    <p className="text-xs text-muted-foreground">
                      {meta.label} · {new Date(tx.createdAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className={`text-sm font-semibold ${positive ? 'text-success' : 'text-destructive'}`}>
                      {formatPoints(tx.points)}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      Bal. {Number(tx.balanceAfter ?? 0).toLocaleString('en-IN')}
                    </p>
                  </div>
                </Card>
              );
            })}
            {page < totalPages ? (
              <div className="flex justify-center pt-2">
                <Button variant="outline" size="sm" onClick={loadMore} disabled={loadingMore}>
                  {loadingMore ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  Load more
                </Button>
              </div>
            ) : null}
          </div>
        )}
      </section>

      <Card className="p-4 sm:p-5">
        <h2 className="font-display text-lg font-semibold">How points work</h2>
        <ul className="mt-2 space-y-1.5 text-sm text-muted-foreground">
          <li>· Top up ₹{minTopup} or more and get {pointsPerRupee} point per rupee.</li>
          <li>· Voice and video calls cost {pricing.callPointsPerMinute} points per minute.</li>
          <li>· Gurus earn a share of call points as credits in their wallet.</li>
          <li>· Paid sessions show the platform fee before you confirm.</li>
        </ul>
      </Card>

      <BottomSheet
        open={topupOpen}
        onOpenChange={(open) => { if (!paying) setTopupOpen(open); }}
        title="Add points"
        description={`Minimum top-up is ₹${minTopup}.`}
        footer={(
          <Button className="w-full" onClick={startTopup} disabled={paying}>
            {paying ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            Pay ₹{Number(selectedAmount) || 0} for {calculatedPoints} pts
          </Button>
        )}
      >
        <div className="space-y-4 px-5 pb-2 sm:px-6">
          <div className="grid grid-cols-4 gap-2">
            {QUICK_AMOUNTS.map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => { setAmount(value); setCustomAmount(''); }}
                className={`min-h-[48px] rounded-xl border px-2 py-2 text-sm font-semibold transition ${
                  !customAmount && amount === value
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border bg-card text-foreground hover:border-primary/40'
                }`}
              >
                ₹{value}
              </button>
            ))}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="custom-amount">Custom amount (₹)</Label>
            <Input
              id="custom-amount"
              type="number"
              min={minTopup}
              inputMode="numeric"
              value={customAmount}
              onChange={(event) => setCustomAmount(event.target.value)}
              placeholder={`At least ${minTopup}`}
            />
          </div>
          <div className="rounded-2xl border border-border bg-accent/60 p-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">You get</span>
              <span className="font-semibold">{calculatedPoints.toLocaleString('en-IN')} points</span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Payments are secure. In local dev the checkout confirms automatically.
            </p>
          </div>
        </div>
      </BottomSheet>
    </div>
  );
};

export default Wallet;
