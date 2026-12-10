'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import type { Speciality, Symptom } from '@/types';
import { deleteSymptom, getSpecialities, getSymptoms } from '@/lib/api';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { EmptyState, PageHeader, SkeletonRows } from '@/components/ui/feedback';
import { Table, Td, Th } from '@/components/ui/table';
import { SymptomForm } from './symptom-form';

export function SymptomsView() {
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<Symptom[]>([]);
  const [specialities, setSpecialities] = useState<Speciality[]>([]);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Symptom | null>(null);
  const [deleting, setDeleting] = useState<Symptom | null>(null);

  const load = () => {
    setLoading(true);
    Promise.all([getSymptoms(), getSpecialities()])
      .then(([list, specs]) => {
        setItems(list);
        setSpecialities(specs);
      })
      .catch(() => toast.error('Could not load symptoms'))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const specName = (id: string) => specialities.find((item) => item.id === id)?.name_en ?? id.slice(-6);

  const handleDelete = async () => {
    if (!deleting) return;
    try {
      await deleteSymptom(deleting.id);
      toast.success('Symptom deleted');
      load();
    } catch {
      toast.error('Delete failed');
    } finally {
      setDeleting(null);
    }
  };

  return (
    <>
      <PageHeader
        title="Symptoms"
        subtitle="Keyword triage that routes patients to the right speciality"
        action={
          <Button
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            <Plus size={16} /> Add symptom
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
            <EmptyState title="No symptoms yet" />
          ) : (
            <Table>
              <thead>
                <tr>
                  <Th>Keywords (EN)</Th>
                  <Th>Keywords (BN)</Th>
                  <Th>Speciality</Th>
                  <Th>Flags</Th>
                  <Th className="text-right">Actions</Th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id}>
                    <Td className="max-w-xs text-xs">{item.keywords_en.join(', ')}</Td>
                    <Td className="max-w-xs text-xs text-muted">{item.keywords_bn.join(', ')}</Td>
                    <Td className="text-xs">{specName(item.specialityId)}</Td>
                    <Td>
                      <div className="flex gap-1">
                        {item.emergency ? <Badge value="emergency" className="bg-danger-soft text-danger" /> : null}
                        {item.popular ? <Badge value="popular" /> : null}
                        {!item.emergency && !item.popular ? <span className="text-xs text-muted">—</span> : null}
                      </div>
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

      <SymptomForm
        open={formOpen}
        symptom={editing}
        specialities={specialities}
        onClose={() => setFormOpen(false)}
        onSaved={load}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete symptom"
        message="Remove this symptom rule? Patients describing it will no longer be routed."
        onConfirm={handleDelete}
        onCancel={() => setDeleting(null)}
      />
    </>
  );
}
