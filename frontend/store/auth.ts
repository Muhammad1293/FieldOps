import { create } from 'zustand';
import api from '@/lib/api';

interface User {
  _id: string;
  name: string;
  email: string;
  role: 'admin' | 'technician' | 'client';
  companyName?: string;
  phone?: string;
  availability?: boolean;
}

interface AuthState {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  init: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: null,
  loading: true,

  init: () => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('fieldops_token');
      const user = localStorage.getItem('fieldops_user');
      if (token && user) {
        set({ token, user: JSON.parse(user), loading: false });
      } else {
        set({ loading: false });
      }
    }
  },

  login: async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    localStorage.setItem('fieldops_token', data.token);
    localStorage.setItem('fieldops_user', JSON.stringify(data.user));
    set({ token: data.token, user: data.user });
  },

  logout: () => {
    localStorage.removeItem('fieldops_token');
    localStorage.removeItem('fieldops_user');
    set({ user: null, token: null });
    window.location.href = '/login';
  },
}));
