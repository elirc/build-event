# SEALED: M3 rate limiting and a minimal waiting room

1. **Callers and keys**
   | route | caller | key | policy |
   |---|---|---|---|
   | `POST /auth/login`, `/auth/register` | anonymous | IP (+ email for login) | strict: credential stuffing + bcrypt CPU (review #9) |
   | `GET /events*`, availability | anonymous, CDN | IP (lenient), and better, the CDN absorbs it | loose |
   | `POST /orders/reserve`, checkout | user | `request.user.userId` | per-user **and** the admission token |
   | `POST /webhooks/stripe` | Stripe | none | **exempt** (signature-verified, Stripe IP allowlist if needed) |
   | `/events/:id/checkin` | staff scanners behind venue NAT | none / staff userId | exempt or very high per staff user |
2. **In-memory per instance:** with 3 replicas and round-robin, one IP gets about 3 × 100 = 300/min, and it's uneven because each instance counts separately.
   Limits become non-deterministic and can't be reasoned about. A shared store (Redis) makes the count global.
3. **Rate vs concurrency:** a rate limiter bounds *arrivals per window*. It doesn't bound how many reservation transactions are in flight at once.
   The tier row and the pool are protected by a **concurrency** limit (M1's admission cap per process) and, globally, by the waiting room's admitted count.
   Rate limiting is abuse control. Admission control is capacity control.
4. **Leaving the room:** admitted users leave on purchase (the webhook), on hold expiry, or on abandonment (the token expires). If you only `INCR` an admitted counter,
   every abandoned session leaks a slot, and after enough abandonment nobody new gets in. Store admissions with an **expiry score** (`ZADD admitted:<event> <expiresAtMs> <userId>`),
   and on every admit decision first `ZREMRANGEBYSCORE admitted:<event> -inf <now>`, then `ZCARD < N`. Do it in one Lua script so it's atomic across replicas.
5. **Redis slow, walked through for `/orders/reserve`:** the token check is a **signature check** (HMAC/JWT of userId + eventId + exp), so no Redis is needed on the hot path.
   The per-user rate limit is a Redis `INCR` with `commandTimeout: 50ms`, and on timeout **skip the limit** (fail open, because the admission token already bounds the flow).
   Admission itself (`/queue`) needs Redis. On Redis failure it **fails closed** (return a position with `Retry-After: 30`), because admitting everyone would put the
   whole spike on the tier row. Browsing endpoints never touch Redis synchronously (the cache is best-effort with a short timeout, and a miss goes to origin).

Tests: two `buildApp()` instances on one Redis, 3N concurrent `/queue` calls → exactly N tokens. A burst of 500 signed webhook calls → no 429.
Real waiting rooms add: bot mitigation (PoW or CAPTCHA at queue join), randomized admission at T0 (queue order assigned randomly among those present at open, a *fairness*
decision), a static CDN-hosted queue page so the origin never sees the 50k, and per-account purchase limits enforced at checkout.

Rubric: pass = per-route policies + the Redis store + a working admission cap across replicas. Strong = the expiry-scored admitted set, explicit fail-open/closed per dependency, and the rate-vs-concurrency distinction explained.
