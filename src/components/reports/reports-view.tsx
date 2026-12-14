'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Banknote, CalendarCheck2, Download, TrendingUp, Users } from 'lucide-react';
import type { Doctor, ReportSummary } from '@/types';
import { getDoctors, getReportSummary } from '@/lib/api';
import { AdminOnly } from '@/components/layout/admin-only';
import { useAdmin } from '@/components/layout/admin-context';
import { StatCard } from '@/components/dashboard/stat-card';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Field, Input, Select } from '@/components/ui/field';
import { EmptyState, PageHeader, SkeletonRows } from '@/components/ui/feedback';
import { Table, Td, Th } from '@/components/ui/table';

function csvEscape(value: string | number): string {
  const str = String(value);
  // Neutralize formula injection (=, +, -, @) and quote fields with commas/quotes/newlines.
  const safe = /^[=+\-@]/.test(str) ? `'${str}` : str;
  return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export function ReportsView() {
  const user = useAdmin();
  const isAdmin = user?.role === 'admin';

  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [doctorId, setDoctorId] = useState('');
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [report, setReport] = useState<ReportSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAdmin) return;
    getDoctors({ pageSize: 100 })
      .then((res) => setDoctors(res.items))
      .catch(() => undefined);
  }, [isAdmin]);

  useEffect(() => {
    if (!isAdmin) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    getReportSummary({
      from: from || undefined,
      to: to || undefined,
      doctorId: doctorId || undefined,
    })
      .then((data) => {
        if (!cancelled) setReport(data);
      })
      .catch(() => toast.error('Could not load report'))
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isAdmin, from, to, doctorId]);

  const handleExportCsv = () => {
    if (!report || report.byDoctor.length === 0) {
      toast.error('No rows to export');
      return;
    }
    const headers = [
      'Doctor',
      'Speciality',
      'Fee (BDT)',
      'Commission (%)',
      'Total Appointments',
      'Billable Appointments',
      'Gross Fees (BDT)',
      'Platform Income (BDT)',
    ];
    const rows = report.byDoctor.map((row) => [
      row.doctorName,
      row.specialityName,
      row.fee,
      row.commissionPercent,
      row.totalAppointments,
      row.billableAppointments,
      row.grossFees,
      row.platformIncome,
    ]);
    const csv = [headers, ...rows].map((r) => r.map(csvEscape).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `prime-doctors-report${from ? `-${from}` : ''}${to ? `-to-${to}` : ''}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AdminOnly title="Reports">
      <PageHeader
        title="Financial & Appointment Reports"
        subtitle="Doctor-wise commission income and booking breakdown (admin only)"
        action={
          <Button variant="outline" onClick={handleExportCsv} disabled={!report || report.byDoctor.length === 0}>
            <Download size={15} />
            Export CSV
          </Button>
        }
      />

      <Card className="mb-6">
        <CardContent className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-4">
          <Field label="From date" htmlFor="rep-from">
            <Input id="rep-from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          </Field>
          <Field label="To date" htmlFor="rep-to">
            <Input id="rep-to" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </Field>
          <Field label="Doctor" htmlFor="rep-doctor">
            <Select id="rep-doctor" value={doctorId} onChange={(e) => setDoctorId(e.target.value)}>
              <option value="">All doctors</option>
              {doctors.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name_en}
                </option>
              ))}
            </Select>
          </Field>
          <div className="flex items-end">
            <Button
              variant="outline"
              className="w-full"
              onClick={() => {
                setFrom('');
                setTo('');
                setDoctorId('');
              }}
            >
              Reset filters
            </Button>
          </div>
        </CardContent>
      </Card>

      {loading || !report ? (
        <SkeletonRows rows={5} />
      ) : (
        <>
          <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Total Appointments"
              value={report.totals.totalAppointments}
              icon={<Users size={18} />}
              hint={`${report.totals.pendingCount} pending · ${report.totals.cancelledCount} cancelled`}
            />
            <StatCard
              label="Billable Visits"
              value={report.totals.confirmedCount + report.totals.completedCount}
              icon={<CalendarCheck2 size={18} />}
              hint={`${report.totals.confirmedCount} confirmed · ${report.totals.completedCount} completed`}
            />
            <StatCard
              label="Gross Consultation Fees"
              value={`৳${report.totals.grossFees.toLocaleString()}`}
              icon={<Banknote size={18} />}
              hint="Confirmed & completed visits"
            />
            <StatCard
              label="Platform Commission"
              value={`৳${report.totals.platformIncome.toLocaleString()}`}
              icon={<TrendingUp size={18} />}
              hint="Net platform share"
            />
          </div>

          <Card>
            <CardHeader title="Doctor-wise breakdown" subtitle="Calculated from each doctor's current fee and commission rate" />
            <CardContent className="p-0">
              {report.byDoctor.length === 0 ? (
                <EmptyState title="No appointments in this range" />
              ) : (
                <Table>
                  <thead>
                    <tr>
                      <Th>Doctor</Th>
                      <Th>Speciality</Th>
                      <Th>Fee</Th>
                      <Th>Rate</Th>
                      <Th>Billable / Total</Th>
                      <Th className="text-right">Gross</Th>
                      <Th className="text-right">Platform Income</Th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.byDoctor.map((row) => (
                      <tr key={row.doctorId}>
                        <Td className="font-medium">{row.doctorName}</Td>
                        <Td className="text-xs text-muted">{row.specialityName}</Td>
                        <Td>৳{row.fee}</Td>
                        <Td>{row.commissionPercent}%</Td>
                        <Td>
                          {row.billableAppointments} / {row.totalAppointments}
                        </Td>
                        <Td className="text-right">৳{row.grossFees.toLocaleString()}</Td>
                        <Td className="text-right font-semibold text-primary-strong">
                          ৳{row.platformIncome.toLocaleString()}
                        </Td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </AdminOnly>
  );
}
