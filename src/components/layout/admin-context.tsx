'use client';

import { createContext, useContext } from 'react';
import type { AdminUser } from '@/types';

export const AdminContext = createContext<AdminUser | null>(null);

export function useAdmin(): AdminUser | null {
  return useContext(AdminContext);
}
