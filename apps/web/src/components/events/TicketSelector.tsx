'use client';

import { useMemo, useState } from 'react';
import { ShoppingCart } from 'lucide-react';
import type { TicketAvailability } from '@ticketing/shared';

export function TicketSelector({ tiers }: { tiers: TicketAvailability[] }) {
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const total = useMemo(
    () =>
      tiers.reduce((sum, tier) => {
        return sum + (quantities[tier.id] ?? 0) * tier.price;
      }, 0),
    [quantities, tiers],
  );

  return (
    <section className="space-y-3">
      {tiers.map((tier) => (
        <div key={tier.id} className="rounded-lg border border-ink/10 bg-white p-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="font-semibold">{tier.name}</h3>
              {tier.description && <p className="mt-1 text-sm text-ink/60">{tier.description}</p>}
              <p className="mt-2 text-sm font-medium text-moss">{tier.statusLabel}</p>
            </div>
            <div className="text-right">
              <p className="text-lg font-semibold">${tier.price.toFixed(2)}</p>
              <select
                aria-label={`Quantity for ${tier.name}`}
                className="focus-ring mt-2 rounded border border-ink/20 bg-paper px-2 py-1"
                disabled={!tier.isPurchasable}
                value={quantities[tier.id] ?? 0}
                onChange={(event) =>
                  setQuantities((current) => ({
                    ...current,
                    [tier.id]: Number(event.target.value),
                  }))
                }
              >
                {Array.from({ length: tier.maxPerOrder + 1 }).map((_, quantity) => (
                  <option key={quantity} value={quantity}>
                    {quantity}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      ))}
      <button
        className="focus-ring flex w-full items-center justify-center gap-2 rounded bg-moss px-4 py-3 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
        disabled={total === 0}
      >
        <ShoppingCart className="h-5 w-5" />
        Reserve Tickets
        {total > 0 && <span>${total.toFixed(2)}</span>}
      </button>
    </section>
  );
}
