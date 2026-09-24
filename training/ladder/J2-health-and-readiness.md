# J2 (junior): health and readiness endpoints that tell the truth under load

**Context.** Nothing in `apps/api/src/server.ts` exposes health. The load balancer in front of the API during a drop can't tell "busy but fine"
from "can't reach Postgres", so it will either keep sending traffic to a dead instance or remove healthy busy ones.

**Ticket (from the platform lead).**
> Add `/healthz` (liveness) and `/readyz` (readiness) to the API. Readiness must fail when Postgres or Redis is unreachable, but it must not
> make things worse during a spike.

**Constraints**
- Liveness must never touch Postgres or Redis.
- Readiness checks must time out in ≤ 500 ms each and run in parallel.
- Both routes are excluded from the global rate limiter (`server.ts:35`) and from auth.

**Definition of done**
- `GET /healthz` → 200 `{ status: 'ok' }` always, if the process can answer.
- `GET /readyz` → 200 `{ db: 'ok', redis: 'ok' }` or 503 with which dependency failed and how long it took.
- Tests: readiness returns 503 when the Prisma call rejects or exceeds the timeout (inject a fake, no real outage needed), and liveness stays 200.

**Explain before touching**
1. Why must liveness *not* check the database? Describe the cascade if it did, during incident 003 (pool exhaustion).
2. `SELECT 1` through Prisma needs a pool connection. During pool exhaustion, what will your readiness probe report? Is that the answer you want?
3. What does `redis.ping()` do with this client's `maxRetriesPerRequest: null` (`plugins/redis.ts:7`) when Redis is down? How do you bound it?
4. Which files change, and where do you register the routes so they skip the rate limiter?
5. What should readiness do while the process is shutting down (SIGTERM during a deploy)?

<details><summary>Hints</summary>

- `Promise.race([check(), timeout(500)])`, and remember to clear the timer.
- `@fastify/rate-limit` supports `config: { rateLimit: false }` per route.
- A shutdown flag set in an `onClose` hook or a SIGTERM handler lets `/readyz` return 503 before connections drain.
</details>

Answer: `training/_answers/ladder-J2.md`
