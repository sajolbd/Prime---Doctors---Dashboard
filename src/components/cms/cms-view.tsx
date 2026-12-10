'use client';

import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import type { CmsContent } from '@/types';
import { getCmsContent, updateCmsSection } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Field, Input, Textarea } from '@/components/ui/field';
import { PageHeader, SkeletonRows } from '@/components/ui/feedback';

type FieldDef = { key: string; label: string; long?: boolean };

/** Which fields each CMS section exposes. `_en`/`_bn` pairs keep both languages. */
const SECTIONS: Array<{ key: string; title: string; hint: string; fields: FieldDef[] }> = [
  {
    key: 'hero',
    title: 'Hero (home page top)',
    hint: 'The big headline visitors see first.',
    fields: [
      { key: 'title_en', label: 'Title (English)' },
      { key: 'title_bn', label: 'Title (Bangla)' },
      { key: 'subtitle_en', label: 'Subtitle (English)', long: true },
      { key: 'subtitle_bn', label: 'Subtitle (Bangla)', long: true },
    ],
  },
  {
    key: 'banner',
    title: 'Announcement banner',
    hint: 'Thin strip above the hero.',
    fields: [
      { key: 'text_en', label: 'Text (English)' },
      { key: 'text_bn', label: 'Text (Bangla)' },
    ],
  },
  {
    key: 'contact',
    title: 'Contact details',
    hint: 'Shown in the footer and contact page.',
    fields: [
      { key: 'phone', label: 'Phone' },
      { key: 'email', label: 'Email' },
      { key: 'address', label: 'Address (shown in footer)' },
    ],
  },
  {
    key: 'about',
    title: 'About blurb',
    hint: 'Short description in the footer.',
    fields: [
      { key: 'text_en', label: 'Text (English)', long: true },
      { key: 'text_bn', label: 'Text (Bangla)', long: true },
    ],
  },
  {
    key: 'footer',
    title: 'Footer notice',
    hint: 'Small line at the very bottom.',
    fields: [
      { key: 'text_en', label: 'Notice (English)' },
      { key: 'text_bn', label: 'Notice (Bangla)' },
    ],
  },
];

/**
 * The website's built-in fallback text — mirrors `messages/en.json` + `bn.json`
 * in "Prime Doctors - Website", which the site uses wherever a CMS value is
 * empty. Fields start prefilled with these so the form previews exactly what
 * visitors see. Empty string = the website hides that element until a value
 * is saved (announcement banner, address, footer notice).
 */
const DEFAULT_CMS: CmsContent = {
  hero: {
    title_en: 'Tell us your problem — we’ll take it from there',
    title_bn: 'আপনার সমস্যা বলুন — বাকিটা আমরা করব',
    subtitle_en:
      'Our team listens to you, counsels you on which doctor fits you best, talks to the doctor on your behalf, and takes care of your serial — you just show up.',
    subtitle_bn:
      'আমাদের টিম আপনার কথা শুনে কাউন্সেলিং করবে, আপনার সমস্যার সাথে সবচেয়ে মানানসই ডাক্তার বাছাই করবে, আপনার হয়ে ডাক্তারের সাথে কথা বলবে — আর সিরিয়াল নিয়ে দেবে। আপনি শুধু চেম্বারে যান।',
  },
  banner: { text_en: '', text_bn: '' },
  contact: {
    phone: '+880 1700-000000',
    email: 'support@primedoctors.example',
    address: '',
  },
  about: {
    text_en: 'Tell us your problem — we find the best doctor and take your serial.',
    text_bn: 'আপনার সমস্যা বলুন — সেরা ডাক্তার খুঁজে সিরিয়াল নিয়ে দিচ্ছি আমরাই।',
  },
  footer: { text_en: '', text_bn: '' },
};

function SectionCard({ section, content }: { section: (typeof SECTIONS)[number]; content: Record<string, string> }) {
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDraft(section.fields.reduce<Record<string, string>>((acc, field) => {
      acc[field.key] = content[field.key] ?? '';
      return acc;
    }, {}));
  }, [content, section]);

  const handleSave = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    try {
      await updateCmsSection(section.key, draft);
      toast.success(`${section.title} saved — refresh the website to see it`);
    } catch {
      toast.error('Could not save section');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card>
      <CardHeader title={section.title} subtitle={section.hint} />
      <CardContent>
        <form onSubmit={handleSave} className="space-y-3">
          {section.fields.map((field) => (
            <Field key={field.key} label={field.label} htmlFor={`cms-${section.key}-${field.key}`}>
              {field.long ? (
                <Textarea
                  id={`cms-${section.key}-${field.key}`}
                  value={draft[field.key] ?? ''}
                  onChange={(event) => setDraft((previous) => ({ ...previous, [field.key]: event.target.value }))}
                />
              ) : (
                <Input
                  id={`cms-${section.key}-${field.key}`}
                  value={draft[field.key] ?? ''}
                  onChange={(event) => setDraft((previous) => ({ ...previous, [field.key]: event.target.value }))}
                />
              )}
            </Field>
          ))}
          <div className="flex justify-end">
            <Button type="submit" size="sm" disabled={saving}>
              {saving ? 'Saving…' : 'Save section'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

export function CmsView() {
  const [loading, setLoading] = useState(true);
  const [content, setContent] = useState<CmsContent>({});

  useEffect(() => {
    getCmsContent()
      .then(setContent)
      .catch(() => toast.error('Could not load CMS content'))
      .finally(() => setLoading(false));
  }, []);

  // What the website shows right now: saved overrides over the built-in
  // defaults — the same merge "Prime Doctors - Website" does per page.
  const effective = useMemo<CmsContent>(() => {
    const merged: CmsContent = {};
    for (const section of SECTIONS) {
      const saved = content[section.key] ?? {};
      merged[section.key] = Object.fromEntries(
        section.fields.map((field) => [
          field.key,
          saved[field.key]?.trim() || (DEFAULT_CMS[section.key]?.[field.key] ?? ''),
        ]),
      );
    }
    return merged;
  }, [content]);

  if (loading) {
    return (
      <>
        <PageHeader title="CMS" subtitle="Edit the website's text without touching code" />
        <SkeletonRows rows={6} />
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="CMS"
        subtitle="Edit the website's text without touching code — fields start with the text the site shows right now, so you always preview before you edit"
      />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {SECTIONS.map((section) => (
          <SectionCard key={section.key} section={section} content={effective[section.key] ?? {}} />
        ))}
      </div>
    </>
  );
}
