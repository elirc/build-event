export function summarizeSelection(tiers,quantities) {
  const known=new Set(tiers.map(t=>t.id));
  for (const id of Object.keys(quantities)) if (!known.has(id)) throw new RangeError('Unknown tier');
  let quantity=0,totalCents=0;
  for (const tier of tiers) {
    const n=Object.hasOwn(quantities,tier.id)?quantities[tier.id]:0;
    if (!Number.isSafeInteger(n) || n<0 || n>tier.maxPerOrder || n>tier.available) throw new RangeError('Invalid quantity');
    quantity+=n;totalCents+=n*tier.priceCents;
    if (!Number.isSafeInteger(quantity) || !Number.isSafeInteger(totalCents)) throw new RangeError('Unsafe total');
  }
  return {quantity,totalCents,canReserve:quantity>0};
}
