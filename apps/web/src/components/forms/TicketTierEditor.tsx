'use client';

import { Plus, Trash2 } from 'lucide-react';
import { useFieldArray, useFormContext } from 'react-hook-form';

export function TicketTierEditor() {
  const { control, register, watch } = useFormContext();
  const { fields, append, remove } = useFieldArray({ control, name: 'tiers' });
  const venueCapacity = Number(watch('venueCapacity') || 0);
  const tiers = watch('tiers') as Array<{ totalCapacity?: number }> | undefined;
  const totalCapacity = tiers?.reduce((sum, tier) => sum + Number(tier.totalCapacity || 0), 0) ?? 0;
  const isOverCapacity = venueCapacity > 0 && totalCapacity > venueCapacity;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">Ticket Tiers</h3>
        <span className={isOverCapacity ? 'font-semibold text-red-700' : 'text-ink/60'}>
          {totalCapacity} / {venueCapacity || 'set venue'} capacity
        </span>
      </div>
      {fields.map((field, index) => (
        <div key={field.id} className="rounded-lg border border-ink/10 bg-white p-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              className="focus-ring rounded border border-ink/20 px-3 py-2"
              {...register(`tiers.${index}.name`)}
              placeholder="Tier name"
            />
            <input
              className="focus-ring rounded border border-ink/20 px-3 py-2"
              {...register(`tiers.${index}.price`, { valueAsNumber: true })}
              placeholder="Price"
              type="number"
              step="0.01"
            />
            <input
              className="focus-ring rounded border border-ink/20 px-3 py-2"
              {...register(`tiers.${index}.totalCapacity`, { valueAsNumber: true })}
              placeholder="Quantity"
              type="number"
            />
            <input
              className="focus-ring rounded border border-ink/20 px-3 py-2"
              {...register(`tiers.${index}.maxPerOrder`, { valueAsNumber: true })}
              placeholder="Max per order"
              type="number"
            />
            <input
              className="focus-ring rounded border border-ink/20 px-3 py-2"
              {...register(`tiers.${index}.salesStartAt`)}
              type="datetime-local"
            />
            <input
              className="focus-ring rounded border border-ink/20 px-3 py-2"
              {...register(`tiers.${index}.salesEndAt`)}
              type="datetime-local"
            />
          </div>
          {fields.length > 1 && (
            <button
              type="button"
              className="mt-3 flex items-center gap-2 rounded px-2 py-1 text-sm text-red-700 hover:bg-red-50"
              onClick={() => remove(index)}
            >
              <Trash2 className="h-4 w-4" />
              Remove
            </button>
          )}
        </div>
      ))}
      <button
        type="button"
        className="focus-ring flex w-full items-center justify-center gap-2 rounded-lg border-2 border-dashed border-ink/20 bg-white p-4 text-ink/70"
        onClick={() =>
          append({
            name: '',
            price: 0,
            totalCapacity: 100,
            maxPerOrder: 4,
            salesStartAt: '',
            salesEndAt: '',
          })
        }
      >
        <Plus className="h-5 w-5" />
        Add Ticket Tier
      </button>
    </div>
  );
}
