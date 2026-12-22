import { useCallback, useEffect, useState } from 'react';
import api from '@/utils/api';
import useSocketStore from '@/hooks/useSocket';

const EVENT = 'notifications:updated';

export const emitNotificationsUpdated = () => {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(EVENT));
  }
};

const useUnreadNotifications = (userId) => {
  const [count, setCount] = useState(0);
  const socket = useSocketStore((state) => state.socket);

  const refresh = useCallback(async () => {
    if (!userId) {
      setCount(0);
      return;
    }
    try {
      const res = await api.get('/notifications/unread-count');
      setCount(Math.max(0, Number(res?.data?.count || 0)));
    } catch {
      // Keep the last known count on a soft failure.
    }
  }, [userId]);

  useEffect(() => {
    if (!userId) {
      setCount(0);
      return undefined;
    }
    refresh();
    const timer = setInterval(refresh, 30000);
    const onUpdate = () => refresh();
    window.addEventListener(EVENT, onUpdate);
    return () => {
      clearInterval(timer);
      window.removeEventListener(EVENT, onUpdate);
    };
  }, [userId, refresh]);

  useEffect(() => {
    if (!socket) return undefined;
    const onNew = () => emitNotificationsUpdated();
    socket.on('notification:new', onNew);
    return () => socket.off('notification:new', onNew);
  }, [socket]);

  return count;
};

export default useUnreadNotifications;
