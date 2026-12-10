'use client';

import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Check, Hash, X, CheckCheck } from 'lucide-react';
import type { Appointment, AppointmentStatus } from '@/types';
import { getAllAppointments, setAppointmentSerial, setAppointmentStatus } from '@/lib/api';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Field, Input, Select } from '@/components/ui/field';
import { EmptyState, PageHeader, SkeletonRows } from '@/components/ui/feedback';
import { Modal } from '@/components/ui/modal';
import { Table, Td, Th } from '@/components/ui/table';

const FILTERS: Array<{ value: 'all' | AppointmentStatus; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
];

export function AppointmentsView() {
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<Appointment[]>([]);
  const [filter, setFilter] = useState<'all' | AppointmentStatus>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [serialTarget, setSerialTarget] = useState<Appointment | null>(null);
  const [serialDraft, setSerialDraft] = useState('');
  const [serialBusy, setSerialBusy] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    getAllAppointments()
      .then(setItems)
      .catch(() => toast.error('Could not load appointments'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(load, [load]);

  const updateStatus = async (id: string, status: AppointmentStatus) => {
    setBusyId(id);
    const updated = await setAppointmentStatus(id, status);
    setBusyId(null);
    if (updated) {
      toast.success(`Marked ${status}`);
      setItems((previous) => previous.map((item) => (item.id === id ? { ...item, status } : item)));
    } else {
      toast.error('Could not update appointment');
    }
  };

  const openSerial = (item: Appointment) => {
    setSerialTarget(item);
    setSerialDraft(String(item.serial));
  };

  const saveSerial = async () => {
    if (!serialTarget) return;
    const serial = Number(serialDraft);
    if (!Number.isInteger(serial) || serial < 1) {
      toast.error('Serial must be a whole number of 1 or more');
      return;
    }
    setSerialBusy(true);
    const updated = await setAppointmentSerial(serialTarget.id, serial);
    setSerialBusy(false);
    if (updated) {
      toast.success(`Serial set to #${updated.serial}`);
      setItems((previous) =>
        previous.map((item) => (item.id === updated.id ? { ...item, serial: updated.serial } : item)),
      );
      setSerialTarget(null);
    } else {
      toast.error('Could not set serial');
    }
  };

  const visible = filter === 'all' ? items : items.filter((item) => item.status === filter);

  return (
    <>
      <PageHeader title="Appointments" subtitle="Bookings across every doctor — confirm, complete or cancel" />

      <Card>
        <CardContent className="flex flex-wrap gap-2 border-b border-border">
          {FILTERS.map((item) => (
            <button
              key={item.value}
              onClick={() => setFilter(item.value)}
              className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                filter === item.value ? 'bg-primary text-primary-foreground' : 'bg-primary-soft/60 text-muted hover:text-foreground'
              }`}
            >
              {item.label} ({item.value === 'all' ? items.length : items.filter((a) => a.status === item.value).length})
            </button>
          ))}
          <Select
            value=""
            onChange={() => undefined}
            className="ml-auto hidden w-44"
            aria-hidden="true"
            tabIndex={-1}
          />
        </CardContent>

        <CardContent className="p-0">
          {loading ? (
            <div className="p-5">
              <SkeletonRows rows={6} />
            </div>
          ) : visible.length === 0 ? (
            <EmptyState title="No appointments here" hint="Try another filter." />
          ) : (
            <Table>
              <thead>
                <tr>
                  <Th>Patient</Th>
                  <Th>Doctor</Th>
                  <Th>When</Th>
                  <Th>Mode</Th>
                  <Th>Status</Th>
                  <Th className="text-right">Actions</Th>
                </tr>
              </thead>
              <tbody>
                {visible.map((item) => (
                  <tr key={item.id}>
                    <Td>
                      <p className="font-medium">{item.patientName}</p>
                      <p className="text-xs text-muted">
                        {item.phone} · {item.age ? `${item.age}y · ` : ''}
                        {item.problem}
                      </p>
                    </Td>
                    <Td className="text-xs text-muted">{item.doctorId.slice(-6)}</Td>
                    <Td>
                      <p className="whitespace-nowrap">{item.date}</p>
                      <p className="text-xs text-muted">
                        {item.slot} · #{item.serial}
                      </p>
                    </Td>
                    <Td className="text-xs capitalize">{item.mode}</Td>
                    <Td>
                      <Badge value={item.status} />
                    </Td>
                    <Td>
                      <div className="flex justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          title="Set serial number"
                          disabled={busyId === item.id}
                          onClick={() => openSerial(item)}
                        >
                          <Hash size={15} className="text-muted" />
                        </Button>
                        {item.status !== 'confirmed' && item.status !== 'completed' ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            title="Confirm"
                            disabled={busyId === item.id}
                            onClick={() => updateStatus(item.id, 'confirmed')}
                          >
                            <Check size={15} className="text-primary-strong" />
                          </Button>
                        ) : null}
                        {item.status === 'confirmed' ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            title="Mark completed"
                            disabled={busyId === item.id}
                            onClick={() => updateStatus(item.id, 'completed')}
                          >
                            <CheckCheck size={15} className="text-navy" />
                          </Button>
                        ) : null}
                        {item.status !== 'cancelled' && item.status !== 'completed' ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            title="Cancel"
                            disabled={busyId === item.id}
                            onClick={() => updateStatus(item.id, 'cancelled')}
                          >
                            <X size={15} className="text-danger" />
                          </Button>
                        ) : null}
                      </div>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Modal
        open={serialTarget !== null}
        onClose={() => setSerialTarget(null)}
        title="Set serial number"
        footer={
          <>
            <Button variant="outline" onClick={() => setSerialTarget(null)}>
              Cancel
            </Button>
            <Button disabled={serialBusy} onClick={() => void saveSerial()}>
              {serialBusy ? 'Saving…' : 'Save serial'}
            </Button>
          </>
        }
      >
        <p className="text-sm text-muted">
          {serialTarget
            ? `${serialTarget.patientName} — ${serialTarget.date} · ${serialTarget.slot}`
            : ''}
        </p>
        <div className="mt-3">
          <Field label="Serial number" htmlFor="serial-input">
            <Input
              id="serial-input"
              type="number"
              min={1}
              step={1}
              value={serialDraft}
              onChange={(event) => setSerialDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') void saveSerial();
              }}
              autoFocus
            />
          </Field>
        </div>
        <p className="mt-2 text-xs text-muted">
          The patient sees this number on their &quot;My appointments&quot; page.
        </p>
      </Modal>
    </>
  );
}
