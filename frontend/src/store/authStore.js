import { create } from 'zustand';
import toast from 'react-hot-toast';
import api from '@/utils/api';
import useSocketStore from '@/hooks/useSocket';
import { hasPermission } from '@/lib/permissions';

const readStorage = (key) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

const writeStorage = (key, value) => {
  try {
    if (value === null || value === undefined || value === '') {
      localStorage.removeItem(key);
    } else {
      localStorage.setItem(key, value);
    }
  } catch {
    // Ignore unavailable storage.
  }
};

const clearStoredAuth = () => {
  writeStorage('token', null);
  writeStorage('role', null);
};

const disconnectSocket = () => {
  try {
    useSocketStore.getState().disconnect?.();
  } catch {
    // Socket store may not be initialized yet.
  }
};

const initialToken = readStorage('token');

const useAuthStore = create((set, get) => ({
  user: null,
  token: initialToken || null,
  loading: Boolean(initialToken),

  login: async (email, password) => {
    set({ loading: true });
    try {
      const { data } = await api.post('/auth/login', { email, password });
      const token = data?.token || data?.accessToken;
      if (!token) {
        throw new Error('Login response did not include a token');
      }

      writeStorage('token', token);

      if (data?.user) {
        writeStorage('role', data.user.role);
        set({ user: data.user, token, loading: false });
      } else {
        set({ token });
        const user = await get().loadUser();
        if (!user) {
          set({ loading: false });
          return false;
        }
      }

      toast.success('Welcome back!');
      return true;
    } catch (error) {
      toast.error(error?.response?.data?.message || 'Login failed. Please try again.');
      set({ loading: false });
      return false;
    }
  },

  signup: async (userData) => {
    set({ loading: true });
    try {
      const { data } = await api.post('/auth/register', userData);
      const token = data?.token || data?.accessToken;
      if (!token) {
        throw new Error('Registration response did not include a token');
      }

      writeStorage('token', token);

      if (data?.user) {
        writeStorage('role', data.user.role);
        set({ user: data.user, token, loading: false });
      } else {
        set({ token });
        const user = await get().loadUser();
        if (!user) {
          set({ loading: false });
          return false;
        }
      }

      toast.success('Account created successfully!');
      return true;
    } catch (error) {
      toast.error(error?.response?.data?.message || 'Registration failed. Please try again.');
      set({ loading: false });
      return false;
    }
  },

  logout: (options = {}) => {
    const silent = options === true || options?.silent === true;
    clearStoredAuth();
    disconnectSocket();
    set({ user: null, token: null, loading: false });
    if (!silent) {
      toast.success('Logged out.');
    }
  },

  loadUser: async () => {
    const token = get().token || readStorage('token');
    if (!token) {
      set({ user: null, token: null, loading: false });
      return null;
    }

    if (!get().user) {
      set({ loading: true });
    }

    try {
      const { data } = await api.get('/auth/me');
      const user = data?.user ?? data ?? null;
      if (!user) {
        throw new Error('Invalid user response');
      }
      writeStorage('token', token);
      writeStorage('role', user.role);
      set({ user, token, loading: false });
      return user;
    } catch (error) {
      if (error?.response?.status === 401 || error?.response?.status === 403) {
        clearStoredAuth();
        disconnectSocket();
        set({ user: null, token: null, loading: false });
      } else {
        set((state) => ({ user: state.user ?? null, loading: false }));
      }
      return null;
    }
  },

  refreshUser: async () => get().loadUser(),

  setUser: (user) => {
    if (user) {
      writeStorage('role', user.role);
      set({ user });
    } else {
      set({ user: null });
    }
    return user ?? null;
  },

  updateUser: (partial) => {
    if (!partial) return get().user;
    let nextUser = get().user;
    set((state) => {
      nextUser = state.user ? { ...state.user, ...partial } : state.user;
      return { user: nextUser };
    });
    if (nextUser?.role) {
      writeStorage('role', nextUser.role);
    }
    return nextUser;
  },

  can: (permission) => hasPermission(get().user, permission),
}));

if (typeof window !== 'undefined') {
  window.addEventListener('auth:unauthorized', () => {
    const state = useAuthStore.getState();
    if (state.token || state.user) {
      state.logout({ silent: true });
    }
  });

  window.addEventListener('storage', (event) => {
    if (event.key === 'token' && !event.newValue) {
      const state = useAuthStore.getState();
      if (state.token || state.user) {
        state.logout({ silent: true });
      }
    }
  });
}

export { useAuthStore };
export default useAuthStore;
