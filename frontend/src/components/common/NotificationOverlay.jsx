import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Check, X } from 'lucide-react';

import api from '@/utils/api';
import { Card } from '@/components/ui/Card';
import { emitNotificationsUpdated } from '@/hooks/useUnreadNotifications';

const formatTime = (value) => (value
  ? new Date(value).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
  : '');

const NotificationOverlay = () => {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const containerRef = useRef(null);

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await api.get('/notifications');
      setItems(Array.isArray(res.data?.items) ? res.data.items : []);
    } catch {
      // silent
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(() => load(true), 30000);
    const onUpdated = () => load(true);
    window.addEventListener('notifications:updated', onUpdated);
    return () => {
      clearInterval(t);
      window.removeEventListener('notifications:updated', onUpdated);
    };
  }, [load]);

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const unread = items.filter((i) => !i.read).length;

  const handleItemClick = (item) => {
    if (!item.read) markRead(item._id);
    if (item.link) {
      setOpen(false);
      navigate(item.link);
    }
  };

  const markRead = async (id) => {
    setItems((prev) => prev.map((i) => (i._id === id ? { ...i, read: true } : i)));
    try {
      await api.patch(`/notifications/${id}/read`);
      emitNotificationsUpdated();
    } catch {
      load(true);
    }
  };

  const markAllRead = async () => {
    setItems((prev) => prev.map((i) => ({ ...i, read: true })));
    try {
      await api.patch('/notifications/read-all');
      emitNotificationsUpdated();
    } catch {
      load(true);
    }
  };

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="relative inline-flex h-11 w-11 items-center justify-center rounded-full border border-border bg-card text-muted-foreground shadow-paper transition hover:border-primary/40 hover:text-foreground"
        aria-label={unread > 0 ? `Notifications, ${unread} unread` : 'Notifications'}
        aria-expanded={open}
      >
        <Bell className="h-5 w-5" aria-hidden="true" />
        {unread > 0 ? (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold leading-none text-primary-foreground ring-2 ring-background">
            {unread > 9 ? '9+' : unread}
          </span>
        ) : null}
      </button>

      {open ? (
        <div className="absolute bottom-14 right-0 z-50 w-80 max-w-[calc(100vw-2rem)]">
          <Card className="overflow-hidden p-0 shadow-lift">
            <div className="flex items-center justify-between gap-2 border-b border-border px-3.5 py-3">
              <div className="flex items-center gap-2">
                <p className="text-sm font-semibold">Notifications</p>
                {unread > 0 ? (
                  <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">
                    {unread} new
                  </span>
                ) : null}
              </div>
              <div className="flex items-center gap-1">
                {unread > 0 ? (
                  <button
                    type="button"
                    onClick={markAllRead}
                    className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-semibold text-primary transition hover:bg-primary/10"
                  >
                    <Check className="h-3.5 w-3.5" aria-hidden="true" /> Mark all read
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close notifications"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground transition hover:bg-accent hover:text-foreground"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
            <div className="max-h-[min(24rem,60dvh)] overflow-y-auto p-2">
              {loading && items.length === 0 ? (
                <p className="py-6 text-center text-xs text-muted-foreground">Loading...</p>
              ) : items.length === 0 ? (
                <div className="px-2 py-6 text-center">
                  <Bell className="mx-auto h-6 w-6 text-muted-foreground/60" aria-hidden="true" />
                  <p className="mt-2 text-xs font-medium">No notifications yet</p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">Updates will show up here.</p>
                </div>
              ) : (
                <ul className="space-y-1.5">
                  {items.map((item) => (
                    <li key={item._id}>
                      <button
                        type="button"
                        onClick={() => handleItemClick(item)}
                        className={`flex w-full items-start gap-2.5 rounded-xl border p-3 text-left transition ${
                          item.read
                            ? 'border-border bg-card hover:bg-accent/40'
                            : 'border-primary/30 bg-primary/5 hover:bg-primary/10'
                        }`}
                      >
                        <span className={`mt-1 h-2 w-2 shrink-0 rounded-full ${item.read ? 'bg-border' : 'bg-primary'}`} aria-hidden="true" />
                        <span className="min-w-0 flex-1">
                          <span className={`block text-sm ${item.read ? 'font-medium' : 'font-semibold'}`}>{item.title}</span>
                          {item.body ? <span className="mt-0.5 block text-xs text-muted-foreground">{item.body}</span> : null}
                          <span className="mt-1 flex items-center gap-1.5 text-[10px] text-muted-foreground">
                            {formatTime(item.createdAt)}
                            {item.link ? <span className="font-semibold text-primary">Open</span> : null}
                          </span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </Card>
        </div>
      ) : null}
    </div>
  );
};

export default NotificationOverlay;
