# training/load: drop-day load testing (not in CI)

- `drop.k6.js`: the **skeleton** for ladder M4. Numbered TODOs (M4-1 … M4-11). k6 isn't installed on this machine. Install it yourself (`winget install k6`)
  when you do M4. **Never** add this to `.github/workflows/ci.yml`: a load test in CI measures the CI runner, and it would hammer shared services.
- You'll create `SLO.md`, `RESULTS.md`, `mint-tokens.mts` and `results/` here as part of M4.

Related, and different: `training/tools/drop-sim.mts` calls the service layer in-process against a real Postgres. Use it to study **mechanisms**
(contention, retries, pool starvation). Use k6 to study the **HTTP system** (Fastify, rate limiter, serialization, the whole pool).
