'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Activity,
  CalendarDays,
  FileText,
  HeartPulse,
  LayoutDashboard,
  MessageSquare,
  Percent,
  Stethoscope,
  Users,
  X,
} from 'lucide-react';

const NAV = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/appointments', label: 'Appointments', icon: CalendarDays },
  { href: '/doctors', label: 'Doctors', icon: Stethoscope },
  { href: '/specialities', label: 'Specialities', icon: HeartPulse },
  { href: '/symptoms', label: 'Symptoms', icon: Activity },
  { href: '/messages', label: 'Messages', icon: MessageSquare },
  { href: '/staff', label: 'Staff', icon: Users },
  { href: '/commissions', label: 'Commissions', icon: Percent },
  { href: '/cms', label: 'CMS', icon: FileText },
];

export function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const pathname = usePathname();

  const isActive = (href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href));

  return (
    <>
      {open ? <div className="fixed inset-0 z-30 bg-navy/40 md:hidden" onClick={onClose} /> : null}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-60 flex-col bg-surface transition-transform md:translate-x-0 ${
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
          {NAV.map(({ href, label, icon: Icon }) => (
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

        <div className="border-t border-border px-5 py-3">
          <p className="text-[11px] leading-relaxed text-muted">Connected to Prime Doctors API on port 4000.</p>
        </div>
      </aside>
    </>
  );
}
