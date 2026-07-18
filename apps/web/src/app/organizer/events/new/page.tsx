'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Save } from 'lucide-react';
import { FormProvider, type Path, useForm } from 'react-hook-form';
import { createEventSchema, type CreateEventInput } from '@ticketing/shared';
import { TicketTierEditor } from '@/components/forms/TicketTierEditor';

export default function CreateEventPage() {
  const now = new Date();
  const startsAt = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);
  const endsAt = new Date(startsAt.getTime() + 2 * 60 * 60 * 1000);
  const methods = useForm<CreateEventInput>({
    resolver: zodResolver(createEventSchema),
    defaultValues: {
      title: '',
      description: '',
      category: 'conference',
      venueName: '',
      venueAddress: '',
      venueCity: '',
      venueCountry: 'US',
      venueCapacity: 250,
      startsAt: startsAt.toISOString(),
      endsAt: endsAt.toISOString(),
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      isOnline: false,
      tiers: [
        {
          name: 'General Admission',
          price: 49,
          totalCapacity: 250,
          maxPerOrder: 4,
          salesStartAt: now.toISOString(),
          salesEndAt: startsAt.toISOString(),
        },
      ],
    },
  });

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <div className="mb-6">
        <h1 className="text-3xl font-semibold tracking-tight">Create Event</h1>
        <p className="mt-2 text-ink/70">Configure the event, venue, and sales inventory.</p>
      </div>
      <FormProvider {...methods}>
        <form
          className="space-y-6"
          onSubmit={methods.handleSubmit((values) => {
            console.log(values);
          })}
        >
          <section className="grid gap-4 rounded-lg border border-ink/10 bg-white p-4 md:grid-cols-2">
            <Field label="Title" name="title" register={methods.register} />
            <label className="space-y-1">
              <span className="text-sm font-medium">Category</span>
              <select
                className="focus-ring w-full rounded border border-ink/20 px-3 py-2"
                {...methods.register('category')}
              >
                <option value="conference">Conference</option>
                <option value="concert">Concert</option>
                <option value="workshop">Workshop</option>
                <option value="meetup">Meetup</option>
                <option value="sports">Sports</option>
                <option value="theater">Theater</option>
                <option value="festival">Festival</option>
                <option value="other">Other</option>
              </select>
            </label>
            <label className="space-y-1 md:col-span-2">
              <span className="text-sm font-medium">Description</span>
              <textarea
                className="focus-ring min-h-28 w-full rounded border border-ink/20 px-3 py-2"
                {...methods.register('description')}
              />
            </label>
          </section>

          <section className="grid gap-4 rounded-lg border border-ink/10 bg-white p-4 md:grid-cols-2">
            <Field label="Venue name" name="venueName" register={methods.register} />
            <Field label="Venue address" name="venueAddress" register={methods.register} />
            <Field label="City" name="venueCity" register={methods.register} />
            <Field label="State" name="venueState" register={methods.register} />
            <Field label="Venue capacity" name="venueCapacity" register={methods.register} type="number" />
            <Field label="Timezone" name="timezone" register={methods.register} />
          </section>

          <TicketTierEditor />

          <button className="focus-ring flex items-center gap-2 rounded bg-moss px-4 py-3 font-semibold text-white">
            <Save className="h-5 w-5" />
            Save Draft
          </button>
        </form>
      </FormProvider>
    </main>
  );
}

function Field({
  label,
  name,
  type = 'text',
  register,
}: {
  label: string;
  name: Path<CreateEventInput>;
  type?: string;
  register: ReturnType<typeof useForm<CreateEventInput>>['register'];
}) {
  return (
    <label className="space-y-1">
      <span className="text-sm font-medium">{label}</span>
      <input
        type={type}
        className="focus-ring w-full rounded border border-ink/20 px-3 py-2"
        {...register(name, type === 'number' ? { valueAsNumber: true } : undefined)}
      />
    </label>
  );
}
