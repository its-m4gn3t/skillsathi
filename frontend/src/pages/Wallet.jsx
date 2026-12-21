import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Coins, Plus, PhoneCall, ArrowDownLeft, ArrowUpRight, RefreshCw,
  ReceiptText, Loader2, MessageSquare, Send, MessageCircle,
} from 'lucide-react';
import useAuthStore from '@/store/authStore';
import {
  getBillingMe, getWallet, getWalletTransactions,
  getPaymentProviders, initiateEsewaPoints, initiateKhaltiPoints,
} from '@/services/billing';
import { getSupportChat, sendSupportMessage } from '@/services/support';
import PageHeader from '@/components/ui/PageHeader';
import EmptyState from '@/components/ui/EmptyState';
import StatCard from '@/components/ui/StatCard';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import BottomSheet from '@/components/ui/BottomSheet';
import { Skeleton } from '@/components/ui/Skeleton';

const QUICK_MESSAGES = [
  'Hi admin, I want to add points.',
  'Please load 100 points.',
  'Please load 500 points.',
];

const TYPE_META = {
  topup: { label: 'Top-up', icon: ArrowDownLeft, tone: 'text-success' },
  plan_bonus: { label: 'Plan bonus', icon: Coins, tone: 'text-success' },
  refund: { label: 'Refund', icon: ArrowDownLeft, tone: 'text-success' },
  admin_adjust: { label: 'Admin adjustment', icon: RefreshCw, tone: 'text-muted-foreground' },
  call_earning: { label: 'Call earning', icon: ArrowUpRight, tone: 'text-success' },
  call_charge: { label: 'Call charge', icon: PhoneCall, tone: 'text-destructive' },
  booking_commission: { label: 'Booking fee', icon: ReceiptText, tone: 'text-destructive' },
};

const formatPoints = (points) => `${points > 0 ? '+' : ''}${Number(points || 0).toLocaleString('en-IN')} pts`;

const formatDescription = (value) => String(value || '').replace(/₹\s*/g, 'NRS ');

const formatChatTime = (value) => (value
  ? new Date(value).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
  : '');

