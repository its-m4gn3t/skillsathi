import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  CalendarDays, Clock, MessageSquare, Phone, Video, Wallet, Star, Check,
  X, Loader2, RefreshCw, Sparkles, IndianRupee, CheckCircle2, XCircle,
} from 'lucide-react';
import useAuthStore from '@/store/authStore';
import useCallStore from '@/store/callStore';
import {
  getMyBookings, getGuruBookings, cancelBooking, updateBookingStatus,
  payForBooking, verifyPayment,
} from '@/services/bookings';
import { openRazorpayCheckout } from '@/components/Payments/PaymentForm';
import ReviewDialog from '@/components/Reviews/ReviewDialog';
import PageHeader from '@/components/ui/PageHeader';
import StatCard from '@/components/ui/StatCard';
import SegmentedControl from '@/components/ui/SegmentedControl';
import EmptyState from '@/components/ui/EmptyState';
import BottomSheet from '@/components/ui/BottomSheet';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/Avatar';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';

const initials = (name = '') => name.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase() || 'U';
const formatInr = (value) => `NRS ${Number(value || 0).toLocaleString('en-IN')}`;
const formatWhen = (value) => new Date(value).toLocaleString('en-IN', {
  day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
});

const statusVariant = (status) => {
  if (status === 'Completed') return 'success';
  if (status === 'Cancelled') return 'destructive';
  if (status === 'Pending') return 'warning';
  return 'default';
};

const SHISHYA_TABS = [
  { value: 'Upcoming', label: 'Upcoming' },
  { value: 'Completed', label: 'Completed' },
  { value: 'Cancelled', label: 'Cancelled' },
];
const GURU_TABS = [
  { value: 'Requests', label: 'Requests' },
  { value: 'Upcoming', label: 'Upcoming' },
  { value: 'Completed', label: 'Completed' },
];

