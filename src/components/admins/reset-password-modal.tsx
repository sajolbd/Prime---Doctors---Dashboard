'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import type { DemoStaff } from '@/types';
import { resetStaffPassword } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/field';
import { Modal } from '@/components/ui/modal';

export function ResetPasswordModal({
  account,
  onClose,
}: {
  account: DemoStaff | null;
  onClose: () => void;
}) {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (account) {
      setPassword('');
      setConfirm('');
    }
  }, [account]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!account) return;
    if (password.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }
    if (password !== confirm) {
      toast.error('Passwords do not match');
      return;
    }
    setSaving(true);
    try {
      await resetStaffPassword(account.id, password);
      toast.success(`Password reset for @${account.username}`);
      onClose();
    } catch {
      toast.error('Could not reset password');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={Boolean(account)}
      onClose={onClose}
      title={`Reset password — @${account?.username ?? ''}`}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <p className="text-xs text-muted">
          Set a new sign-in password for <strong>{account?.name}</strong>.
        </p>
        <Field label="New password (min 6 chars)" htmlFor="rp-new">
          <Input
            id="rp-new"
            type="password"
            minLength={6}
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </Field>
        <Field label="Confirm new password" htmlFor="rp-confirm">
          <Input
            id="rp-confirm"
            type="password"
            minLength={6}
            required
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
          />
        </Field>
        <div className="flex justify-end gap-2 border-t border-border pt-4">
          <Button type="button" variant="outline" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? 'Resetting…' : 'Reset password'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
