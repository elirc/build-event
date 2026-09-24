# M3 (mid): rate limiting that doesn't block the venue, and a minimal waiting room

**Context.** `server.ts:35` registers `@fastify/rate-limit` globally: **100 requests/min per IP**, in-memory, per instance. It applies to
`/webhooks/stripe`, to door scanners behind one venue NAT (`/events/:eventId/checkin`), and to buyers behind carrier-grade NAT. On drop day it
limits the wrong people and never limits the right thing: the number of concurrent reservation transactions.

**Ticket (from the product owner and the SRE).**
> 1. Scanners and Stripe must never get 429s. 2. Limits for signed-in users are per user, not per IP. 3. Add a simple waiting room for the
> drop: at most *N* buyers in the purchase flow at a time, everyone else gets a queue position and a `Retry-After`. It must work across 3 API replicas.

**Constraints**
- Shared state in Redis (the cache/limits instance, not the queue instance; see incident 002). If Redis is down, the waiting room **fails open
  for browsing and fails closed for reserve** (explain in the PR).
- The admission token is short-lived (≤ 10 min), signed, and bound to user + event. Reserve rejects requests without a valid token (403 `NOT_ADMITTED`).
- No third-party waiting-room product. Build the minimal version and document what a real one adds.

**Definition of done**
- Per-route policies: auth routes are strict per IP; reserve is per user; availability is lenient per IP; webhooks and check-in are exempt (check-in is authenticated staff).
- `POST /events/:eventId/queue` → `{ position, retryAfterSec }` or `{ admissionToken }`, backed by a Redis sorted set (join time) and an admitted-count cap.
- The client honours `Retry-After` (reuse J3's backoff).
- Tests: two replicas (two `buildApp()` instances on one Redis) together admit ≤ N. Stripe webhook bursts never get 429.

**Explain before touching**
1. For each current route, who is the caller and what's the right limiter key (IP, user, API key, none)?
2. Why is "in-memory store, per instance" wrong behind a load balancer? Give the effective limit with 3 replicas and round-robin.
3. What's the difference between *rate* limiting (req/min) and *concurrency* limiting (in-flight)? Which one protects the tier row and the pool?
4. How do admitted users leave the room (purchase, expiry, abandonment), and what happens if you only ever increment the admitted count?
5. Redis is slow (incident 002 scenario). Walk through a request to `/orders/reserve`: every Redis call, its timeout, and the fallback.

<details><summary>Hints</summary>

- `@fastify/rate-limit` supports `redis:`, `keyGenerator`, per-route `config.rateLimit`, and `allowList`.
- Admitted set: `ZADD admitted:<event> <expiresAt> <userId>` + `ZREMRANGEBYSCORE` to evict expired admissions, which gives self-healing capacity.
- ioredis `commandTimeout` bounds each call.
</details>

Answer: `training/_answers/ladder-M3.md`
