# 01 Code Review Mindset

Review layers:

1. Does it work?
2. Is it correct under edge cases?
3. Will it stay correct?
4. Does it fit the codebase?
5. Is it kind to future maintainers?

## Repo-Specific Checklist

- Does the route validate input with Zod or an equivalent parser?
- Does every mutation authenticate?
- Does resource-specific data check ownership or team access?
- Does state-changing persistence happen in the right transaction?
- Are side effects outside transactions unless atomicity requires otherwise?
- Is webhook/job handling idempotent?
- Are shared schemas updated with consumers?
- Are tests added at the right level?
- Are docs updated for new commands or operational behavior?

## Good Review Comments

> This route is role-gated, but the resource is event-scoped. Can we use the `requireEventAccess('edit')` pattern from `apps/api/src/middleware/auth.ts:25-48` so organizer A cannot mutate organizer B's event?

> The QR generation call is useful, but putting it inside the transaction would increase lock time. The current order completion flow commits tickets first and generates QR after commit at `apps/api/src/services/order.service.ts:52-92`; can we keep that boundary and add retry visibility?

> This test covers the happy path. Because the code changes inventory counters, I think we also need a conflict case based on `apps/api/src/services/reservation.service.ts:77-96`.

## Drill

Review a hypothetical PR that adds refunds but only changes `OrderStatus`. What questions do you ask about tickets, inventory, seats, Stripe, waitlist, and tests?
