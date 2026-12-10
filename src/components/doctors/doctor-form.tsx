'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { Plus, Trash2 } from 'lucide-react';
import type { Doctor, ScheduleRow, Speciality, WeekDay } from '@/types';
import { upsertDoctor } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Field, Input, Select, Textarea } from '@/components/ui/field';
import { Modal } from '@/components/ui/modal';

const DAYS: WeekDay[] = ['sat', 'sun', 'mon', 'tue', 'wed', 'thu', 'fri'];

const EMPTY: Omit<Doctor, 'id'> = {
  name_en: '',
  name_bn: '',
  photo: '',
  bmdcNo: '',
  degrees: [],
  specialityId: '',
  fee: 800,
  mode: 'both',
  division: '',
  district: '',
  area: '',
  schedule: [],
  experienceYears: 5,
  gender: 'male',
  languages: ['bn', 'en'],
  bio_en: '',
  bio_bn: '',
};

type FormState = Omit<Doctor, 'id' | 'degrees' | 'languages'> & {
  id?: string;
  degreesText: string;
  languagesText: string;
};

function toState(doctor?: Doctor | null): FormState {
  if (!doctor) return { ...EMPTY, degreesText: '', languagesText: 'bn, en' };
  return {
    ...doctor,
    degreesText: doctor.degrees.join(', '),
    languagesText: doctor.languages.join(', '),
  };
}

