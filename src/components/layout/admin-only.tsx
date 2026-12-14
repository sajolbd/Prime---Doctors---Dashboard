'use client';

import type { ReactNode } from 'react';
import { ShieldAlert } from 'lucide-react';
import { useAdmin } from './admin-context';
import { Card, CardContent } from '@/components/ui/card';
import { EmptyState, PageHeader } from '@/components/ui/feedback';

export function AdminOnly({ title, children }: { title: string; children: ReactNode }) {
  const user = useAdmin();

  if (user?.role !== 'admin') {
    return (
      <>
        <PageHeader title={title} />
        <Card>
          <CardContent className="py-10">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-danger/10 text-danger">
              <ShieldAlert size={22} />
            </div>
            <EmptyState
              title="Admin access required"
              hint={`Signed in as "${user?.username ?? 'staff'}" (${user?.role ?? 'staff'}). Only administrators can access ${title.toLowerCase()}.`}
            />
          </CardContent>
        </Card>
      </>
    );
  }

  return <>{children}</>;
}
