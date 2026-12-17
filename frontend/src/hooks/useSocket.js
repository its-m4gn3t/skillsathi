import { useEffect } from 'react';
import { io } from 'socket.io-client';
import { create } from 'zustand';
import useAuthStore from '@/store/authStore';

let boundSocket = null;

const socketUrl = import.meta.env.VITE_SOCKET_URL
  || (import.meta.env.VITE_API_URL
    ? import.meta.env.VITE_API_URL.replace(/\/api\/?$/, '')
    : 'http://localhost:5000');

const bindStores = (socket) => {
  if (boundSocket === socket) return;
  boundSocket = socket;
  Promise.all([
    import('@/store/messageStore'),
    import('@/store/callStore'),
  ]).then(([messageModule, callModule]) => {
    const messageStore = messageModule.default;
    const callStore = callModule.default;
    messageStore.getState().bindSocket?.(socket);
    callStore.getState().bindSocket(socket);
  }).catch(() => {});
};

const useSocketStore = create((set, get) => ({
  socket: null,
  connected: false,

  connect: () => {
    const existing = get().socket;
    if (existing?.connected) return existing;

    let token = null;
    try {
      token = localStorage.getItem('token');
    } catch {
      token = null;
    }
    const stateToken = useAuthStore.getState().token;
    token = token || stateToken;
    if (!token) {
      get().disconnect();
      return null;
    }

    if (existing) existing.disconnect();

    const newSocket = io(socketUrl, {
      auth: { token },
      withCredentials: true,
      transports: ['websocket', 'polling'],
    });
    boundSocket = null;
    set({ socket: newSocket, connected: false });

    newSocket.on('connect', () => {
      set({ connected: true });
      bindStores(newSocket);
    });
    newSocket.on('disconnect', () => set({ connected: false }));
    newSocket.on('connect_error', () => set({ connected: false }));

    return newSocket;
  },

  disconnect: () => {
    const { socket } = get();
    if (socket) {
      socket.disconnect();
    }
    boundSocket = null;
    set({ socket: null, connected: false });
  },
}));

export const useSocket = () => {
  const user = useAuthStore((state) => state.user);
  const token = useAuthStore((state) => state.token);
  const connect = useSocketStore((state) => state.connect);
  const disconnect = useSocketStore((state) => state.disconnect);

  useEffect(() => {
    if (user && token) {
      connect();
    } else {
      disconnect();
    }
  }, [user, token, connect, disconnect]);
};

export default useSocketStore;
