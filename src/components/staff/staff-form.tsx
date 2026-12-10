'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import type { AdminRole, DemoStaff } from '@/types';
import { createStaff, updateStaff } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Field, Input, Select } from '@/components/ui/field';
import { Modal } from '@/components/ui/modal';

type FormState = {
  id?: string;
  name: string;
  username: string;
  role: AdminRole;
  phone: string;
  active: boolean;
  password: string;
};

const EMPTY: FormState = { name: '', username: '', role: 'staff', phone: '', active: true, password: '' };

export function StaffForm({
  open,
  staff,
  onClose,
  onSaved,
}: {
  open: boolean;
  staff: DemoStaff | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState<FormState>({ ...EMPTY });
  const [saving, setSaving] = useState(false);
  const isEdit = Boolean(staff);

  useEffect(() => {
    if (!open) return;
    setForm(
      staff
        ? { id: staff.id, name: staff.name, username: staff.username ?? '', role: staff.role, phone: staff.phone, active: staff.active, password: '' }
        : { ...EMPTY },
    );
  }, [open, staff]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    try {
      if (isEdit) {
        await updateStaff(form.id!, {
          name: form.name,
          role: form.role,
          phone: form.phone,
          active: form.active,
          ...(form.password ? { password: form.password } : {}),
        });
        toast.success('Staff updated');
      } else {
        await createStaff({
          name: form.name,
          role: form.role,
          phone: form.phone,
          active: form.active,
          username: form.username.toLowerCase(),
          password: form.password,
        });
        toast.success('Staff added');
      }
      onSaved();
      onClose();
    } catch (error) {
      const code = (error as { code?: string }).code;
      if (code === 'username_taken') toast.error('That username is already taken');
      else if (code === 'weak_password') toast.error('Password must be at least 6 characters');
      else toast.error('Could not save staff');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={isEdit ? 'Edit staff' : 'Add staff'}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Full name" htmlFor="st-name">
          <Input id="st-name" required value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} />
        </Field>
        <Field label="Username (login)" htmlFor="st-username">
          <Input
            id="st-username"
            required
            value={form.username}
            disabled={isEdit}
            title={isEdit ? 'Username cannot be changed' : undefined}
            onChange={(e) => setForm((p) => ({ ...p, username: e.target.value.toLowerCase() }))}
          />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Role" htmlFor="st-role">
            <Select id="st-role" value={form.role} onChange={(e) => setForm((p) => ({ ...p, role: e.target.value as AdminRole }))}>
              <option value="staff">Staff</option>
              <option value="admin">Admin</option>
            </Select>
          </Field>
          <Field label="Phone" htmlFor="st-phone">
            <Input id="st-phone" required value={form.phone} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} />
          </Field>
        </div>
        <Field label={isEdit ? 'New password (leave blank to keep)' : 'Password (min 6 chars)'} htmlFor="st-password">
          <Input
            id="st-password"
            type="password"
            required={!isEdit}
            minLength={isEdit ? 0 : 6}
            value={form.password}
            onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
          />
        </Field>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={form.active} onChange={(e) => setForm((p) => ({ ...p, active: e.target.checked }))} />
          Account active (can sign in)
        </label>
        <div className="flex justify-end gap-2 border-t border-border pt-4">
          <Button type="button" variant="outline" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Add staff'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
