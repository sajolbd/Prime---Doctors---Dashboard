'use client';

import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { KeyRound, UserCheck } from 'lucide-react';
import { changeAdminPassword, updateAdminProfile } from '@/lib/api';
import { useAdminSession } from '@/components/layout/admin-context';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Field, Input } from '@/components/ui/field';
import { PageHeader } from '@/components/ui/feedback';

export function AccountView() {
  const session = useAdminSession();
  const user = session?.user;

  const [name, setName] = useState(user?.name ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  const handleProfileSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSavingProfile(true);
    try {
      const updated = await updateAdminProfile({ name: name.trim(), phone: phone.trim() });
      session?.setUser(updated);
      toast.success('Profile updated');
    } catch {
      toast.error('Could not update profile');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (newPassword.length < 6) {
      toast.error('New password must be at least 6 characters');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }

    setSavingPassword(true);
    try {
      await changeAdminPassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      toast.success('Password updated successfully');
    } catch (error) {
      const code = (error as { code?: string }).code;
      if (code === 'wrong_current_password') toast.error('Current password is incorrect');
      else if (code === 'weak_password') toast.error('Password must be at least 6 characters');
      else toast.error('Could not change password');
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <>
      <PageHeader title="My Account" subtitle="Manage your profile details and dashboard sign-in password" />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Profile details" subtitle={`Signed in as @${user?.username ?? ''}`} />
          <CardContent>
            <div className="mb-4 flex items-center gap-2 text-xs text-muted">
              <span>Account role:</span>
              {user?.role ? <Badge value={user.role} /> : null}
            </div>
            <form onSubmit={handleProfileSubmit} className="space-y-4">
              <Field label="Full name" htmlFor="acc-name">
                <Input id="acc-name" required value={name} onChange={(e) => setName(e.target.value)} />
              </Field>
              <Field label="Phone" htmlFor="acc-phone">
                <Input id="acc-phone" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="017XXXXXXXX" />
              </Field>
              <Button type="submit" disabled={savingProfile}>
                <UserCheck size={15} />
                {savingProfile ? 'Saving…' : 'Save profile'}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader title="Change password" subtitle="Use at least 6 characters" />
          <CardContent>
            <form onSubmit={handlePasswordSubmit} className="space-y-4">
              <Field label="Current password" htmlFor="acc-cur-pw">
                <Input
                  id="acc-cur-pw"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                />
              </Field>
              <Field label="New password" htmlFor="acc-new-pw">
                <Input
                  id="acc-new-pw"
                  type="password"
                  autoComplete="new-password"
                  minLength={6}
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </Field>
              <Field label="Confirm new password" htmlFor="acc-confirm-pw">
                <Input
                  id="acc-confirm-pw"
                  type="password"
                  autoComplete="new-password"
                  minLength={6}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </Field>
              <Button type="submit" disabled={savingPassword}>
                <KeyRound size={15} />
                {savingPassword ? 'Updating…' : 'Update password'}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
