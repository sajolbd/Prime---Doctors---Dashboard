'use client';

import { createContext, useContext } from 'react';
import type { AdminUser } from '@/types';

export interface AdminContextValue {
  user: AdminUser;
  setUser: (next: AdminUser) => void;
}

export const AdminContext = createContext<AdminContextValue | null>(null);

export function useAdmin(): AdminUser | null {
  return useContext(AdminContext)?.user ?? null;
}

export function useAdminSession(): AdminContextValue | null {
  return useContext(AdminContext);
}
