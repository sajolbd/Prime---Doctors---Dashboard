'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Activity,
  BarChart3,
  CalendarDays,
  ClipboardList,
  FileText,
  HeartPulse,
  LayoutDashboard,
  MessageSquare,
  Percent,
  ShieldCheck,
  Stethoscope,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import { useAdmin } from './admin-context';
import type { AdminPermission } from '@/types';

interface NavItem {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  adminOnly?: boolean;
  permission?: AdminPermission;
}

const NAV: NavItem[] = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/appointments', label: 'Appointments', icon: CalendarDays, permission: 'appointments' },
  { href: '/doctors', label: 'Doctors', icon: Stethoscope, permission: 'doctors' },
  { href: '/specialities', label: 'Specialities', icon: HeartPulse, permission: 'specialities' },
  { href: '/symptoms', label: 'Symptoms', icon: Activity, permission: 'symptoms' },
  { href: '/messages', label: 'Messages', icon: MessageSquare, permission: 'messages' },
  { href: '/cms', label: 'CMS', icon: FileText, permission: 'cms' },
  { href: '/reports', label: 'Reports', icon: BarChart3, adminOnly: true },
  { href: '/commissions', label: 'Commissions', icon: Percent, adminOnly: true },
  { href: '/admins', label: 'Admin Management', icon: Users, adminOnly: true },
  { href: '/audit-logs', label: 'Audit Logs', icon: ClipboardList, adminOnly: true },
  { href: '/account', label: 'My Account', icon: UserCog },
];

export function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const pathname = usePathname();
  const user = useAdmin();
  const isAdmin = user?.role === 'admin';

  const visibleNav = NAV.filter((item) => {
    if (item.adminOnly) return isAdmin;
    if (item.permission && !isAdmin && user?.permissions) {
      return user.permissions.includes(item.permission);
    }
    return true;
  });
  const isActive = (href: string) =>
    href === '/'
      ? pathname === '/'
      : href === '/admins'
        ? pathname.startsWith('/admins') || pathname.startsWith('/staff')
        : pathname.startsWith(href);

  return (
    <>
      {open ? <div className="fixed inset-0 z-30 bg-navy/40 md:hidden" onClick={onClose} /> : null}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-60 flex-col border-r border-border bg-surface transition-transform md:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <Stethoscope size={18} />
            </span>
            <span className="text-sm font-bold text-navy">PrimeDoctors</span>
          </Link>
          <button className="rounded-lg p-1 text-muted hover:bg-primary-soft md:hidden" onClick={onClose} aria-label="Close menu">
            <X size={18} />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {visibleNav.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              onClick={onClose}
              className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
                isActive(href) ? 'bg-primary-soft text-primary-strong' : 'text-muted hover:bg-primary-soft/60 hover:text-foreground'
              }`}
            >
              <Icon size={17} />
              {label}
            </Link>
          ))}
        </nav>

        <div className="border-t border-border px-4 py-3">
          <div className="flex items-center gap-2 text-xs font-medium text-foreground">
            <ShieldCheck size={15} className="shrink-0 text-primary" />
            <span className="truncate">{isAdmin ? 'Administrator access' : 'Staff access'}</span>
          </div>
          <p className="mt-0.5 text-[11px] text-muted">@{user?.username}</p>
        </div>
      </aside>
    </>
  );
}
