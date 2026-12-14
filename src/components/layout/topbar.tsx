'use client';

import Link from 'next/link';
import { LogOut, Menu, UserCog } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { adminLogout } from '@/lib/api';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useAdmin } from './admin-context';

export function Topbar({ onMenu }: { onMenu: () => void }) {
  const user = useAdmin();
  const router = useRouter();

  const handleLogout = async () => {
    await adminLogout();
    router.replace('/login');
  };

  return (
    <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-border bg-surface px-4 py-3 md:px-6">
      <div className="flex items-center gap-3">
        <button className="rounded-lg p-1.5 text-muted hover:bg-primary-soft md:hidden" onClick={onMenu} aria-label="Open menu">
          <Menu size={20} />
        </button>
        <div>
          <p className="text-sm font-semibold text-navy">Admin Dashboard</p>
          <p className="text-[11px] text-muted">Prime Doctors control panel</p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <Link href="/account" className="hidden items-center gap-2.5 rounded-xl px-2 py-1 text-right hover:bg-primary-soft/60 sm:flex">
          <div>
            <p className="text-xs font-semibold text-foreground">{user?.name || user?.username}</p>
            <p className="text-[11px] text-muted">@{user?.username}</p>
          </div>
          {user?.role ? <Badge value={user.role} /> : null}
        </Link>
        <Link
          href="/account"
          aria-label="Account settings"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border text-muted hover:bg-primary-soft hover:text-foreground sm:hidden"
        >
          <UserCog size={15} />
        </Link>
        <Button variant="outline" size="sm" onClick={handleLogout}>
          <LogOut size={14} />
          Logout
        </Button>
      </div>
    </header>
  );
}
