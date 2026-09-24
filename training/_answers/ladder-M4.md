# SEALED: M4 k6 load test and SLOs

**M4-1 (why no logins in the test):** `utils/password.ts` uses bcryptjs at cost 12. Measured on this laptop: 1.3 s per compare, and 8 concurrent took 9 s.
Logging in from the test would benchmark bcrypt, not reservations, and would saturate the API CPU so that every other number is meaningless. Real users
log in *before* T0 (the waiting room page), so mint tokens in setup.

1. **Arrival-rate (open model):** real users don't wait for your server before sending the next request. A fixed-VU closed model slows its own arrival
   rate when the server slows, which hides the queueing collapse (coordinated omission). `ramping-arrival-rate` keeps pushing at the planned rate,
   so latency and dropped-iteration counts show the real saturation point.
2. **Load estimate** (state your assumptions like this):
   - availability polling: 50k × (1/3 s) ≈ **16.7k req/s** (mostly absorbed by the CDN if J1 ships; origin ≈ tens to hundreds/s).
   - event page: 50k loads spread over ~60 s ≈ **830 req/s** (plus refresh storms at T0).
   - reserve: 50k × 1.2 attempts in the first ~60 s ≈ **1,000 req/s** offered. Throughput is bounded by the tier row, which is why the waiting room exists.
     The admitted rate should be set to the *measured* reserve throughput (M1) with headroom, e.g. 50 to 100/s per event.
   - checkout: 8,000 successful holds over ~10 min ≈ 13/s average, peaks ~50/s.
3. **Page on:** reserve 5xx rate > 0.5% for 1 min, oversell ≠ 0 (a SQL invariant check), queue admission stalled (admitted count flat while waiting > 0),
   check-in p95 > 1 s during doors. **Review after:** browse p95, the checkout p95 breakdown, time-to-QR p99.
4. **Rate limiter:** on, the test mostly measures 429s from one k6 IP (100/min per IP, `server.ts:35`), which is useless. Off, you measure the system *without*
   one of its production defences. Run with the limiter **on but keyed per user** (M3) and with k6 using many tokens, or run limiter-off to find raw capacity, and say which you did.
5. **Seed and reset:** the event + tiers with `salesStartAt` in the past and a capacity you want to sell out; N users + tokens; reset by deleting orders/tickets for the event
   and zeroing `soldCount`/`reservedCount` (a `reset.sql`), or create a fresh event per run like `drop-sim` does.

**Reference SLOs (drop day)**
| SLI | target |
|---|---|
| reserve: responses that are 201/409/503/429 (i.e. not 5xx) | ≥ 99.5% |
| reserve p95 (all outcomes) | < 1.5 s |
| oversell (sold + reserved > capacity) | 0, checked every minute |
| availability p95 at origin | < 300 ms |
| paid → usable ticket (QR present) p99 | < 60 s |
| check-in p95 during doors | < 800 ms |

**Capacity estimate method:** measured sustainable reserve throughput per instance (from the k6 drop scenario at the knee of the latency curve) → the admitted rate
you choose → instances = ceil(admitted rate / per-instance throughput × 1.5 headroom). Pool per instance ≥ in-flight (Little's law: rate × latency), and
Σ pools ≤ Postgres `max_connections` − admin headroom (or PgBouncer). Say which numbers came from this laptop and must be re-measured on production-like hardware.

Rubric: pass = SLO.md + the completed script with thresholds + a results page with one real run. Strong = the open-model explanation, a load model with stated assumptions, and a capacity formula tied to measurements.
