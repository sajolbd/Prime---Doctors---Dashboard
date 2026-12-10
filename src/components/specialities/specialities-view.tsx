'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import type { Speciality } from '@/types';
import { deleteSpeciality, getSpecialities } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { EmptyState, PageHeader, SkeletonRows } from '@/components/ui/feedback';
import { Table, Td, Th } from '@/components/ui/table';
import { SpecialityForm } from './speciality-form';

export function SpecialitiesView() {
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<Speciality[]>([]);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Speciality | null>(null);
  const [deleting, setDeleting] = useState<Speciality | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const load = () => {
    setLoading(true);
    getSpecialities()
      .then(setItems)
      .catch(() => toast.error('Could not load specialities'))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const handleDelete = async () => {
    if (!deleting) return;
    setDeleteBusy(true);
    try {
      const ok = await deleteSpeciality(deleting.id);
      if (ok) {
        toast.success('Speciality deleted');
        load();
      } else {
        toast.error('Speciality is in use by doctors');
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
        title="Specialities"
        subtitle="Departments patients can browse and filter by"
        action={
          <Button
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            <Plus size={16} /> Add speciality
          </Button>
        }
      />

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-5">
              <SkeletonRows rows={5} />
            </div>
          ) : items.length === 0 ? (
            <EmptyState title="No specialities yet" />
          ) : (
            <Table>
              <thead>
                <tr>
                  <Th>Name</Th>
                  <Th>Description</Th>
                  <Th>Icon</Th>
                  <Th className="text-right">Actions</Th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id}>
                    <Td>
                      <p className="font-medium">{item.name_en}</p>
                      <p className="text-xs text-muted">{item.name_bn}</p>
                    </Td>
                    <Td className="max-w-sm">
                      <p className="line-clamp-1 text-xs text-muted">{item.description_en}</p>
                    </Td>
                    <Td className="text-xs">{item.icon}</Td>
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

      <SpecialityForm
        open={formOpen}
        speciality={editing}
        onClose={() => setFormOpen(false)}
        onSaved={load}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete speciality"
        message={`Remove ${deleting?.name_en ?? 'this speciality'}? Doctors using it will keep working, but new ones cannot pick it.`}
        loading={deleteBusy}
        onConfirm={handleDelete}
        onCancel={() => setDeleting(null)}
      />
    </>
  );
}
