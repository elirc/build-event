# 03 Fake Code Contrasts

## Contrast 1: Coupling UI Shape To DB Shape

```ts
// Illustrative fake code: not from this repo.
const event = await prisma.event.findUnique({ where: { slug } });
return <EventCard event={event} />;
```

Better shape:

```ts
// Illustrative fake code: adapt to the repo.
const raw = await getEvent(slug);
const view = normalizeEvent(raw);
return <EventCard event={view} />;
```

Repo anchor: normalization happens in `apps/web/src/app/events/[slug]/page.tsx:146-163`.

Lesson: keep UI contracts explicit. Strong answer also notes runtime validation is still missing.

## Contrast 2: Missing Permission Filter

```ts
// Illustrative fake code: not from this repo.
await prisma.event.update({ where: { id: eventId }, data });
```

Better shape:

```ts
// Illustrative fake code: adapt to the repo.
// Route preHandler: authenticate + requireEventAccess('edit')
await eventService.update(eventId, request.user.userId, data);
```

Repo anchor: event access middleware in `apps/api/src/middleware/auth.ts:25-48`.

Lesson: resource-specific authorization belongs before mutation.

## Contrast 3: N+1 Query In Event List

```ts
// Illustrative fake code: not from this repo.
const events = await prisma.event.findMany();
for (const event of events) {
  event.ticketTiers = await prisma.ticketTier.findMany({ where: { eventId: event.id } });
}
```

Better shape:

```ts
// Illustrative fake code: adapt to the repo.
await prisma.event.findMany({ include: { ticketTiers: { take: 1 } } });
```

Repo anchor: include shape in `apps/api/src/repositories/event.repository.ts:71-80`.

Lesson: ask which data the UI actually needs.

## Contrast 4: Stale State/Cache Keys

```ts
// Illustrative fake code: not from this repo.
useQuery({ queryKey: ['availability'], queryFn: () => fetchAvailability(eventId) });
```

Better shape:

```ts
// Illustrative fake code: adapt to the repo.
useQuery({ queryKey: ['availability', eventId], queryFn: () => fetchAvailability(eventId) });
```

Repo anchor: React Query defaults configured in `apps/web/src/app/providers.tsx:10-18`.

Lesson: cache keys must include all inputs that affect data.

## Contrast 5: Side Effect Inside Long Transaction

```ts
// Illustrative fake code: not from this repo.
await prisma.$transaction(async (tx) => {
  await tx.ticket.create({ data });
  await generateQrImage();
});
```

Better shape follows repo pattern: commit tickets in `apps/api/src/services/order.service.ts:52-89`, then generate QR at `apps/api/src/services/order.service.ts:91-92`.

Lesson: keep slow image/network work outside critical DB transactions.

## Contrast 6: Swallowing Errors

```ts
// Illustrative fake code: not from this repo.
try { await stripe.paymentIntents.create(input); } catch {}
```

Better shape:

```ts
// Illustrative fake code: adapt to the repo.
try {
  await stripe.paymentIntents.create(input);
} catch (error) {
  request.log.error({ orderId, error }, 'Stripe checkout failed');
  throw new AppError('Payment setup failed', 502, 'PAYMENT_SETUP_FAILED');
}
```

Repo anchor: error translation pattern in `apps/api/src/middleware/error-handler.ts:5-24`.

Lesson: swallowing errors hides production incidents.

## Contrast 7: Overusing `any`

```ts
// Illustrative fake code: not from this repo.
function normalize(event: any) {
  return event.ticketTiers[0].price;
}
```

Better shape:

```ts
// Illustrative fake code: adapt to the repo.
interface RawEvent { ticketTiers?: Array<{ price: number | string }> }
function normalize(event: RawEvent) {
  return event.ticketTiers?.[0] ? Number(event.ticketTiers[0].price) : null;
}
```

Repo anchor: `RawEvent` typing in `apps/web/src/app/page.tsx:6-21`.

Lesson: type the boundary even if you later add runtime validation.

## Contrast 8: Casual Public Contract Change

```ts
// Illustrative fake code: not from this repo.
// Rename reserve payload "items" to "tickets" in the route only.
```

Better shape: update shared schema at `packages/shared/src/schemas/order.schemas.ts:3-17`, API route at `apps/api/src/routes/order.routes.ts:13-21`, frontend caller, tests, and docs.

Lesson: public contracts require coordinated migration.

## Contrast 9: Insecure QR Trust

```ts
// Illustrative fake code: not from this repo.
const payload = JSON.parse(decodedQr);
await checkIn(payload.ticketId);
```

Better shape follows `verifyTicketQR` at `packages/ticket-renderer/src/qr.ts:26-31` and DB code/status checks at `apps/api/src/services/checkin.service.ts:21-39`.

Lesson: never trust client-readable credential payloads without integrity checks.

## Contrast 10: Unbounded Query

```ts
// Illustrative fake code: not from this repo.
return prisma.order.findMany({ where: { status: 'PENDING' } });
```

Better shape: batch limit as in `apps/api/src/jobs/expire-pending-orders.ts:17-20`.

Lesson: background jobs need bounded work.

## Contrast 11: Missing Idempotency

```ts
// Illustrative fake code: not from this repo.
if (event.type === 'payment_intent.succeeded') {
  await completeOrder(order);
}
```

Better shape: guard pending status as in `apps/api/src/routes/webhook.routes.ts:31-33`.

Lesson: webhooks retry; repeated handling must not duplicate tickets.

## Contrast 12: UI-Only Business Rule

```ts
// Illustrative fake code: not from this repo.
if (totalTierCapacity > venueCapacity) showError();
```

Better shape: UI can preview, but service enforces at `apps/api/src/services/event.service.ts:25-32`.

Lesson: server owns invariants.
