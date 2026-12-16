'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { AdminUser, LoginRequest, ShopWithMembership } from '@palnadu/contracts';
import { apiClient } from '@palnadu/api-client';

export interface AuthContextValue {
  user: AdminUser | null;
  shops: ShopWithMembership[];
  activeShopId: string | null;
  activeShop: ShopWithMembership | null;
  setActiveShopId: (shopId: string | null) => void;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (data: LoginRequest) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  hasPermission: (permission: string) => boolean;
  hasAnyPermission: (permissions: string[]) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

async function loadActiveShops(): Promise<ShopWithMembership[]> {
  try {
    const res = await apiClient.shops.list();
    return res.items.filter((s) => s.status === 'active' && s.membership?.status === 'active');
  } catch {
    return [];
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [shops, setShops] = useState<ShopWithMembership[]>([]);
  const [activeShopId, setActiveShopIdState] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const seqRef = useRef(0);

  const applyShopSelection = useCallback(
    (nextShops: ShopWithMembership[], currentId: string | null) => {
      const kept = currentId ? (nextShops.find((s) => s.id === currentId)?.id ?? null) : null;
      const chosen = kept ?? nextShops[0]?.id ?? null;
      apiClient.setActiveShopId(chosen);
      setShops(nextShops);
      setActiveShopIdState(chosen);
    },
    [],
  );

  const refreshUser = useCallback(async () => {
    const seq = ++seqRef.current;
    try {
      const currentUser = await apiClient.getMe();
      const nextShops = await loadActiveShops();
      if (seq !== seqRef.current) return;
      setUser(currentUser);
      applyShopSelection(nextShops, apiClient.getActiveShopId());
    } catch {
      if (seq !== seqRef.current) return;
      apiClient.setActiveShopId(null);
      setUser(null);
      setShops([]);
      setActiveShopIdState(null);
    } finally {
      if (seq === seqRef.current) setIsLoading(false);
    }
  }, [applyShopSelection]);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const setActiveShopId = useCallback(
    (shopId: string | null) => {
      seqRef.current += 1;
      const valid = shopId ? (shops.find((s) => s.id === shopId)?.id ?? null) : null;
      apiClient.setActiveShopId(valid);
      setActiveShopIdState(valid);
    },
    [shops],
  );

  const login = useCallback(
    async (data: LoginRequest) => {
      const seq = ++seqRef.current;
      const response = await apiClient.login(data);
      const nextShops = await loadActiveShops();
      if (seq !== seqRef.current) return;
      setUser(response.user);
      applyShopSelection(nextShops, null);
    },
    [applyShopSelection],
  );

  const logout = useCallback(async () => {
    seqRef.current += 1;
    try {
      await apiClient.logout();
    } finally {
      apiClient.setActiveShopId(null);
      setUser(null);
      setShops([]);
      setActiveShopIdState(null);
    }
  }, []);

  const activeShop = useMemo(
    () => shops.find((s) => s.id === activeShopId) ?? null,
    [shops, activeShopId],
  );
  const hasPermission = useCallback((p: string) => Boolean(user?.permissions.includes(p)), [user]);
  const hasAnyPermission = useCallback(
    (ps: string[]) => Boolean(user && ps.some((p) => user.permissions.includes(p))),
    [user],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      shops,
      activeShopId,
      activeShop,
      setActiveShopId,
      isLoading,
      isAuthenticated: Boolean(user && user.status === 'active'),
      login,
      logout,
      refreshUser,
      hasPermission,
      hasAnyPermission,
    }),
    [
      user,
      shops,
      activeShopId,
      activeShop,
      setActiveShopId,
      isLoading,
      login,
      logout,
      refreshUser,
      hasPermission,
      hasAnyPermission,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
}
