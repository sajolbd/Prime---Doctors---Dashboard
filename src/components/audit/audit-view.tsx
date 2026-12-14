'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { RefreshCw } from 'lucide-react';
import type { AuditLogEntry } from '@/types';
import { getAuditLogs } from '@/lib/api';
import { AdminOnly } from '@/components/layout/admin-only';
import { useAdmin } from '@/components/layout/admin-context';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { EmptyState, PageHeader, SkeletonRows } from '@/components/ui/feedback';
import { Select } from '@/components/ui/field';
import { Table, Td, Th } from '@/components/ui/table';

const ACTION_OPTIONS = [
  { value: '', label: 'All actions' },
  { value: 'admin.login', label: 'Admin login' },
  { value: 'admin.logout', label: 'Admin logout' },
  { value: 'admin.password_changed', label: 'Password changed' },
  { value: 'staff.created', label: 'Account created' },
  { value: 'staff.updated', label: 'Account updated' },
  { value: 'staff.promoted', label: 'Promoted to admin' },
  { value: 'staff.demoted', label: 'Demoted to staff' },
  { value: 'staff.activated', label: 'Account activated' },
  { value: 'staff.suspended', label: 'Account suspended' },
  { value: 'staff.password_reset', label: 'Password reset' },
  { value: 'staff.deleted', label: 'Account deleted' },
  { value: 'commission.updated', label: 'Commission updated' },
  { value: 'appointment.status_changed', label: 'Appointment status' },
  { value: 'appointment.serial_updated', label: 'Appointment serial' },
];

export function AuditView() {
  const user = useAdmin();
  const isAdmin = user?.role === 'admin';

  const [action, setAction] = useState('');
  const [items, setItems] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const load = (selectedAction = action) => {
    if (!isAdmin) {
      setLoading(false);
      return;
    }
    setLoading(true);
    getAuditLogs(selectedAction || undefined)
      .then(setItems)
      .catch(() => toast.error('Could not load audit logs'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load(action);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin, action]);

  return (
    <AdminOnly title="Audit Logs">
      <PageHeader
        title="Admin Audit Logs"
        subtitle="Track who logged in, modified staff, updated commissions, or changed appointments"
        action={
          <div className="flex items-center gap-2">
            <Select value={action} onChange={(e) => setAction(e.target.value)} aria-label="Filter by action">
              {ACTION_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </Select>
            <Button variant="outline" onClick={() => load(action)}>
              <RefreshCw size={15} />
              Refresh
            </Button>
          </div>
        }
      />

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-5">
              <SkeletonRows rows={6} />
            </div>
          ) : items.length === 0 ? (
            <EmptyState title="No audit events yet" hint="Admin and staff actions will appear here automatically." />
          ) : (
            <Table>
              <thead>
                <tr>
                  <Th>Time</Th>
                  <Th>Actor</Th>
                  <Th>Role</Th>
                  <Th>Action</Th>
                  <Th>Target</Th>
                  <Th>Details</Th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id}>
                    <Td className="whitespace-nowrap text-xs text-muted">
                      {new Date(item.createdAt).toLocaleString()}
                    </Td>
                    <Td className="font-medium">@{item.actorUsername}</Td>
                    <Td>
                      <Badge value={item.actorRole} />
                    </Td>
                    <Td className="font-mono text-xs">{item.action}</Td>
                    <Td className="text-xs">{item.target || '—'}</Td>
                    <Td className="text-xs text-muted">{item.details || '—'}</Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </CardContent>
      </Card>
    </AdminOnly>
  );
}
