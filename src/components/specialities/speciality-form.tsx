'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import type { Speciality } from '@/types';
import { upsertSpeciality } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Field, Input, Textarea } from '@/components/ui/field';
import { Modal } from '@/components/ui/modal';

const EMPTY = { name_en: '', name_bn: '', description_en: '', description_bn: '', icon: 'heart' };

type FormState = typeof EMPTY & { id?: string };

export function SpecialityForm({
  open,
  speciality,
  onClose,
  onSaved,
}: {
  open: boolean;
  speciality: Speciality | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState<FormState>({ ...EMPTY });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm(
      speciality
        ? {
            id: speciality.id,
            name_en: speciality.name_en,
            name_bn: speciality.name_bn,
            description_en: speciality.description_en,
            description_bn: speciality.description_bn,
            icon: speciality.icon || 'heart',
          }
        : { ...EMPTY },
    );
  }, [open, speciality]);

  const set = (key: keyof FormState, value: string) => setForm((previous) => ({ ...previous, [key]: value }));

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    try {
      await upsertSpeciality({
        ...(form.id ? { id: form.id } : {}),
        name_en: form.name_en,
        name_bn: form.name_bn,
        description_en: form.description_en,
        description_bn: form.description_bn,
        icon: form.icon,
      });
      toast.success(form.id ? 'Speciality updated' : 'Speciality added');
      onSaved();
      onClose();
    } catch {
      toast.error('Could not save speciality');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={form.id ? 'Edit speciality' : 'Add speciality'}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Name (English)" htmlFor="s-name-en">
          <Input id="s-name-en" required value={form.name_en} onChange={(e) => set('name_en', e.target.value)} />
        </Field>
        <Field label="Name (Bangla)" htmlFor="s-name-bn">
          <Input id="s-name-bn" required value={form.name_bn} onChange={(e) => set('name_bn', e.target.value)} />
        </Field>
        <Field label="Description (English)" htmlFor="s-desc-en">
          <Textarea id="s-desc-en" value={form.description_en} onChange={(e) => set('description_en', e.target.value)} />
        </Field>
        <Field label="Description (Bangla)" htmlFor="s-desc-bn">
          <Textarea id="s-desc-bn" value={form.description_bn} onChange={(e) => set('description_bn', e.target.value)} />
        </Field>
        <Field label="Icon key" htmlFor="s-icon">
          <Input id="s-icon" placeholder="heart, lung, baby…" value={form.icon} onChange={(e) => set('icon', e.target.value)} />
        </Field>
        <div className="flex justify-end gap-2 border-t border-border pt-4">
          <Button type="button" variant="outline" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? 'Saving…' : form.id ? 'Save changes' : 'Add speciality'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
