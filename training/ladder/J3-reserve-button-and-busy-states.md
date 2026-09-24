# J3 (junior, web): wire the Reserve button and handle "busy" like a ticketing site

**Context.** `apps/web/src/components/events/TicketSelector.tsx:51-58` renders a Reserve button with **no handler**. The web `test` script is
`echo "No web tests yet"` (`apps/web/package.json:12`). On drop day the API will answer `201`, `409 SOLD_OUT`, `409 INSUFFICIENT_INVENTORY`,
`409 EXISTING_CHECKOUT`, `503` ("high demand") and `429` (rate limit).

**Ticket (from the PM).**
> Clicking Reserve should create the reservation and go to checkout. If we're busy, tell people to wait and retry automatically **a few times**.
> Don't let people hammer the button. Sold out means sold out, so say it and offer the waitlist.

**Constraints**
- Use the existing `apiClient` (`apps/web/src/lib/api-client.ts`). It already throws `ApiError(statusCode)`.
- Auto-retry only on 503 and 429: at most 3 attempts, honour `Retry-After` if present, otherwise exponential backoff with jitter (1 s, 2 s, 4 s ± 50%).
- The button is disabled while a request is in flight. A double click must not send two requests.

**Definition of done**
- Set up Vitest + Testing Library in `apps/web` (replace the `echo`) and write the first real web tests:
  success → `router.push('/events/<slug>/checkout?order=<id>')`; 409 SOLD_OUT → message + waitlist link, no retry; 503 twice then 201 → exactly 3 calls.
- The retry schedule is a pure function with its own unit test (fake timers).
- Accessibility: the status message is announced (`role="status"`); see curriculum 11.

**Explain before touching**
1. Why is "retry on 503 with jitter" good for *the system*, not just the user? What happens with 50k clients retrying on a fixed 1 s timer?
2. Which statuses must **never** be retried automatically, and why is `409 EXISTING_CHECKOUT` special?
3. Where does the reservation's `expiresAt` come from, and how should the checkout page timer use it (compare `checkout/page.tsx:12`)?
4. What's the smallest test setup that lets you test `TicketSelector` without a real API?

<details><summary>Hints</summary>

- `vi.useFakeTimers()` + `vi.advanceTimersByTimeAsync()`.
- Mock `@/lib/api-client` with `vi.mock`, and `next/navigation`'s `useRouter`.
- `Retry-After` can be seconds or an HTTP date. Handle the seconds case and ignore the date case (for now) explicitly.
</details>

Answer: `training/_answers/ladder-J3.md`
