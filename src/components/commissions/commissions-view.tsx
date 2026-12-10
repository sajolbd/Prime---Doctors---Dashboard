'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import type { Doctor } from '@/types';
import { getCommissions, getDoctors, setCommission } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/field';
import { EmptyState, PageHeader, SkeletonRows } from '@/components/ui/feedback';
import { Table, Td, Th } from '@/components/ui/table';
import { useAdmin } from '@/components/layout/admin-context';

function CommissionRow({
  doctor,
  percent,
  onSaved,
}: {
  doctor: Doctor;
  percent: number | undefined;
  onSaved: (id: string, percent: number) => void;
}) {
  const [value, setValue] = useState(String(percent ?? 20));
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    const percentNumber = Number(value);
    if (Number.isNaN(percentNumber) || percentNumber < 0 || percentNumber > 90) {
      toast.error('Commission must be between 0 and 90');
      return;
    }
    setSaving(true);
    try {
      await setCommission(doctor.id, percentNumber);
      toast.success(`${doctor.name_en}: ${percentNumber}% saved`);
      onSaved(doctor.id, percentNumber);
    } catch {
      toast.error('Could not save commission');
    } finally {
      setSaving(false);
    }
  };

  return (
    <tr>
      <Td>
        <p className="font-medium">{doctor.name_en}</p>
        <p className="text-xs text-muted">{doctor.degrees.join(', ')}</p>
      </Td>
      <Td>৳{doctor.fee}</Td>
      <Td>
        <div className="flex items-center justify-end gap-2">
          <Input
            type="number"
            min={0}
            max={90}
            value={value}
            onChange={(event) => setValue(event.target.value)}
            className="w-20 text-right"
          />
          <span className="text-xs text-muted">%</span>
          <Button size="sm" variant="outline" onClick={handleSave} disabled={saving}>
            {saving ? '…' : 'Save'}
          </Button>
        </div>
      </Td>
    </tr>
  );
}

export function CommissionsView() {
  const user = useAdmin();
  const isAdmin = user?.role === 'admin';

  const [loading, setLoading] = useState(true);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [rates, setRates] = useState<Record<string, number>>({});

  const load = () => {
    setLoading(true);
    Promise.all([getDoctors({ pageSize: 100 }), getCommissions()])
      .then(([paged, map]) => {
        setDoctors(paged.items);
        setRates(map);
      })
      .catch(() => toast.error('Could not load commissions'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (isAdmin) load();
    else setLoading(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin]);

  if (!isAdmin) {
    return (
      <>
        <PageHeader title="Commissions" />
        <Card>
          <CardContent>
            <EmptyState
              title="Admins only"
              hint={`Signed in as "${user?.username}" (staff). Ask an admin to adjust commission rates.`}
            />
          </CardContent>
        </Card>
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Commissions"
        subtitle="Platform share per doctor — the rest of the fee goes to the doctor"
      />

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-5">
              <SkeletonRows rows={6} />
            </div>
          ) : doctors.length === 0 ? (
            <EmptyState title="No doctors yet" />
          ) : (
            <Table>
              <thead>
                <tr>
                  <Th>Doctor</Th>
                  <Th>Consultation fee</Th>
                  <Th className="text-right">Commission</Th>
                </tr>
              </thead>
              <tbody>
                {doctors.map((doctor) => (
                  <CommissionRow
                    key={doctor.id}
                    doctor={doctor}
                    percent={rates[doctor.id]}
                    onSaved={(id, percent) => setRates((previous) => ({ ...previous, [id]: percent }))}
                  />
                ))}
              </tbody>
            </Table>
          )}
        </CardContent>
      </Card>
    </>
  );
}
