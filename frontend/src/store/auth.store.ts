import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AuthState, User } from '../types';

interface AuthStore extends AuthState {
  login: (token: string, user: Partial<User>) => void;
  logout: () => void;
  updateUser: (user: Partial<User>) => void;
}

export const useAuthStore = create<AuthStore>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      isAuthenticated: false,
      isAdmin: false,

      login: (token, user) => {
        localStorage.setItem('token', token);
        set({ token, user, isAuthenticated: true, isAdmin: user.role === 'admin' });
      },

      logout: () => {
        localStorage.removeItem('token');
        set({ token: null, user: null, isAuthenticated: false, isAdmin: false });
      },

      updateUser: (user) =>
        set((state) => ({
          user: { ...state.user, ...user },
          isAdmin: (user.role ?? state.user?.role) === 'admin',
        })),
    }),
    { name: 'auth-storage', partialize: (s) => ({ token: s.token, user: s.user, isAuthenticated: s.isAuthenticated, isAdmin: s.isAdmin }) }
  )
);
