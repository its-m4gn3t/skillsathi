import React, { useEffect, useState } from 'react';
import { Bell, X } from 'lucide-react';

import api from '@/utils/api';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';

const NotificationOverlay = () => {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/notifications');
      setItems(Array.isArray(res.data?.items) ? res.data.items : []);
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    const t = setInterval(load, 30000);
    return () => clearInterval(t);
  }, []);

  const unread = items.filter((i) => !i.read).length;

  const markRead = async (id) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      setItems((prev) => prev.map((i) => (i._id === id ? { ...i, read: true } : i)));
    } catch {
      // silent
    }
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="relative inline-flex h-10 w-10 items-center justify-center rounded-full text-muted-foreground transition hover:bg-accent hover:text-foreground"
        aria-label="Notifications"
      >
        <Bell className="h-5 w-5" />
        {unread > 0 ? (
          <span className="absolute right-2 top-2 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
            {unread > 9 ? '9+' : unread}
          </span>
        ) : null}
      </button>

      {open ? (
        <div className="absolute right-0 top-12 z-50 w-80 max-w-[calc(100vw-2rem)]">
          <Card className="max-h-96 overflow-y-auto p-3 shadow-lg">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-sm font-semibold">Notifications</p>
              <button type="button" onClick={() => setOpen(false)} className="text-muted-foreground hover:text-foreground">
                <X className="h-4 w-4" />
              </button>
            </div>
            {loading ? (
              <p className="py-4 text-center text-xs text-muted-foreground">Loading...</p>
            ) : items.length === 0 ? (
              <p className="py-4 text-center text-xs text-muted-foreground">No notifications yet.</p>
            ) : (
              <ul className="space-y-2">
                {items.map((item) => (
                  <li
                    key={item._id}
                    className={`rounded-xl border p-3 text-sm ${item.read ? 'border-border bg-card' : 'border-primary/30 bg-primary/5'}`}
                  >
                    <button type="button" onClick={() => !item.read && markRead(item._id)} className="w-full text-left">
                    <p className="font-semibold">{item.title}</p>
                    {item.body ? <p className="mt-0.5 text-xs text-muted-foreground">{item.body}</p> : null}
                    <p className="mt-1 text-[10px] text-muted-foreground">{new Date(item.createdAt).toLocaleString()}</p>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      ) : null}
    </div>
  );
};

export default NotificationOverlay;
