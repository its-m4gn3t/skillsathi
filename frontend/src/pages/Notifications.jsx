import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell, CalendarDays, MessageSquare, Wallet, Check, ChevronRight,
} from 'lucide-react';
import useAuthStore from '@/store/authStore';
import { getMyBookings } from '@/services/bookings';
import { getThreads } from '@/services/messages';
import PageHeader from '@/components/ui/PageHeader';
import SegmentedControl from '@/components/ui/SegmentedControl';
import EmptyState from '@/components/ui/EmptyState';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';

const READ_KEY = 'notifications_read_at';

const Notifications = () => {
  const user = useAuthStore((state) => state.user);
  const refreshUser = useAuthStore((state) => state.refreshUser);
  const [tab, setTab] = useState('all');
  const [bookings, setBookings] = useState([]);
  const [threads, setThreads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [readAt, setReadAt] = useState(() => {
    try { return localStorage.getItem(READ_KEY) || ''; } catch { return ''; }
  });

  useEffect(() => {
    let active = true;
    setLoading(true);
    refreshUser();
    Promise.all([
      getMyBookings().catch(() => ({ bookings: [] })),
      getThreads().catch(() => ({ threads: [] })),
    ]).then(([bookingData, threadData]) => {
      if (!active) return;
      setBookings(Array.isArray(bookingData?.bookings) ? bookingData.bookings : []);
      setThreads(Array.isArray(threadData?.threads) ? threadData.threads : []);
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [refreshUser]);

  const items = useMemo(() => {
    const list = [];
    const now = Date.now();

    bookings.forEach((booking) => {
      const skillTitle = booking.skill?.title || 'a session';
      const otherName = (user?.role === 'Guru' ? booking.shishya?.name : booking.guru?.name) || 'your Guru';
      if (booking.status === 'Pending' && user?.role !== 'Guru') {
        const start = new Date(booking.startTime);
        const overdue = start.getTime() < now;
        list.push({
          id: `pay-${booking._id}`,
          type: 'sessions',
          icon: Wallet,
          title: overdue ? `Session time passed for ${skillTitle}` : `Complete payment for ${skillTitle}`,
          description: `with ${otherName} · NRS ${Number(booking.totalAmount || 0).toFixed(0)}`,
          createdAt: booking.createdAt,
          to: '/dashboard',
          cta: 'Go to sessions',
        });
      }
      if (booking.status === 'Pending' && user?.role === 'Guru') {
        list.push({
          id: `req-${booking._id}`,
          type: 'sessions',
          icon: CalendarDays,
          title: `New session request: ${skillTitle}`,
          description: `from ${otherName} · ${new Date(booking.startTime).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}`,
          createdAt: booking.createdAt,
          to: '/dashboard',
          cta: 'Review request',
        });
      }
      if (booking.status === 'Confirmed' && new Date(booking.startTime).getTime() > now) {
        list.push({
          id: `up-${booking._id}`,
          type: 'sessions',
          icon: CalendarDays,
          title: `Upcoming session: ${skillTitle}`,
          description: `with ${otherName} · ${new Date(booking.startTime).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}`,
          createdAt: booking.updatedAt || booking.createdAt,
          to: '/dashboard',
          cta: 'View session',
        });
      }
    });

    threads.forEach((thread) => {
      if (thread.unreadCount > 0) {
        list.push({
          id: `msg-${thread.user?._id}`,
          type: 'messages',
          icon: MessageSquare,
          title: `${thread.user?.name || 'Someone'} sent you a message`,
          description: thread.lastMessage?.content || 'Open chat to reply',
          createdAt: thread.lastMessage?.createdAt,
          to: `/chat/${thread.user?._id}`,
          cta: 'Open chat',
        });
      }
    });

    if (Number(user?.wallet?.balancePoints ?? 0) < 10) {
      list.push({
        id: 'wallet-low',
        type: 'sessions',
        icon: Wallet,
        title: 'Your points balance is low',
        description: 'Add points to book calls and sessions without interruptions.',
        createdAt: new Date().toISOString(),
        to: '/wallet',
        cta: 'Add points',
      });
    }

    if (!user?.plan) {
      list.push({
        id: 'plan-hint',
        type: 'sessions',
        icon: Bell,
        title: 'Explore Skillsathi Plus',
        description: 'Get bonus points and lower commission on premium plans.',
        createdAt: new Date().toISOString(),
        to: '/pricing',
        cta: 'View plans',
      });
    }

    return list
      .filter((item) => tab === 'all' || item.type === tab)
      .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
  }, [bookings, threads, tab, user]);

  const markAllRead = () => {
    const now = new Date().toISOString();
    try { localStorage.setItem(READ_KEY, now); } catch { /* ignore */ }
    setReadAt(now);
    refreshUser();
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Inbox"
        title="Notifications"
        subtitle="Updates about your sessions, messages and wallet."
        actions={(
          <Button variant="outline" size="sm" onClick={markAllRead}>
            <Check className="mr-1.5 h-4 w-4" /> Mark all read
          </Button>
        )}
      />

      <SegmentedControl
        value={tab}
        onChange={setTab}
        options={[
          { value: 'all', label: 'All' },
          { value: 'sessions', label: 'Sessions' },
          { value: 'messages', label: 'Messages' },
        ]}
      />

      {loading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((item) => (
            <div key={item} className="flex gap-3 rounded-2xl border border-border bg-card p-4">
              <Skeleton className="h-10 w-10 rounded-xl" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-2/3 rounded-full" />
                <Skeleton className="h-3 w-1/2 rounded-full" />
              </div>
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState icon={Bell} title="You're all caught up" description="New session updates and messages will show up here." />
      ) : (
        <div className="space-y-3">
          {items.map((item) => {
            const Icon = item.icon;
            const isNew = !readAt || new Date(item.createdAt || 0).getTime() > new Date(readAt).getTime();
            return (
              <Card key={item.id} className={`rounded-2xl p-4 ${isNew ? 'border-primary/30' : ''}`}>
                <Link to={item.to} className="flex items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-start justify-between gap-2">
                      <span className="text-sm font-semibold">{item.title}</span>
                      {isNew && <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-primary" />}
                    </span>
                    <span className="mt-0.5 block line-clamp-2 text-xs text-muted-foreground">{item.description}</span>
                    <span className="mt-1 block text-[11px] text-muted-foreground">
                      {item.createdAt ? new Date(item.createdAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : ''}
                    </span>
                  </span>
                  <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-muted-foreground" />
                </Link>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Notifications;
