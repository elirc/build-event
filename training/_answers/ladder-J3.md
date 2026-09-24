# SEALED: J3 Reserve button and busy states

1. **Jitter is for the system.** 50k clients that got a 503 at the same instant and retry on a fixed 1 s timer arrive again **together**: a synchronized wave
   every second (incident 001's thundering herd, moved to the browser). Exponential backoff spreads the waves out and full jitter de-correlates them.
   `Retry-After` lets the server steer the load (the M3 waiting room sets it from the queue position).
2. **Never auto-retry:** 409 `SOLD_OUT` / `INSUFFICIENT_INVENTORY` (the answer won't change; offer the waitlist or a smaller quantity), 400 (a bug), 401 (the
   refresh is already handled by `apiClient`), 403. **`409 EXISTING_CHECKOUT` is special:** the user *already holds* tickets (often from their own first
   click or a second tab). The right UX is to fetch and redirect to the existing order's checkout, not to show an error and not to retry. That needs
   an endpoint to find the pending order (`GET /orders?status=PENDING&eventId=`), which is a good follow-up ticket.
3. `expiresAt` comes from the reserve response (`reservation.service.ts:118`). The checkout page should read the order (`GET /orders/:orderId`) and count
   down to `order.expiresAt`, not "10 minutes from page load" (`checkout/page.tsx:12`), which is wrong after a reload and wrong across devices.
4. **Minimal test setup:** in `apps/web`: `vitest`, `@testing-library/react`, `@testing-library/user-event`, `jsdom`, and a `vitest.config.ts` with
   `environment: 'jsdom'` and the `@/` alias. Mock `@/lib/api-client` and `next/navigation`. No MSW needed for this ticket.

Reference retry schedule (pure, testable):
```ts
export function nextDelayMs(attempt: number, retryAfterHeader: string | null, rand = Math.random) {
  const secs = Number(retryAfterHeader);
  if (Number.isFinite(secs) && secs >= 0) return secs * 1000;           // server knows best
  const base = 1000 * 2 ** attempt;                                     // 1s, 2s, 4s
  return Math.round(base * (0.5 + rand()));                             // ±50% jitter
}
```
Double-click protection: `disabled={pending}` **and** a ref guard (`if (inFlight.current) return`), because state updates are async and a fast
double click can land before re-render.

Rubric: pass = handler + 3 tests + no double submit. Strong = EXISTING_CHECKOUT handled as a redirect, `role="status"` announcement, the retry function unit-tested with an injected `rand`.
Note: `apiClient` throws `ApiError` without the response headers. Reading `Retry-After` needs a small change to `api-client.ts` (attach `headers` to the error). Did you notice?
