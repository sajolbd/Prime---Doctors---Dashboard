'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import {
  CalendarDays,
  CheckCircle2,
  MessageSquare,
  Stethoscope,
  XCircle,
} from 'lucide-react';
import { getAllAppointments, getChatSessions, getDoctors } from '@/lib/api';
import type { Appointment, ChatSession } from '@/types';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { PageHeader, SkeletonRows } from '@/components/ui/feedback';
import { Table, Td, Th } from '@/components/ui/table';
import { StatusBadge } from '@/components/ui/badge';
import { StatCard } from '@/components/dashboard/stat-card';

export function OverviewView() {
  const [loading, setLoading] = useState(true);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [doctorCount, setDoctorCount] = useState(0);
  const [openChats, setOpenChats] = useState<ChatSession[]>([]);

  useEffect(() => {
    let cancelled = false;
    Promise.all([getAllAppointments(), getDoctors({ pageSize: 1 }), getChatSessions()])
      .then(([all, doctors, chats]) => {
        if (cancelled) return;
        setAppointments(all);
        setDoctorCount(doctors.total);
        setOpenChats(chats.filter((chat) => chat.status === 'open'));
      })
      .catch(() => toast.error('Could not load dashboard data'))
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const pending = appointments.filter((item) => item.status === 'pending').length;
  const confirmed = appointments.filter((item) => item.status === 'confirmed').length;
  const cancelled = appointments.filter((item) => item.status === 'cancelled').length;
  const recent = [...appointments]
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
    .slice(0, 6);

  if (loading) {
    return (
      <>
        <PageHeader title="Dashboard" subtitle="Live overview of your Prime Doctors operation" />
        <SkeletonRows rows={5} />
      </>
    );
  }

  return (
    <>
      <PageHeader title="Dashboard" subtitle="Live overview of your Prime Doctors operation" />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Doctors" value={doctorCount} icon={<Stethoscope size={18} />} hint="Active in directory" />
        <StatCard label="Pending" value={pending} icon={<CalendarDays size={18} />} hint="Appointments to confirm" />
        <StatCard label="Confirmed" value={confirmed} icon={<CheckCircle2 size={18} />} hint="Upcoming visits" />
        <StatCard
          label="Open chats"
          value={openChats.length}
          icon={<MessageSquare size={18} />}
          hint={`${cancelled} cancelled all-time`}
        />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title="Recent appointments" subtitle="Latest 6 bookings across all doctors" />
          <CardContent className="p-0">
            {recent.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-muted">No appointments yet.</p>
            ) : (
              <Table>
                <thead>
                  <tr>
                    <Th>Patient</Th>
                    <Th>Doctor</Th>
                    <Th>Date</Th>
                    <Th>Status</Th>
                  </tr>
                </thead>
                <tbody>
                  {recent.map((item) => (
                    <tr key={item.id}>
                      <Td>
                        <p className="font-medium">{item.patientName}</p>
                        <p className="text-xs text-muted">{item.phone}</p>
                      </Td>
                      <Td>
                        <p className="text-xs text-muted">{item.doctorId.slice(-6)}</p>
                      </Td>
                      <Td>
                        <p className="whitespace-nowrap">{item.date}</p>
                        <p className="text-xs text-muted">{item.slot}</p>
                      </Td>
                      <Td>
                        <StatusBadge status={item.status} />
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader title="Open chat sessions" subtitle="Patient conversations awaiting reply" />
          <CardContent className="space-y-3">
            {openChats.length === 0 ? (
              <p className="py-4 text-center text-sm text-muted">No open chats.</p>
            ) : (
              openChats.slice(0, 5).map((chat) => (
                <div key={chat.id} className="flex items-start justify-between gap-2 rounded-xl border border-border p-3">
                  <div>
                    <p className="text-sm font-medium">{chat.patientName}</p>
                    <p className="line-clamp-1 text-xs text-muted">{chat.contextProblem}</p>
                  </div>
                  {chat.agentUnread > 0 ? (
                    <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-cta px-1.5 text-[11px] font-bold text-white">
                      {chat.agentUnread}
                    </span>
                  ) : (
                    <XCircle size={16} className="text-muted" />
                  )}
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
