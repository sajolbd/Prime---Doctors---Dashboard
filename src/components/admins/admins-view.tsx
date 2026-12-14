'use client';

import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import {
  Ban,
  CheckCircle2,
  KeyRound,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  ShieldOff,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react';
import type { DemoStaff } from '@/types';
import { changeStaffRole, deleteStaff, getStaff, toggleStaffStatus } from '@/lib/api';
import { AdminOnly } from '@/components/layout/admin-only';
import { useAdmin } from '@/components/layout/admin-context';
import { StatCard } from '@/components/dashboard/stat-card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { EmptyState, PageHeader, SkeletonRows } from '@/components/ui/feedback';
import { Input, Select } from '@/components/ui/field';
import { Table, Td, Th } from '@/components/ui/table';
import { AdminForm } from './admin-form';
import { ResetPasswordModal } from './reset-password-modal';

type ConfirmAction =
  | { type: 'delete'; target: DemoStaff }
  | { type: 'status'; target: DemoStaff; nextActive: boolean }
  | { type: 'role'; target: DemoStaff; nextRole: 'admin' | 'staff' };

function formatLastLogin(iso?: string): string {
  if (!iso) return 'Never';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Never';
  return date.toLocaleString();
}

export function AdminsView() {
  const currentUser = useAdmin();
  const isAdmin = currentUser?.role === 'admin';

  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<DemoStaff[]>([]);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | 'admin' | 'staff'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<DemoStaff | null>(null);
  const [resetTarget, setResetTarget] = useState<DemoStaff | null>(null);
  const [confirmAction, setConfirmAction] = useState<ConfirmAction | null>(null);
  const [actionBusy, setActionBusy] = useState(false);

  const load = () => {
    if (!isAdmin) {
      setLoading(false);
      return;
    }
    setLoading(true);
    getStaff()
      .then(setItems)
      .catch(() => toast.error('Could not load admin accounts'))
      .finally(() => setLoading(false));
  };

  useEffect(load, [isAdmin]);

  const stats = useMemo(() => {
    const admins = items.filter((i) => i.role === 'admin');
    const activeAdmins = admins.filter((i) => i.active);
    const staff = items.filter((i) => i.role === 'staff');
    const suspended = items.filter((i) => !i.active);
    return {
      totalAdmins: admins.length,
      activeAdmins: activeAdmins.length,
      totalStaff: staff.length,
      suspended: suspended.length,
    };
  }, [items]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (roleFilter !== 'all' && item.role !== roleFilter) return false;
      if (statusFilter === 'active' && !item.active) return false;
      if (statusFilter === 'inactive' && item.active) return false;
      if (q) {
        const hay = `${item.name} ${item.username ?? ''} ${item.phone}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, search, roleFilter, statusFilter]);

  const executeConfirmedAction = async () => {
    if (!confirmAction) return;
    setActionBusy(true);
    try {
      if (confirmAction.type === 'delete') {
        await deleteStaff(confirmAction.target.id);
        toast.success(`Removed @${confirmAction.target.username}`);
      } else if (confirmAction.type === 'status') {
        await toggleStaffStatus(confirmAction.target.id, confirmAction.nextActive);
        toast.success(
          confirmAction.nextActive
            ? `Activated @${confirmAction.target.username}`
            : `Suspended @${confirmAction.target.username}`,
        );
      } else if (confirmAction.type === 'role') {
        await changeStaffRole(confirmAction.target.id, confirmAction.nextRole);
        toast.success(`@${confirmAction.target.username} is now ${confirmAction.nextRole}`);
      }
      setConfirmAction(null);
      load();
    } catch (error) {
      const code = (error as { code?: string }).code;
      if (code === 'last_admin') toast.error('Cannot modify or remove the last active admin');
      else if (code === 'cannot_modify_self') toast.error('You cannot suspend, demote, or delete your own account');
      else toast.error('Action failed');
    } finally {
      setActionBusy(false);
    }
  };

  const confirmDialogProps = (() => {
    if (!confirmAction) return { title: '', message: '' };
    const name = `${confirmAction.target.name} (@${confirmAction.target.username})`;
    if (confirmAction.type === 'delete') {
      return {
        title: 'Delete account',
        message: `Permanently delete ${name}? They will immediately lose access to the dashboard.`,
      };
    }
    if (confirmAction.type === 'status') {
      return {
        title: confirmAction.nextActive ? 'Activate account' : 'Suspend account',
        message: confirmAction.nextActive
          ? `Re-enable dashboard login for ${name}?`
          : `Suspend ${name}? They will be blocked from signing in until reactivated.`,
      };
    }
    return {
      title: confirmAction.nextRole === 'admin' ? 'Promote to Admin' : 'Demote to Staff',
      message:
        confirmAction.nextRole === 'admin'
          ? `Grant full Administrator access (including Commissions, Reports, and Admin Management) to ${name}?`
          : `Demote ${name} to Staff? They will lose access to Admin-only modules.`,
    };
  })();

  return (
    <AdminOnly title="Admin Management">
      <PageHeader
        title="Admin Management"
        subtitle="Create administrators and staff, manage roles, assign module permissions, reset passwords, and control access"
        action={
          <Button
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            <Plus size={16} /> New Admin / Staff
          </Button>
        }
      />

      {/* Summary KPI Cards */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Admins"
          value={stats.totalAdmins}
          icon={<ShieldCheck size={18} />}
          hint={`${stats.activeAdmins} active right now`}
        />
        <StatCard
          label="Staff Accounts"
          value={stats.totalStaff}
          icon={<Users size={18} />}
          hint="Module-scoped access"
        />
        <StatCard
          label="Active Accounts"
          value={items.length - stats.suspended}
          icon={<UserCheck size={18} />}
          hint={`Out of ${items.length} total`}
        />
        <StatCard
          label="Suspended"
          value={stats.suspended}
          icon={<Ban size={18} />}
          hint="Login blocked"
        />
      </div>

      {/* Filter Bar */}
      <Card className="mb-4">
        <CardContent className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-4">
          <div className="relative sm:col-span-2">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, username, or phone…"
              className="pl-9"
            />
          </div>
          <Select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value as 'all' | 'admin' | 'staff')}>
            <option value="all">All roles</option>
            <option value="admin">Admins only</option>
            <option value="staff">Staff only</option>
          </Select>
          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as 'all' | 'active' | 'inactive')}>
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Suspended</option>
          </Select>
        </CardContent>
      </Card>

      {/* Accounts Table */}
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-5">
              <SkeletonRows rows={5} />
            </div>
          ) : filtered.length === 0 ? (
            <EmptyState title="No matching accounts" hint="Try adjusting your search or filters." />
          ) : (
            <Table>
              <thead>
                <tr>
                  <Th>Account</Th>
                  <Th>Role</Th>
                  <Th>Access</Th>
                  <Th>Phone</Th>
                  <Th>Last Login</Th>
                  <Th>Status</Th>
                  <Th className="text-right">Actions</Th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item) => {
                  const isSelf = item.id === currentUser?.id || item.username === currentUser?.username;
                  const permCount = item.permissions?.length ?? 0;

                  return (
                    <tr key={item.id}>
                      <Td>
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-foreground">{item.name}</span>
                          {isSelf ? (
                            <span className="rounded-full bg-primary-soft px-2 py-0.5 text-[10px] font-semibold text-primary-strong">
                              You
                            </span>
                          ) : null}
                        </div>
                        <p className="text-xs text-muted">@{item.username ?? '—'}</p>
                      </Td>
                      <Td>
                        <Badge value={item.role} />
                      </Td>
                      <Td>
                        {item.role === 'admin' ? (
                          <span className="text-xs font-medium text-navy">All modules</span>
                        ) : (
                          <span
                            className="text-xs text-muted"
                            title={(item.permissions ?? []).join(', ')}
                          >
                            {permCount} module{permCount === 1 ? '' : 's'}
                          </span>
                        )}
                      </Td>
                      <Td className="text-xs">{item.phone || '—'}</Td>
                      <Td className="whitespace-nowrap text-xs text-muted">{formatLastLogin(item.lastLoginAt)}</Td>
                      <Td>
                        <Badge value={item.active ? 'active' : 'inactive'} />
                      </Td>
                      <Td>
                        <div className="flex justify-end gap-1">
                          {!isSelf ? (
                            <>
                              <Button
                                variant="ghost"
                                size="sm"
                                title={item.role === 'admin' ? 'Demote to Staff' : 'Promote to Admin'}
                                aria-label={item.role === 'admin' ? 'Demote to Staff' : 'Promote to Admin'}
                                onClick={() =>
                                  setConfirmAction({
                                    type: 'role',
                                    target: item,
                                    nextRole: item.role === 'admin' ? 'staff' : 'admin',
                                  })
                                }
                              >
                                {item.role === 'admin' ? <ShieldOff size={15} /> : <ShieldCheck size={15} className="text-primary" />}
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                title={item.active ? 'Suspend account' : 'Activate account'}
                                aria-label={item.active ? 'Suspend account' : 'Activate account'}
                                onClick={() =>
                                  setConfirmAction({
                                    type: 'status',
                                    target: item,
                                    nextActive: !item.active,
                                  })
                                }
                              >
                                {item.active ? <Ban size={15} className="text-cta-strong" /> : <CheckCircle2 size={15} className="text-primary" />}
                              </Button>
                            </>
                          ) : null}
                          <Button
                            variant="ghost"
                            size="sm"
                            title="Reset password"
                            aria-label="Reset password"
                            onClick={() => setResetTarget(item)}
                          >
                            <KeyRound size={15} />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            title="Edit account & permissions"
                            aria-label="Edit account"
                            onClick={() => {
                              setEditing(item);
                              setFormOpen(true);
                            }}
                          >
                            <Pencil size={15} />
                          </Button>
                          {!isSelf ? (
                            <Button
                              variant="ghost"
                              size="sm"
                              title="Delete account"
                              aria-label="Delete account"
                              onClick={() => setConfirmAction({ type: 'delete', target: item })}
                            >
                              <Trash2 size={15} className="text-danger" />
                            </Button>
                          ) : null}
                        </div>
                      </Td>
                    </tr>
                  );
                })}
              </tbody>
            </Table>
          )}
        </CardContent>
      </Card>

      <AdminForm
        open={formOpen}
        account={editing}
        isSelf={Boolean(editing && (editing.id === currentUser?.id || editing.username === currentUser?.username))}
        onClose={() => setFormOpen(false)}
        onSaved={load}
      />

      <ResetPasswordModal account={resetTarget} onClose={() => setResetTarget(null)} />

      <ConfirmDialog
        open={Boolean(confirmAction)}
        title={confirmDialogProps.title}
        message={confirmDialogProps.message}
        loading={actionBusy}
        onConfirm={executeConfirmedAction}
        onCancel={() => setConfirmAction(null)}
      />
    </AdminOnly>
  );
}
