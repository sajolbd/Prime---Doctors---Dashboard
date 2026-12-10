'use client';

import { useState, type ReactNode } from 'react';
import { AuthGate } from '@/components/layout/auth-gate';
import { Sidebar } from '@/components/layout/sidebar';
import { Topbar } from '@/components/layout/topbar';

export default function PanelLayout({ children }: { children: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <AuthGate>
      <div className="min-h-dvh">
        <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
        <div className="md:pl-60">
          <Topbar onMenu={() => setMenuOpen(true)} />
          <main className="mx-auto w-full max-w-6xl px-4 py-6 md:px-6">{children}</main>
        </div>
      </div>
    </AuthGate>
  );
}
