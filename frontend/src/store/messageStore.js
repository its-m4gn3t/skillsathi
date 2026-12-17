import { create } from 'zustand';
import toast from 'react-hot-toast';
import useSocketStore from '@/hooks/useSocket';
import useAuthStore from '@/store/authStore';
import {
  getThreads,
  getMessages,
  markRead as markReadApi,
  sendMessageRest,
} from '@/services/messages';

let boundSocket = null;

const currentUserId = () => useAuthStore.getState().user?._id;

const dedupeMessages = (messages) => {
  const seen = new Set();
  const result = [];
  messages.forEach((message) => {
    const id = String(message._id);
    if (seen.has(id)) return;
    seen.add(id);
    result.push(message);
  });
  return result.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
};

const useMessageStore = create((set, get) => ({
  threads: [],
  messagesByUser: {},
  hasMoreByUser: {},
  activeUserId: null,
  unreadTotal: 0,
  loadingThreads: false,
  loadingMessages: false,
  typingUsers: {},

  bindSocket: (socket) => {
    if (!socket || boundSocket === socket) return;
    boundSocket = socket;
    socket.on('new_message', (message) => get().handleNewMessage(message));
    socket.on('messages_read', ({ by }) => {
      if (!by) return;
      set((state) => {
        const next = { ...state.messagesByUser };
        Object.keys(next).forEach((userId) => {
          if (userId !== by) return;
          next[userId] = next[userId].map((message) => (
            String(message.sender) === String(currentUserId()) ? { ...message, read: true } : message
          ));
        });
        return { messagesByUser: next };
      });
    });
    socket.on('user_typing', ({ userId, isTyping }) => {
      if (!userId) return;
      set((state) => ({
        typingUsers: { ...state.typingUsers, [userId]: Boolean(isTyping) },
      }));
    });
  },

  fetchThreads: async () => {
    set({ loadingThreads: true });
    try {
      const data = await getThreads();
      const threads = Array.isArray(data?.threads) ? data.threads : [];
      set({
        threads,
        unreadTotal: threads.reduce((sum, thread) => sum + (thread.unreadCount || 0), 0),
        loadingThreads: false,
      });
      return threads;
    } catch {
      set({ loadingThreads: false });
      return [];
    }
  },

  fetchMessages: async (userId, { before } = {}) => {
    if (!userId) return;
    if (!before) set({ loadingMessages: true });
    try {
      const data = await getMessages(userId, before ? { before } : {});
      const incoming = Array.isArray(data?.messages) ? data.messages : [];
      set((state) => {
        const existing = state.messagesByUser[userId] || [];
        const merged = before
          ? dedupeMessages([...incoming, ...existing])
          : dedupeMessages([...existing, ...incoming]);
        return {
          messagesByUser: { ...state.messagesByUser, [userId]: merged },
          hasMoreByUser: { ...state.hasMoreByUser, [userId]: Boolean(data?.hasMore) },
          loadingMessages: false,
        };
      });
    } catch (error) {
      set({ loadingMessages: false });
      toast.error(error?.response?.data?.message || 'Could not load messages');
    }
  },

  loadOlder: async (userId) => {
    const messages = get().messagesByUser[userId] || [];
    if (!messages.length) return;
    await get().fetchMessages(userId, { before: messages[0].createdAt });
  },

  markRead: async (userId) => {
    if (!userId) return;
    try {
      await markReadApi(userId);
    } catch {
      // Non-blocking: unread badge will refresh on next threads fetch.
    }
    const socket = useSocketStore.getState().socket;
    if (socket?.connected) socket.emit('mark_read', { userId });
    set((state) => {
      const threads = state.threads.map((thread) => (
        String(thread.user?._id) === String(userId) ? { ...thread, unreadCount: 0 } : thread
      ));
      return {
        threads,
        unreadTotal: threads.reduce((sum, thread) => sum + (thread.unreadCount || 0), 0),
      };
    });
  },

  sendMessage: async (userId, content) => {
    const trimmed = String(content || '').trim();
    if (!trimmed || !userId) return;
    const me = currentUserId();
    const tempId = `temp-${Date.now()}`;
    const optimistic = {
      _id: tempId,
      sender: me,
      receiver: userId,
      content: trimmed,
      messageType: 'text',
      read: false,
      createdAt: new Date().toISOString(),
      _temp: true,
    };

    set((state) => {
      const existing = state.messagesByUser[userId] || [];
      const threads = state.threads.map((thread) => (
        String(thread.user?._id) === String(userId)
          ? { ...thread, lastMessage: { ...optimistic, _id: tempId } }
          : thread
      ));
      return {
        messagesByUser: { ...state.messagesByUser, [userId]: [...existing, optimistic] },
        threads,
      };
    });

    const replaceTemp = (saved) => {
      set((state) => {
        const existing = state.messagesByUser[userId] || [];
        const withoutTemp = existing.filter((message) => message._id !== tempId);
        return {
          messagesByUser: {
            ...state.messagesByUser,
            [userId]: dedupeMessages([...withoutTemp, saved]),
          },
        };
      });
    };

    const removeTemp = () => {
      set((state) => ({
        messagesByUser: {
          ...state.messagesByUser,
          [userId]: (state.messagesByUser[userId] || []).filter((message) => message._id !== tempId),
        },
      }));
    };

    const socket = useSocketStore.getState().socket;
    if (socket?.connected) {
      socket.emit('send_message', { receiver: userId, content: trimmed }, (ack) => {
        if (ack?.ok && ack.message) {
          replaceTemp(ack.message);
        } else {
          removeTemp();
          toast.error(ack?.message || 'Message failed to send');
        }
      });
      return;
    }

    try {
      const data = await sendMessageRest(userId, trimmed);
      if (data?.message) replaceTemp(data.message);
      else removeTemp();
    } catch (error) {
      removeTemp();
      toast.error(error?.response?.data?.message || 'Message failed to send');
    }
  },

  handleNewMessage: (message) => {
    if (!message?._id) return;
    const me = currentUserId();
    const otherId = String(message.sender) === String(me)
      ? String(message.receiver)
      : String(message.sender);

    set((state) => {
      const existing = state.messagesByUser[otherId] || [];
      const isTempMatch = (item) => item._temp
        && String(item.sender) === String(message.sender)
        && item.content === message.content;
      const withoutTemp = existing.filter((item) => !isTempMatch(item));
      const nextMessages = dedupeMessages([...withoutTemp, message]);
      const isActive = String(state.activeUserId) === otherId;
      const isIncoming = String(message.sender) !== String(me);

      let found = false;
      const threads = state.threads.map((thread) => {
        if (String(thread.user?._id) !== otherId) return thread;
        found = true;
        return {
          ...thread,
          lastMessage: {
            _id: message._id,
            content: message.content,
            messageType: message.messageType || 'text',
            createdAt: message.createdAt,
            sender: message.sender,
          },
          unreadCount: isIncoming && !isActive ? (thread.unreadCount || 0) + 1 : thread.unreadCount,
        };
      });

      if (!found && isIncoming) get().fetchThreads();

      const unreadTotal = threads.reduce((sum, thread) => sum + (thread.unreadCount || 0), 0);
      return {
        messagesByUser: { ...state.messagesByUser, [otherId]: nextMessages },
        threads,
        unreadTotal,
      };
    });
  },

  setActiveUser: (userId) => set({ activeUserId: userId }),

  setTyping: (userId, isTyping) => {
    const socket = useSocketStore.getState().socket;
    if (socket?.connected && userId) {
      socket.emit('typing', { receiver: userId, isTyping });
    }
  },
}));

export default useMessageStore;