export function DoctorForm({
  open,
  doctor,
  specialities,
  onClose,
  onSaved,
}: {
  open: boolean;
  doctor: Doctor | null;
  specialities: Speciality[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState<FormState>(toState(doctor));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) setForm(toState(doctor));
  }, [open, doctor]);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((previous) => ({ ...previous, [key]: value }));

  const setSchedule = (index: number, patch: Partial<ScheduleRow>) =>
    setForm((previous) => ({
      ...previous,
      schedule: previous.schedule.map((row, i) => (i === index ? { ...row, ...patch } : row)),
    }));

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    try {
      await upsertDoctor({
        ...(form.id ? { id: form.id } : {}),
        name_en: form.name_en,
        name_bn: form.name_bn,
        photo: form.photo,
        bmdcNo: form.bmdcNo,
        degrees: form.degreesText.split(',').map((item) => item.trim()).filter(Boolean),
        specialityId: form.specialityId,
        fee: Number(form.fee),
        mode: form.mode,
        division: form.division,
        district: form.district,
        area: form.area,
        schedule: form.schedule.filter((row) => row.day && row.start && row.end),
        experienceYears: Number(form.experienceYears),
        gender: form.gender,
        languages: form.languagesText.split(',').map((item) => item.trim()).filter(Boolean),
        bio_en: form.bio_en,
        bio_bn: form.bio_bn,
      });
      toast.success(form.id ? 'Doctor updated' : 'Doctor added');
      onSaved();
      onClose();
    } catch (error) {
      const code = (error as { code?: string }).code;
      if (code === 'fee_out_of_bounds') toast.error('Fee must stay within the allowed bounds');
      else if (code === 'invalid_speciality') toast.error('Pick a valid speciality');
      else toast.error('Could not save doctor');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={form.id ? 'Edit doctor' : 'Add doctor'} wide>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Name (English)" htmlFor="d-name-en">
            <Input id="d-name-en" required value={form.name_en} onChange={(e) => set('name_en', e.target.value)} />
          </Field>
          <Field label="Name (Bangla)" htmlFor="d-name-bn">
            <Input id="d-name-bn" required value={form.name_bn} onChange={(e) => set('name_bn', e.target.value)} />
          </Field>
          <Field label="BMDC number" htmlFor="d-bmdc">
            <Input id="d-bmdc" required value={form.bmdcNo} onChange={(e) => set('bmdcNo', e.target.value)} />
          </Field>
          <Field label="Speciality" htmlFor="d-spec">
            <Select id="d-spec" required value={form.specialityId} onChange={(e) => set('specialityId', e.target.value)}>
              <option value="">Select…</option>
              {specialities.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name_en}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Degrees (comma separated)" htmlFor="d-degrees">
            <Input id="d-degrees" placeholder="MBBS, FCPS" value={form.degreesText} onChange={(e) => set('degreesText', e.target.value)} />
          </Field>
          <Field label="Photo URL" htmlFor="d-photo">
            <Input id="d-photo" placeholder="https://…" value={form.photo} onChange={(e) => set('photo', e.target.value)} />
          </Field>
          <Field label="Consultation fee (৳)" htmlFor="d-fee">
            <Input id="d-fee" type="number" min={0} required value={form.fee} onChange={(e) => set('fee', Number(e.target.value))} />
          </Field>
          <Field label="Consult mode" htmlFor="d-mode">
            <Select id="d-mode" value={form.mode} onChange={(e) => set('mode', e.target.value as Doctor['mode'])}>
              <option value="both">Both</option>
              <option value="physical">Physical</option>
              <option value="online">Online</option>
            </Select>
          </Field>
          <Field label="Experience (years)" htmlFor="d-exp">
            <Input id="d-exp" type="number" min={0} value={form.experienceYears} onChange={(e) => set('experienceYears', Number(e.target.value))} />
          </Field>
          <Field label="Gender" htmlFor="d-gender">
            <Select id="d-gender" value={form.gender} onChange={(e) => set('gender', e.target.value as Doctor['gender'])}>
              <option value="male">Male</option>
              <option value="female">Female</option>
            </Select>
          </Field>
          <Field label="Division" htmlFor="d-division">
            <Input id="d-division" required value={form.division} onChange={(e) => set('division', e.target.value)} />
          </Field>
          <Field label="District" htmlFor="d-district">
            <Input id="d-district" required value={form.district} onChange={(e) => set('district', e.target.value)} />
          </Field>
          <Field label="Area" htmlFor="d-area">
            <Input id="d-area" required value={form.area} onChange={(e) => set('area', e.target.value)} />
          </Field>
          <Field label="Languages (comma separated)" htmlFor="d-langs">
            <Input id="d-langs" value={form.languagesText} onChange={(e) => set('languagesText', e.target.value)} />
          </Field>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <p className="text-xs font-medium text-muted">Weekly schedule</p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => set('schedule', [...form.schedule, { day: 'sat', start: '17:00', end: '21:00', capacity: 12 }])}
            >
              <Plus size={14} /> Add slot
            </Button>
          </div>
          <div className="space-y-2">
            {form.schedule.length === 0 ? (
              <p className="rounded-xl bg-background px-3 py-2 text-xs text-muted">No visiting hours yet — add at least one.</p>
            ) : (
              form.schedule.map((row, index) => (
                <div key={index} className="flex flex-wrap items-center gap-2 rounded-xl border border-border p-2">
                  <Select value={row.day} onChange={(e) => setSchedule(index, { day: e.target.value as WeekDay })} className="w-28">
                    {DAYS.map((day) => (
                      <option key={day} value={day}>
                        {day}
                      </option>
                    ))}
                  </Select>
                  <Input type="time" value={row.start} onChange={(e) => setSchedule(index, { start: e.target.value })} className="w-32" />
                  <span className="text-xs text-muted">to</span>
                  <Input type="time" value={row.end} onChange={(e) => setSchedule(index, { end: e.target.value })} className="w-32" />
                  <Input
                    type="number"
                    min={1}
                    title="Patients per slot"
                    value={row.capacity ?? 12}
                    onChange={(e) => setSchedule(index, { capacity: Number(e.target.value) })}
                    className="w-20"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => set('schedule', form.schedule.filter((_, i) => i !== index))}
                    aria-label="Remove slot"
                  >
                    <Trash2 size={14} className="text-danger" />
                  </Button>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Bio (English)" htmlFor="d-bio-en">
            <Textarea id="d-bio-en" value={form.bio_en} onChange={(e) => set('bio_en', e.target.value)} />
          </Field>
          <Field label="Bio (Bangla)" htmlFor="d-bio-bn">
            <Textarea id="d-bio-bn" value={form.bio_bn} onChange={(e) => set('bio_bn', e.target.value)} />
          </Field>
        </div>

        <div className="flex justify-end gap-2 border-t border-border pt-4">
          <Button type="button" variant="outline" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? 'Saving…' : form.id ? 'Save changes' : 'Add doctor'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
