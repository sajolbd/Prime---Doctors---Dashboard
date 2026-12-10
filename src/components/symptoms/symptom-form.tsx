'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import type { Speciality, Symptom } from '@/types';
import { upsertSymptom } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Field, Input, Select } from '@/components/ui/field';
import { Modal } from '@/components/ui/modal';

type FormState = {
  id?: string;
  keywordsEnText: string;
  keywordsBnText: string;
  specialityId: string;
  emergency: boolean;
  popular: boolean;
};

export function SymptomForm({
  open,
  symptom,
  specialities,
  onClose,
  onSaved,
}: {
  open: boolean;
  symptom: Symptom | null;
  specialities: Speciality[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState<FormState>({
    keywordsEnText: '',
    keywordsBnText: '',
    specialityId: '',
    emergency: false,
    popular: false,
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm(
      symptom
        ? {
            id: symptom.id,
            keywordsEnText: symptom.keywords_en.join(', '),
            keywordsBnText: symptom.keywords_bn.join(', '),
            specialityId: symptom.specialityId,
            emergency: Boolean(symptom.emergency),
            popular: Boolean(symptom.popular),
          }
        : { keywordsEnText: '', keywordsBnText: '', specialityId: specialities[0]?.id ?? '', emergency: false, popular: false },
    );
  }, [open, symptom, specialities]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    try {
      await upsertSymptom({
        ...(form.id ? { id: form.id } : {}),
        keywords_en: form.keywordsEnText.split(',').map((item) => item.trim()).filter(Boolean),
        keywords_bn: form.keywordsBnText.split(',').map((item) => item.trim()).filter(Boolean),
        specialityId: form.specialityId,
        emergency: form.emergency,
        popular: form.popular,
      });
      toast.success(form.id ? 'Symptom updated' : 'Symptom added');
      onSaved();
      onClose();
    } catch {
      toast.error('Could not save symptom');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={form.id ? 'Edit symptom' : 'Add symptom'}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Keywords (English, comma separated)" htmlFor="sy-kw-en">
          <Input
            id="sy-kw-en"
            required
            placeholder="chest pain, breathing trouble"
            value={form.keywordsEnText}
            onChange={(e) => setForm((p) => ({ ...p, keywordsEnText: e.target.value }))}
          />
        </Field>
        <Field label="Keywords (Bangla, comma separated)" htmlFor="sy-kw-bn">
          <Input
            id="sy-kw-bn"
            placeholder="বুকে ব্যথা"
            value={form.keywordsBnText}
            onChange={(e) => setForm((p) => ({ ...p, keywordsBnText: e.target.value }))}
          />
        </Field>
        <Field label="Points to speciality" htmlFor="sy-spec">
          <Select
            id="sy-spec"
            required
            value={form.specialityId}
            onChange={(e) => setForm((p) => ({ ...p, specialityId: e.target.value }))}
          >
            <option value="">Select…</option>
            {specialities.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name_en}
              </option>
            ))}
          </Select>
        </Field>
        <div className="flex gap-5">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={form.emergency}
              onChange={(e) => setForm((p) => ({ ...p, emergency: e.target.checked }))}
            />
            Emergency flag
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={form.popular}
              onChange={(e) => setForm((p) => ({ ...p, popular: e.target.checked }))}
            />
            Show as popular
          </label>
        </div>
        <div className="flex justify-end gap-2 border-t border-border pt-4">
          <Button type="button" variant="outline" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? 'Saving…' : form.id ? 'Save changes' : 'Add symptom'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
