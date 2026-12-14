'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { getAdmin } from '@/lib/api';
import { AdminContext } from './admin-context';
import { Skeleton } from '@/components/ui/feedback';
import type { AdminUser } from '@/types';

/** Fetches the signed-in admin; redirects to /login when absent. */
export function AuthGate({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<AdminUser | null | 'loading'>('loading');

  useEffect(() => {
    let cancelled = false;
    getAdmin()
      .then((found) => {
        if (cancelled) return;
        if (!found) {
          router.replace('/login');
          return;
        }
        setUser(found);
      })
      .catch(() => {
        if (!cancelled) router.replace('/login');
      });
    return () => {
      cancelled = true;
    };
  }, [router]);

  if (user === 'loading') {
    return (
      <div className="flex min-h-dvh items-center justify-center p-8">
        <div className="w-full max-w-md space-y-4">
          <Skeleton className="h-10 w-2/3" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      </div>
    );
  }

  if (!user) return null;

  return <AdminContext.Provider value={{ user, setUser }}>{children}</AdminContext.Provider>;
}
