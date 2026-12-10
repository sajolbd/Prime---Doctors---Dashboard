'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import type { DemoStaff } from '@/types';
import { deleteStaff, getStaff } from '@/lib/api';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { EmptyState, PageHeader, SkeletonRows } from '@/components/ui/feedback';
import { Table, Td, Th } from '@/components/ui/table';
import { StaffForm } from './staff-form';

export function StaffView() {
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<DemoStaff[]>([]);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<DemoStaff | null>(null);
  const [deleting, setDeleting] = useState<DemoStaff | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const load = () => {
    setLoading(true);
    getStaff()
      .then(setItems)
      .catch(() => toast.error('Could not load staff'))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const handleDelete = async () => {
    if (!deleting) return;
    setDeleteBusy(true);
    try {
      const ok = await deleteStaff(deleting.id);
      if (ok) {
        toast.success('Staff removed');
        load();
      } else {
        toast.error('Cannot remove the last admin account');
      }
      setDeleting(null);
    } catch {
      toast.error('Delete failed');
    } finally {
      setDeleteBusy(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Staff"
        subtitle="Panel accounts — admins see everything, staff have limited access"
        action={
          <Button
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            <Plus size={16} /> Add staff
          </Button>
        }
      />

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-5">
              <SkeletonRows rows={4} />
            </div>
          ) : items.length === 0 ? (
            <EmptyState title="No staff yet" />
          ) : (
            <Table>
              <thead>
                <tr>
                  <Th>Name</Th>
                  <Th>Username</Th>
                  <Th>Role</Th>
                  <Th>Phone</Th>
                  <Th>Status</Th>
                  <Th className="text-right">Actions</Th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id}>
                    <Td className="font-medium">{item.name}</Td>
                    <Td className="text-xs">{item.username ?? '—'}</Td>
                    <Td>
                      <Badge value={item.role} />
                    </Td>
                    <Td className="text-xs">{item.phone}</Td>
                    <Td>
                      <Badge value={item.active ? 'active' : 'inactive'} />
                    </Td>
                    <Td>
                      <div className="flex justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          aria-label="Edit"
                          onClick={() => {
                            setEditing(item);
                            setFormOpen(true);
                          }}
                        >
                          <Pencil size={15} />
                        </Button>
                        <Button variant="ghost" size="sm" aria-label="Delete" onClick={() => setDeleting(item)}>
                          <Trash2 size={15} className="text-danger" />
                        </Button>
                      </div>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </CardContent>
      </Card>

      <StaffForm open={formOpen} staff={editing} onClose={() => setFormOpen(false)} onSaved={load} />

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Remove staff"
        message={`Remove ${deleting?.name ?? 'this account'}? They will no longer be able to sign in.`}
        loading={deleteBusy}
        onConfirm={handleDelete}
        onCancel={() => setDeleting(null)}
      />
    </>
  );
}