const Wallet = () => {
  const user = useAuthStore((state) => state.user);
  const [billing, setBilling] = useState(null);
  const [balance, setBalance] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [chatOpen, setChatOpen] = useState(false);
  const [chatAdmin, setChatAdmin] = useState(null);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatLoading, setChatLoading] = useState(false);
  const [chatText, setChatText] = useState('');
  const [chatSending, setChatSending] = useState(false);
  const [providers, setProviders] = useState({ esewa: false, khalti: false });
  const [payAmount, setPayAmount] = useState('100');
  const [paying, setPaying] = useState('');
  const [esewaReceipt, setEsewaReceipt] = useState('');
  const messagesRef = useRef(null);

  const pricing = billing?.pricing || {
    pointsPerRupee: 1, callPointsPerMinute: 10, minTopupInr: 100,
  };
  const pointsPerRupee = Number(pricing.pointsPerRupee) || 1;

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

  useEffect(() => {
    getPaymentProviders()
      .then((res) => setProviders({ esewa: Boolean(res?.esewa), khalti: Boolean(res?.khalti) }))
      .catch(() => {});
    const params = new URLSearchParams(window.location.search);
    const topup = params.get('topup');
    if (topup === 'success') toast.success('Payment received. Points are added to your wallet.');
    if (topup === 'failed') toast.error('Payment failed or was cancelled.');
    if (topup) window.history.replaceState({}, '', '/wallet');
  }, []);

  const loadChat = useCallback(async (silent = false) => {
    if (!silent) setChatLoading(true);
    try {
      const res = await getSupportChat();
      setChatAdmin(res?.admin || null);
      setChatMessages(Array.isArray(res?.messages) ? res.messages : []);
    } catch (err) {
      if (!silent) toast.error(err?.response?.data?.message || 'Could not load the admin chat.');
    } finally {
      if (!silent) setChatLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!chatOpen) return undefined;
    loadChat();
    const timer = setInterval(() => loadChat(true), 5000);
    return () => clearInterval(timer);
  }, [chatOpen, loadChat]);

  useEffect(() => {
    if (chatOpen && messagesRef.current) {
      messagesRef.current.scrollTop = messagesRef.current.scrollHeight;
    }
  }, [chatMessages, chatOpen, chatLoading]);

  const sendChat = async (textOverride) => {
    const content = String(textOverride ?? chatText).trim();
    if (!content) {
      toast.error('Type a message for the admin.');
      return;
    }
    setChatSending(true);
    try {
      const res = await sendSupportMessage(content);
      const message = res?.message;
      if (message) {
        setChatMessages((prev) => (prev.some((item) => item._id === message._id) ? prev : [...prev, message]));
      }
      setChatText('');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not send the message.');
    } finally {
      setChatSending(false);
    }
  };

  const handleOnlineTopup = async (provider) => {
    const amount = Number(payAmount);
    const minTopup = Number(pricing.minTopupInr) || 1;
    if (!Number.isInteger(amount) || amount < minTopup) {
      toast.error(`Enter a whole amount of at least NRS ${minTopup}.`);
      return;
    }
    setPaying(provider);
    try {
      if (provider === 'esewa') {
        const res = await initiateEsewaPoints(amount);
        const form = document.createElement('form');
        form.method = 'POST';
        form.action = res.formUrl;
        Object.entries(res.fields || {}).forEach(([key, value]) => {
          const input = document.createElement('input');
          input.type = 'hidden';
          input.name = key;
          input.value = String(value);
          form.appendChild(input);
        });
        document.body.appendChild(form);
        form.submit();
        return;
      }
      const res = await initiateKhaltiPoints(amount);
      if (res?.paymentUrl) window.location.assign(res.paymentUrl);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not start the online payment.');
      setPaying('');
    }
  };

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

  const openChat = () => setChatOpen(true);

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
        subtitle={`NRS 100 = ${100 * pointsPerRupee} points. Top-ups are loaded by an admin from the chat.`}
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
        <p className="text-xs font-semibold  text-primary">Balance</p>
        <div className="mt-2 flex flex-wrap items-end gap-3">
          <p className="font-display text-5xl font-semibold leading-none tracking-tight">
            {Number(shownBalance).toLocaleString('en-IN')}
          </p>
          <span className="pb-1 text-sm font-semibold text-muted-foreground">points</span>
        </div>
        <p className="mt-2 text-sm text-muted-foreground">
          Worth about NRS {Math.round(Number(shownBalance) / pointsPerRupee).toLocaleString('en-IN')} in top-ups
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          <Button onClick={openChat}>
            <MessageCircle className="h-4 w-4" /> Contact admin to add points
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
          icon={Coins}
          tone="success"
        />
      </section>

      <Card className="flex flex-col gap-3 border-primary/30 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center text-primary">
            <MessageSquare className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-sm font-semibold">Need more points?</p>
            <p className="text-sm text-muted-foreground">
              Chat with the admin. The admin loads points to your wallet after payment.
            </p>
          </div>
        </div>
        <Button variant="outline" size="sm" onClick={openChat}>
          <MessageCircle className="h-4 w-4" /> Open chat
        </Button>
      </Card>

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
              description="Contact the admin to load points for bookings and premium sessions."
              action={<Button size="sm" onClick={openChat}><MessageCircle className="h-4 w-4" /> Contact admin</Button>}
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
                  <span className={`flex h-10 w-10 shrink-0 items-center justify-center ${meta.tone}`}>
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{formatDescription(tx.description) || meta.label}</p>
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
          <li>· To add points, send a message to the admin in the wallet chat and pay NRS at {pointsPerRupee} point per rupee.</li>
          <li>· The admin loads the points to your wallet after payment.</li>
          <li>· Voice and video calls cost {pricing.callPointsPerMinute} points per minute.</li>
          <li>· Gurus earn a share of call points as credits in their wallet.</li>
          <li>· Paid sessions show the platform fee before you confirm.</li>
        </ul>
      </Card>

      <BottomSheet
        open={chatOpen}
        onOpenChange={setChatOpen}
        title="Add points via admin"
        description="Send a message to the admin. The admin will reply and load points to your wallet."
        footer={(
          <div className="flex w-full items-center gap-2">
            <Input
              aria-label="Message to admin"
              value={chatText}
              onChange={(event) => setChatText(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey) {
                  event.preventDefault();
                  if (!chatSending) sendChat();
                }
              }}
              placeholder="Type your message..."
              maxLength={2000}
            />
            <Button onClick={() => sendChat()} disabled={chatSending || !chatText.trim()}>
              {chatSending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              <span className="sr-only sm:not-sr-only">Send</span>
            </Button>
          </div>
        )}
      >
        <div className="space-y-3">
          <div className="rounded-2xl border border-border bg-card p-3">
            <p className="text-sm font-semibold">Pay online</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Pay with eSewa or Khalti. Points load to your wallet right after the payment is checked.
            </p>
            {providers.esewa || providers.khalti ? (
              <div className="mt-3 flex flex-wrap items-end gap-2">
                <div className="min-w-[120px] flex-1 space-y-1">
                  <label htmlFor="topup-amount" className="text-xs font-semibold text-muted-foreground">Amount (NRS)</label>
                  <Input
                    id="topup-amount"
                    type="number"
                    min={Number(pricing.minTopupInr) || 1}
                    step="1"
                    value={payAmount}
                    onChange={(event) => setPayAmount(event.target.value)}
                  />
                </div>
                {providers.esewa ? (
                  <Button type="button" variant="outline" size="sm" onClick={() => handleOnlineTopup('esewa')} disabled={Boolean(paying)}>
                    {paying === 'esewa' ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Pay with eSewa
                  </Button>
                ) : null}
                {providers.khalti ? (
                  <Button type="button" variant="outline" size="sm" onClick={() => handleOnlineTopup('khalti')} disabled={Boolean(paying)}>
                    {paying === 'khalti' ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Pay with Khalti
                  </Button>
                ) : null}
              </div>
            ) : (
              <p className="mt-2 rounded-xl bg-accent/50 px-3 py-2 text-xs text-muted-foreground">
                Online payment is not set up yet. Ask the admin in the chat below.
              </p>
            )}
            <div className="mt-3 space-y-2 rounded-xl border border-border bg-accent/10 p-3">
              <p className="text-xs font-semibold">Static eSewa QR top-up</p>
              <img
                src="https://www.esewa.com.np/static/img/esewa_scan_qr.png"
                alt="eSewa QR code"
                className="h-32 w-32 rounded-lg object-cover"
              />
              <label className="text-xs font-medium" htmlFor="esewa-tx">Transaction ID</label>
              <Input
                id="esewa-tx"
                type="text"
                placeholder="Transaction ID (e.g. TX123456789)"
                value={esewaReceipt}
                onChange={(event) => setEsewaReceipt(event.target.value)}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => sendChat('Paid with static eSewa QR: ' + (esewaReceipt ? esewaReceipt.trim() : ''))}
                disabled={chatSending || !esewaReceipt?.trim()}
              >
                Mark as paid
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {QUICK_MESSAGES.map((quick) => (
              <button
                key={quick}
                type="button"
                disabled={chatSending}
                onClick={() => sendChat(quick)}
                className="min-h-[40px] rounded-full border border-border bg-card px-3 text-xs font-semibold text-foreground transition hover:border-primary/40 disabled:opacity-60"
              >
                {quick}
              </button>
            ))}
          </div>

          <div ref={messagesRef} className="h-72 space-y-2 overflow-y-auto rounded-2xl border border-border bg-accent/30 p-3">
            {chatLoading && chatMessages.length === 0 ? (
              <div className="space-y-2">
                <Skeleton className="h-12 w-2/3 rounded-2xl" />
                <Skeleton className="ml-auto h-12 w-2/3 rounded-2xl" />
              </div>
            ) : chatMessages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
                <MessageSquare className="h-7 w-7 text-muted-foreground" aria-hidden="true" />
                <p className="text-sm font-semibold">Start a chat with the admin</p>
                <p className="max-w-xs text-xs text-muted-foreground">
                  Ask the admin to load points. Your messages and replies will show here.
                </p>
              </div>
            ) : (
              chatMessages.map((message) => {
                const isMine = String(message.sender) === String(user?._id);
                return (
                  <div key={message._id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                    <div
                      className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-sm shadow-paper ${
                        isMine
                          ? 'rounded-br-sm bg-primary text-primary-foreground'
                          : 'rounded-bl-sm border border-border bg-card text-foreground'
                      }`}
                    >
                      <p className="whitespace-pre-wrap break-words">{message.content}</p>
                      <p className={`mt-1 text-[10px] ${isMine ? 'text-primary-foreground/70' : 'text-muted-foreground'}`}>
                        {isMine ? 'You' : (chatAdmin?.name || 'Admin')} · {formatChatTime(message.createdAt)}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
          </div>
          <p className="text-xs text-muted-foreground">
            Messages refresh every few seconds. Your wallet balance updates after the admin loads points.
          </p>
        </div>
      </BottomSheet>
    </div>
  );
};

export default Wallet;
