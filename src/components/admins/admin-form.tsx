'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { ShieldCheck } from 'lucide-react';
import {
  STAFF_PERMISSION_META,
  type AdminPermission,
  type AdminRole,
  type DemoStaff,
} from '@/types';
import { createStaff, updateStaff } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Field, Input, Select } from '@/components/ui/field';
import { Modal } from '@/components/ui/modal';

const DEFAULT_STAFF_PERMS: AdminPermission[] = STAFF_PERMISSION_META.map((p) => p.key);

type FormState = {
  id?: string;
  name: string;
  username: string;
  role: AdminRole;
  phone: string;
  active: boolean;
  password: string;
  confirmPassword: string;
  permissions: AdminPermission[];
};

const EMPTY: FormState = {
  name: '',
  username: '',
  role: 'staff',
  phone: '',
  active: true,
  password: '',
  confirmPassword: '',
  permissions: [...DEFAULT_STAFF_PERMS],
};

export function AdminForm({
  open,
  account,
  isSelf,
  onClose,
  onSaved,
}: {
  open: boolean;
  account: DemoStaff | null;
  isSelf: boolean;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState<FormState>({ ...EMPTY });
  const [saving, setSaving] = useState(false);
  const isEdit = Boolean(account);

  useEffect(() => {
    if (!open) return;
    if (account) {
      const staffPerms = (account.permissions ?? DEFAULT_STAFF_PERMS).filter((p) =>
        DEFAULT_STAFF_PERMS.includes(p),
      );
      setForm({
        id: account.id,
        name: account.name,
        username: account.username ?? '',
        role: account.role,
        phone: account.phone,
        active: account.active,
        password: '',
        confirmPassword: '',
        permissions: staffPerms.length > 0 ? staffPerms : [...DEFAULT_STAFF_PERMS],
      });
    } else {
      setForm({ ...EMPTY, permissions: [...DEFAULT_STAFF_PERMS] });
    }
  }, [open, account]);

  const togglePermission = (key: AdminPermission) => {
    setForm((prev) => {
      const exists = prev.permissions.includes(key);
      return {
        ...prev,
        permissions: exists ? prev.permissions.filter((p) => p !== key) : [...prev.permissions, key],
      };
    });
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!isEdit && form.password !== form.confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }
    if (form.role === 'staff' && form.permissions.length === 0) {
      toast.error('Select at least one module permission for staff');
      return;
    }

    setSaving(true);
    try {
      if (isEdit) {
        await updateStaff(form.id!, {
          name: form.name.trim(),
          role: form.role,
          phone: form.phone.trim(),
          active: form.active,
          permissions: form.role === 'staff' ? form.permissions : undefined,
          ...(form.password ? { password: form.password } : {}),
        });
        toast.success('Account updated');
      } else {
        await createStaff({
          name: form.name.trim(),
          role: form.role,
          phone: form.phone.trim(),
          active: form.active,
          username: form.username.trim().toLowerCase(),
          password: form.password,
          permissions: form.role === 'staff' ? form.permissions : undefined,
        });
        toast.success(`${form.role === 'admin' ? 'Admin' : 'Staff'} account created`);
      }
      onSaved();
      onClose();
    } catch (error) {
      const code = (error as { code?: string }).code;
      if (code === 'username_taken') toast.error('That username is already taken');
      else if (code === 'invalid_username') toast.error('Username must be 3-32 letters, numbers, dots, _ or -');
      else if (code === 'weak_password') toast.error('Password must be at least 6 characters');
      else if (code === 'last_admin') toast.error('Cannot demote or suspend the last active admin');
      else if (code === 'cannot_modify_self') toast.error('You cannot demote or suspend your own account');
      else toast.error('Could not save account');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={isEdit ? 'Edit Admin / Staff Account' : 'Create Admin / Staff Account'}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Full name" htmlFor="adm-name">
            <Input
              id="adm-name"
              required
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
            />
          </Field>
          <Field label="Username (login)" htmlFor="adm-username">
            <Input
              id="adm-username"
              required
              value={form.username}
              disabled={isEdit}
              placeholder="e.g. sajol_admin"
              title={isEdit ? 'Username cannot be changed' : undefined}
              onChange={(e) => setForm((p) => ({ ...p, username: e.target.value.toLowerCase() }))}
            />
          </Field>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Role" htmlFor="adm-role">
            <Select
              id="adm-role"
              value={form.role}
              disabled={isSelf}
              onChange={(e) => setForm((p) => ({ ...p, role: e.target.value as AdminRole }))}
            >
              <option value="admin">Admin (Full Control)</option>
              <option value="staff">Staff (Custom Modules)</option>
            </Select>
          </Field>
          <Field label="Phone" htmlFor="adm-phone">
            <Input
              id="adm-phone"
              required
              placeholder="017XXXXXXXX"
              value={form.phone}
              onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
            />
          </Field>
        </div>

        {form.role === 'admin' ? (
          <div className="flex items-start gap-2.5 rounded-xl border border-border bg-primary-soft/50 p-3 text-xs text-foreground">
            <ShieldCheck size={16} className="mt-0.5 shrink-0 text-primary" />
            <div>
              <p className="font-semibold text-navy">Full Administrator Access</p>
              <p className="mt-0.5 text-muted">
                Admins automatically have access to every module, including Commissions, Financial Reports, Admin Management, and Audit Logs.
              </p>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-border p-3">
            <p className="mb-2 text-xs font-semibold text-navy">Module Permissions (Staff)</p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {STAFF_PERMISSION_META.map((perm) => (
                <label
                  key={perm.key}
                  className="flex cursor-pointer items-start gap-2 rounded-lg border border-border/70 p-2 text-xs hover:bg-primary-soft/40"
                >
                  <input
                    type="checkbox"
                    className="mt-0.5"
                    checked={form.permissions.includes(perm.key)}
                    onChange={() => togglePermission(perm.key)}
                  />
                  <span>
                    <span className="block font-medium text-foreground">{perm.label}</span>
                    <span className="text-[11px] text-muted">{perm.description}</span>
                  </span>
                </label>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label={isEdit ? 'New password (optional)' : 'Password (min 6 chars)'} htmlFor="adm-pw">
            <Input
              id="adm-pw"
              type="password"
              required={!isEdit}
              minLength={isEdit ? 0 : 6}
              value={form.password}
              onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
            />
          </Field>
          {!isEdit ? (
            <Field label="Confirm password" htmlFor="adm-pw-confirm">
              <Input
                id="adm-pw-confirm"
                type="password"
                required
                minLength={6}
                value={form.confirmPassword}
                onChange={(e) => setForm((p) => ({ ...p, confirmPassword: e.target.value }))}
              />
            </Field>
          ) : null}
        </div>

        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={form.active}
            disabled={isSelf}
            onChange={(e) => setForm((p) => ({ ...p, active: e.target.checked }))}
          />
          Account active (can sign in to dashboard)
        </label>

        <div className="flex justify-end gap-2 border-t border-border pt-4">
          <Button type="button" variant="outline" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Create account'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