const Dashboard = () => {
  const user = useAuthStore((state) => state.user);
  const refreshUser = useAuthStore((state) => state.refreshUser);
  const initiateCall = useCallStore((state) => state.initiateCall);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('Upcoming');
  const [busyId, setBusyId] = useState('');
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [reviewOpen, setReviewOpen] = useState(false);
  const [reviewBookingId, setReviewBookingId] = useState('');

  const isGuru = user?.role === 'Guru';
  const tabs = isGuru ? GURU_TABS : SHISHYA_TABS;

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = isGuru ? await getGuruBookings() : await getMyBookings();
      setBookings(Array.isArray(res?.bookings) ? res.bookings : []);
    } catch (err) {
      setError(err?.response?.data?.message || 'Could not load your sessions.');
    } finally {
      setLoading(false);
    }
  }, [isGuru]);

  useEffect(() => {
    load();
    refreshUser();
  }, [load, refreshUser]);

  useEffect(() => {
    if (!tabs.some((item) => item.value === tab)) {
      setTab(tabs[0].value);
    }
  }, [tabs, tab]);

  const filtered = useMemo(() => {
    if (isGuru) {
      if (tab === 'Requests') return bookings.filter((b) => b.status === 'Pending');
      if (tab === 'Upcoming') return bookings.filter((b) => b.status === 'Confirmed');
      return bookings.filter((b) => b.status === 'Completed');
    }
    if (tab === 'Upcoming') return bookings.filter((b) => b.status === 'Confirmed' || b.status === 'Pending');
    return bookings.filter((b) => b.status === tab);
  }, [bookings, isGuru, tab]);

  const learningProgress = useMemo(() => {
    const byMonth = {};
    bookings.forEach((b) => {
      if (b.status !== 'Completed') return;
      const d = new Date(b.startTime || b.createdAt);
      if (Number.isNaN(d.getTime())) return;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      byMonth[key] = (byMonth[key] || 0) + 1;
    });
    return Object.keys(byMonth).sort().map((key) => ({ month: key, completed: byMonth[key] }));
  }, [bookings]);

  const summary = useMemo(() => {
    if (isGuru) {
      const earning = bookings
        .filter((b) => b.status === 'Confirmed' || b.status === 'Completed')
        .reduce((sum, b) => sum + Number(b.guruEarning ?? b.totalAmount ?? 0), 0);
      return {
        first: { label: 'Requests', value: bookings.filter((b) => b.status === 'Pending').length, icon: Clock, tone: 'accent' },
        second: { label: 'Confirmed', value: bookings.filter((b) => b.status === 'Confirmed').length, icon: CalendarDays },
        third: { label: 'Earnings', value: formatInr(earning), icon: IndianRupee, tone: 'success' },
      };
    }
    const completed = bookings.filter((b) => b.status === 'Completed').length;
    const spent = bookings
      .filter((b) => b.status === 'Confirmed' || b.status === 'Completed')
      .reduce((sum, b) => sum + Number(b.totalAmount || 0), 0);
    return {
      first: { label: 'Upcoming', value: bookings.filter((b) => b.status === 'Confirmed').length, icon: CalendarDays, tone: 'accent' },
      second: { label: 'Completed', value: completed, icon: CheckCircle2 },
      third: { label: 'Spent', value: formatInr(spent), icon: Wallet, tone: 'success' },
    };
  }, [bookings, isGuru]);

  const withBusy = async (id, action) => {
    setBusyId(id);
    try {
      await action();
    } finally {
      setBusyId('');
    }
  };

  const handlePay = (booking) => withBusy(booking._id, async () => {
    try {
      const orderRes = await payForBooking(booking._id);
      const order = orderRes?.order;
      await openRazorpayCheckout(order, {
        name: user?.name,
        email: user?.email,
        onSuccess: async ({ orderId, paymentId, signature }) => {
          try {
            await verifyPayment({ orderId, paymentId, signature, purpose: 'booking' });
            toast.success('Payment done. Session confirmed.');
            await load();
          } catch (err) {
            toast.error(err?.response?.data?.message || 'Payment verification failed.');
          }
        },
        onDismiss: () => toast('Payment cancelled.'),
      });
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not start payment.');
    }
  });

  const handleStatus = (booking, status) => withBusy(booking._id, async () => {
    try {
      await updateBookingStatus(booking._id, status);
      toast.success(status === 'Completed' ? 'Session marked complete.' : `Session ${status.toLowerCase()}.`);
      await load();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not update the session.');
    }
  });

  const confirmCancel = () => withBusy(cancelTarget?._id, async () => {
    try {
      await cancelBooking(cancelTarget._id, cancelReason.trim());
      toast.success('Session cancelled.');
      setCancelTarget(null);
      setCancelReason('');
      await load();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not cancel the session.');
    }
  });

  const startCall = (booking, type) => {
    const peer = isGuru ? booking.shishya : booking.guru;
    initiateCall({
      to: peer?._id,
      bookingId: booking._id,
      type,
      peer: { name: peer?.name, avatar: peer?.avatar },
      bookingLabel: booking.skill?.title,
    });
  };

  const renderCard = (booking) => {
    const other = isGuru ? booking.shishya : booking.guru;
    const busy = busyId === booking._id;
    const isPending = booking.status === 'Pending';
    const isConfirmed = booking.status === 'Confirmed';
    const isCompleted = booking.status === 'Completed';

    return (
      <Card key={booking._id} className="p-4">
        <div className="flex items-start gap-3">
          <Avatar className="h-11 w-11">
            <AvatarImage src={other?.avatar} alt={other?.name || 'User'} />
            <AvatarFallback>{initials(other?.name || '')}</AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="truncate text-sm font-semibold">{booking.skill?.title || 'Session'}</p>
              <Badge variant={statusVariant(booking.status)}>{booking.status}</Badge>
            </div>
            <p className="truncate text-xs text-muted-foreground">
              with {other?.name || (isGuru ? 'Learner' : 'Guru')} · {formatWhen(booking.startTime)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {booking.durationMinutes || 60} min · {booking.sessionType || 'online'} · {formatInr(booking.totalAmount)}
              {isGuru && booking.guruEarning != null ? ` · you earn ${formatInr(booking.guruEarning)}` : ''}
            </p>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          {!isGuru && isPending ? (
            <Button size="sm" onClick={() => handlePay(booking)} disabled={busy}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wallet className="h-4 w-4" />} Pay now
            </Button>
          ) : null}
          {isGuru && isPending ? (
            <>
              <Button size="sm" onClick={() => handleStatus(booking, 'Confirmed')} disabled={busy}>
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />} Accept
              </Button>
              <Button size="sm" variant="outline" onClick={() => setCancelTarget(booking)} disabled={busy}>
                <X className="h-4 w-4" /> Decline
              </Button>
            </>
          ) : null}
          {isConfirmed && !isGuru ? (
            <>
              <Button size="sm" variant="outline" onClick={() => startCall(booking, 'voice')} disabled={busy}>
                <Phone className="h-4 w-4" /> Voice
              </Button>
              <Button size="sm" variant="outline" onClick={() => startCall(booking, 'video')} disabled={busy}>
                <Video className="h-4 w-4" /> Video
              </Button>
            </>
          ) : null}
          {isGuru && isConfirmed ? (
            <Button size="sm" onClick={() => handleStatus(booking, 'Completed')} disabled={busy}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />} Mark complete
            </Button>
          ) : null}
          {!isPending && !isCompleted && other?._id ? (
            <Link to={`/chat/${other._id}`}>
              <Button size="sm" variant="outline"><MessageSquare className="h-4 w-4" /> Chat</Button>
            </Link>
          ) : null}
          {isConfirmed ? (
            <Button size="sm" variant="ghost" onClick={() => setCancelTarget(booking)} disabled={busy}>
              <XCircle className="h-4 w-4" /> Cancel
            </Button>
          ) : null}
          {!isGuru && isCompleted ? (
            <Button size="sm" variant="outline" onClick={() => { setReviewBookingId(booking._id); setReviewOpen(true); }}>
              <Star className="h-4 w-4" /> Write review
            </Button>
          ) : null}
        </div>
      </Card>
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={isGuru ? 'Studio' : 'Sessions'}
        title={isGuru ? 'Your teaching studio' : 'Your sessions'}
        subtitle={isGuru ? 'Manage requests, upcoming sessions and earnings.' : 'Track bookings, pay, chat and join calls.'}
        actions={(
          <Button variant="outline" size="sm" onClick={load} disabled={loading}>
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </Button>
        )}
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label={summary.first.label} value={summary.first.value} icon={summary.first.icon} tone={summary.first.tone} />
        <StatCard label={summary.second.label} value={summary.second.value} icon={summary.second.icon} />
        <StatCard label={summary.third.label} value={summary.third.value} icon={summary.third.icon} tone={summary.third.tone} />
      </div>

      {learningProgress.length > 0 ? (
        <Card className="p-4 sm:p-5">
          <h2 className="font-display text-xl font-semibold tracking-tight">Learning progress</h2>
          <p className="text-sm text-muted-foreground">Completed sessions per month.</p>
          <div className="mt-3 h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={learningProgress} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="learnProgress" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="month" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                <YAxis allowDecimals={false} stroke="hsl(var(--muted-foreground))" fontSize={12} />
                <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '0.75rem' }} />
                <Area type="monotone" dataKey="completed" stroke="hsl(var(--primary))" strokeWidth={2} fill="url(#learnProgress)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>
      ) : null}

      <SegmentedControl value={tab} onChange={setTab} options={tabs} />

      {error ? (
        <Card className="flex flex-col items-start gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-destructive">{error}</p>
          <Button size="sm" variant="outline" onClick={load}>Retry</Button>
        </Card>
      ) : null}

      {loading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((item) => <Skeleton key={item} className="h-32 w-full rounded-2xl" />)}
        </div>
      ) : filtered.length === 0 ? (
        <Card className="p-0">
          <EmptyState
            icon={CalendarDays}
            title={`No ${tab.toLowerCase()} sessions`}
            description={isGuru
              ? 'New booking requests and sessions will show up here.'
              : 'Find a skill you want to learn and book your first session.'}
            action={!isGuru ? <Link to="/skills"><Button size="sm">Explore skills</Button></Link> : null}
          />
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map(renderCard)}
        </div>
      )}

      {!user?.plan ? (
        <Card className="flex flex-col gap-3 border-primary/30 bg-gradient-to-br from-primary/15 via-card to-card p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold">Upgrade your plan</p>
              <p className="text-xs text-muted-foreground">
                {isGuru ? 'Guru Pro lowers your booking fee to 5%.' : 'Shishya Plus adds 100 bonus points monthly.'}
              </p>
            </div>
          </div>
          <Link to="/pricing" className="shrink-0"><Button size="sm" variant="outline">See plans</Button></Link>
        </Card>
      ) : null}

      <BottomSheet
        open={Boolean(cancelTarget)}
        onOpenChange={(open) => { if (!open) { setCancelTarget(null); setCancelReason(''); } }}
        title="Cancel this session?"
        description="The other person will be notified. Paid sessions may need a new booking."
        footer={(
          <div className="flex gap-2">
            <Button variant="outline" className="flex-1" onClick={() => { setCancelTarget(null); setCancelReason(''); }}>Keep session</Button>
            <Button variant="destructive" className="flex-1" onClick={confirmCancel} disabled={busyId === cancelTarget?._id}>
              {busyId === cancelTarget?._id ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Cancel session
            </Button>
          </div>
        )}
      >
        <div className="px-5 pb-2 sm:px-6">
          <label htmlFor="cancel-reason" className="text-sm font-medium">Reason (optional)</label>
          <textarea
            id="cancel-reason"
            rows={3}
            value={cancelReason}
            onChange={(event) => setCancelReason(event.target.value)}
            placeholder="Let them know why you need to cancel."
            className="mt-1.5 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>
      </BottomSheet>

      <ReviewDialog
        open={reviewOpen}
        onOpenChange={(open) => { setReviewOpen(open); if (!open) setReviewBookingId(''); }}
        bookingId={reviewBookingId}
        onCreated={() => { setReviewOpen(false); setReviewBookingId(''); }}
      />
    </div>
  );
};

export default Dashboard;
