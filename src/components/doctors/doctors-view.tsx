'use client';

import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import type { Doctor, Speciality } from '@/types';
import { deleteDoctor, getDoctors, getSpecialities } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/field';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { EmptyState, PageHeader, SkeletonRows } from '@/components/ui/feedback';
import { Table, Td, Th } from '@/components/ui/table';
import { DoctorForm } from './doctor-form';

export function DoctorsView() {
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<Doctor[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [specialities, setSpecialities] = useState<Speciality[]>([]);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Doctor | null>(null);
  const [deleting, setDeleting] = useState<Doctor | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const specialityName = (id: string) => specialities.find((item) => item.id === id)?.name_en ?? id.slice(-6);

  const load = useCallback(async (nextPage = page, query = search) => {
    setLoading(true);
    try {
      const data = await getDoctors({ page: nextPage, query });
      setItems(data.items);
      setTotal(data.total);
      setPage(data.page);
    } catch {
      toast.error('Could not load doctors');
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    getSpecialities().then(setSpecialities).catch(() => undefined);
  }, []);

  useEffect(() => {
    load(1, '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleDelete = async () => {
    if (!deleting) return;
    setDeleteBusy(true);
    try {
      const ok = await deleteDoctor(deleting.id);
      if (ok) {
        toast.success('Doctor deleted');
        setDeleting(null);
        load(page, search);
      } else {
        toast.error('Doctor has appointments — cancel those first');
        setDeleting(null);
      }
    } catch {
      toast.error('Delete failed');
    } finally {
      setDeleteBusy(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Doctors"
        subtitle={`${total} doctor${total === 1 ? '' : 's'} in the directory`}
        action={
          <Button
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            <Plus size={16} /> Add doctor
          </Button>
        }
      />

      <Card>
        <CardContent className="border-b border-border">
          <form
            className="relative max-w-sm"
            onSubmit={(event) => {
              event.preventDefault();
              load(1, search);
            }}
          >
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <Input
              placeholder="Search by name, degree, area…"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="pl-9"
            />
          </form>
        </CardContent>

        <CardContent className="p-0">
          {loading ? (
            <div className="p-5">
              <SkeletonRows rows={5} />
            </div>
          ) : items.length === 0 ? (
            <EmptyState title="No doctors found" hint="Try a different search, or add a new doctor." />
          ) : (
            <Table>
              <thead>
                <tr>
                  <Th>Doctor</Th>
                  <Th>Speciality</Th>
                  <Th>Fee</Th>
                  <Th>Chamber</Th>
                  <Th>Days</Th>
                  <Th className="text-right">Actions</Th>
                </tr>
              </thead>
              <tbody>
                {items.map((doctor) => (
                  <tr key={doctor.id}>
                    <Td>
                      <div className="flex items-center gap-3">
                        {doctor.photo ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={doctor.photo} alt="" className="h-9 w-9 rounded-full object-cover" />
                        ) : (
                          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-soft text-xs font-bold text-primary-strong">
                            {doctor.name_en.slice(0, 2).toUpperCase()}
                          </span>
                        )}
                        <div>
                          <p className="font-medium">{doctor.name_en}</p>
                          <p className="text-xs text-muted">{doctor.degrees.join(', ')}</p>
                        </div>
                      </div>
                    </Td>
                    <Td className="text-xs">{specialityName(doctor.specialityId)}</Td>
                    <Td>৳{doctor.fee}</Td>
                    <Td className="text-xs text-muted">
                      {[doctor.area, doctor.district].filter(Boolean).join(', ')}
                    </Td>
                    <Td className="text-xs text-muted">{doctor.schedule.map((row) => row.day).join(', ') || '—'}</Td>
                    <Td>
                      <div className="flex justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          aria-label="Edit"
                          onClick={() => {
                            setEditing(doctor);
                            setFormOpen(true);
                          }}
                        >
                          <Pencil size={15} />
                        </Button>
                        <Button variant="ghost" size="sm" aria-label="Delete" onClick={() => setDeleting(doctor)}>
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

        {total > items.length ? (
          <CardContent className="flex items-center justify-between border-t border-border text-sm">
            <span className="text-xs text-muted">
              Page {page} of {Math.max(1, Math.ceil(total / items.length))}
            </span>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => load(page - 1, search)}>
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={items.length === 0 || page * items.length >= total}
                onClick={() => load(page + 1, search)}
              >
                Next
              </Button>
            </div>
          </CardContent>
        ) : null}
      </Card>

      <DoctorForm
        open={formOpen}
        doctor={editing}
        specialities={specialities}
        onClose={() => setFormOpen(false)}
        onSaved={() => load(page, search)}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete doctor"
        message={`Remove ${deleting?.name_en ?? 'this doctor'} from the directory? This cannot be undone.`}
        loading={deleteBusy}
        onConfirm={handleDelete}
        onCancel={() => setDeleting(null)}
      />
    </>
  );
}
