import React, { createContext, useContext, useState, useMemo, useEffect, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const BASE_URL = `${process.env.EXPO_PUBLIC_DOMAIN ?? ''}/api`;

interface AuthContextValue {
  userId: string | null;
  userProfile: Profile | null;
  isLoading: boolean;
  signIn: (name: string) => Promise<void>;
  signOut: () => Promise<void>;
  updateProfile: (data: Partial<Profile>) => Promise<void>;
  refreshProfile: () => Promise<void>;
}

interface Profile {
  id: string;
  fullName?: string | null;
  country?: string | null;
  lifeSituation?: Record<string, boolean> | null;
  onboardingComplete?: boolean | null;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function generateId(): string {
  return Date.now().toString() + Math.random().toString(36).substring(2, 9);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [userId, setUserId] = useState<string | null>(null);
  const [userProfile, setUserProfile] = useState<Profile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadUser = async () => {
    try {
      const storedId = await AsyncStorage.getItem('ordra_user_id');
      if (storedId) {
        setUserId(storedId);
        const res = await fetch(`${BASE_URL}/profiles/${storedId}`);
        if (res.ok) {
          const profile = await res.json();
          setUserProfile(profile);
        }
      }
    } catch (e) {
      console.error('Error loading user:', e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => { loadUser(); }, []);

  const signIn = async (name: string) => {
    const id = generateId();
    await AsyncStorage.setItem('ordra_user_id', id);
    const res = await fetch(`${BASE_URL}/profiles`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, fullName: name }),
    });
    const profile = await res.json();
    setUserId(id);
    setUserProfile(profile);
  };

  const signOut = async () => {
    await AsyncStorage.removeItem('ordra_user_id');
    setUserId(null);
    setUserProfile(null);
  };

  const updateProfile = async (data: Partial<Profile>) => {
    if (!userId) return;
    const res = await fetch(`${BASE_URL}/profiles/${userId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (res.ok) {
      const updated = await res.json();
      setUserProfile(updated);
    }
  };

  const refreshProfile = async () => {
    if (!userId) return;
    const res = await fetch(`${BASE_URL}/profiles/${userId}`);
    if (res.ok) setUserProfile(await res.json());
  };

  const value = useMemo(() => ({
    userId,
    userProfile,
    isLoading,
    signIn,
    signOut,
    updateProfile,
    refreshProfile,
  }), [userId, userProfile, isLoading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
