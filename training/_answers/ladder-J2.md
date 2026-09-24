# SEALED: J2 health and readiness

1. **Liveness must not check dependencies.** If `/healthz` ran `SELECT 1`, then during incident 003 (pool exhausted by slow Stripe calls) every
   liveness probe waits for `pool_timeout` (10 s) and fails. The orchestrator **restarts every healthy pod at once**, which drops in-flight checkouts and
   adds cold-start load on top of the incident. Liveness answers only "is this process's event loop alive?"
2. **Readiness during pool exhaustion:** `SELECT 1` also queues for a pool connection, so readiness fails, and the LB removes the instance. If *every*
   instance is starved, that removes all of them, and a total outage is worse than slow. Mitigations: give the probe its own tiny `PrismaClient`
   (connection_limit=1) so it measures *the database* and not the shared pool, report pool saturation as a separate metric, and never fail readiness on a
   dependency that every instance shares unless you've thought about the "all instances unready" case (some teams report `degraded` and stay in rotation).
3. **Redis ping with `maxRetriesPerRequest: null`:** the command queues until reconnect, forever. Bound it with `Promise.race` + a 500 ms timer, or use a
   dedicated client with `maxRetriesPerRequest: 1, commandTimeout: 500`.
4. **Files:** a new `apps/api/src/routes/health.routes.ts`, registered in `server.ts` **before** the other route prefixes, with `config: { rateLimit: false }` per
   route (`@fastify/rate-limit` v9 honours it) and no `authenticate` preHandler. Tests go in `apps/api/tests/health.test.ts` with fake decorators
   (`fastify.decorate('prisma', { $queryRaw: () => new Promise(() => {}) })`, which never resolves, to test the timeout).
5. **Shutdown:** on SIGTERM set `shuttingDown = true`. `/readyz` returns 503 immediately (the LB stops sending new requests), then `app.close()` drains
   in-flight requests. Liveness stays 200 until the process exits.

Rubric: pass = the two endpoints + a timeout test + the rate-limit exemption. Strong = the "all instances unready" discussion and a separate probe client.
