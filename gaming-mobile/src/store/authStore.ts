import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

// NOTE: tokens are persisted via AsyncStorage for Sprint 1. AsyncStorage is NOT encrypted —
// before any real rollout, move accessToken/refreshToken into react-native-keychain
// (iOS Keychain / Android Keystore) instead. IJwtTokenService on the backend is unaffected
// either way; this is purely a mobile-client storage concern.

export interface PlayerProfile {
  id: number;
  mobileNumber: string;
  fullName?: string;
  roles: string[];
}

interface AuthState {
  accessToken: string | null;
  refreshToken: string | null;
  profile: PlayerProfile | null;
  hasHydrated: boolean;
  setTokens: (accessToken: string, refreshToken: string) => void;
  setProfile: (profile: PlayerProfile) => void;
  logout: () => void;
  isAuthenticated: () => boolean;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      accessToken: null,
      refreshToken: null,
      profile: null,
      hasHydrated: false,
      setTokens: (accessToken, refreshToken) => set({ accessToken, refreshToken }),
      setProfile: (profile) => set({ profile }),
      logout: () => set({ accessToken: null, refreshToken: null, profile: null }),
      isAuthenticated: () => Boolean(get().accessToken),
    }),
    {
      name: 'baazigar11-mobile-auth',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
