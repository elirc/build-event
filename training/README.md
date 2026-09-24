# buildevent training lab (B04, LAB tier): load and back-pressure ("the ticket drop")

buildevent is the portfolio's **load lab**: 50,000 people, 8,000 tickets, 10:00:00. The exercises are about what happens to shared state under a
spike. That means the inventory row, the connection pool, Redis memory, queues, timeouts and door scanners on bad Wi-Fi. Authz, idempotency and races are
covered elsewhere (curriculum 02/03). Here they're linked, not re-taught.

> **Numbers.** Everything labelled *measured*, *lab* or *rehearsal* was run on this laptop on 2026-09-24 (scratch Postgres 18 and Redis 7, `tools/drop-sim.mts`
> and the sealed tools). Compare them only with numbers from the same machine. "Production dashboard" excerpts in incident briefs 002 and 005 are illustrative.

## Contents
| Folder | What | Answers |
|---|---|---|
| `ladder/` | J1 to J3 junior, M1 to M4 mid, S1 to S3 senior | `_answers/ladder-*.md` (+ `ladder-M1-reference.diff`) |
| `review/` | a 60-min blind review with a drop-day lens + `COMPARE.md` | `_answers/review.md` (25 findings) |
| `incidents/` | 5 briefs, each with a bug committed on `training/incidents/NNN-*` | `_answers/incident-NNN.md` (+ `_answers/tools/` repro scripts) |
| `navigation/` | architecture with evidence, first-change guide, 5 "Why?" drills, a change request | `_answers/navigation-*.md` |
| `agentic/` | M1 run as spec → implementer → adversarial reviewer → your explanation | graded against `_answers/ladder-M1.md` |
| `interview/` | stories, 20 questions, system design, mock defense script, 24 flashcards | `_answers/interview-technical.md` |
| `load/` | the k6 drop-test **skeleton** (M4), not wired into CI | `_answers/ladder-M4.md` |
| `tools/drop-sim.mts` | an in-process drop simulator: `reserve`, `browse`, `checkout`, `cleanup` modes, using the real services against a real Postgres | – |

## Incidents (symptoms only)
| # | branch | symptom |
|---|---|---|
| 001 | `training/incidents/001-reserve-retry-storm` | "We fixed the 500s and the drop got slower": 15 s spins, and most of 200 buyers still fail |
| 002 | `training/incidents/002-redis-cache-eviction` | "Sold out" with 480 tickets unsold. No errors anywhere |
| 003 | `training/incidents/003-checkout-pool-exhaustion` | Stripe got slow, and door scanning at another event failed |
| 004 | `training/incidents/004-availability-hot-row` | Read-only availability endpoint 3× slower after an analytics feature |
| 005 | `training/incidents/005-qr-queue-backlog` | Tickets without QR codes for ~10 min after purchase |

## Setup (once, about 20 min)
1. `npm ci` (already done 2026-09-24) → `npm run build -w @ticketing/shared -w @ticketing/ticket-renderer`.
2. A scratch Postgres: `docker compose up -d postgres` (use non-default ports if others are running), or a native PG with `initdb`. Set `DATABASE_URL`.
3. `cd apps/api && npx prisma db push`.
4. Try it: `node --import tsx training/tools/drop-sim.mts reserve --buyers 40 --capacity 150 --pool 9`. You should see mostly `Prisma P2034`. That's ladder M1.
5. Incident checkout: `git worktree add ..\be-inc-001 training/incidents/001-reserve-retry-storm`, then junction `node_modules` into it
   (`New-Item -ItemType Junction -Path ..\be-inc-001\node_modules -Target .\node_modules`), copy `training/tools` in, and run `prisma generate` + `db push` from the worktree (004 changes the schema).
   **Remove a junction with `(Get-Item path).Delete()` or `cmd /c rmdir path`, never a recursive delete.** A recursive delete follows the junction into the real `node_modules`.

## Suggested order (~50 to 60 h)
1. `navigation/FIRST_CHANGE.md` + `ARCHITECTURE.md` (2 h). Run drop-sim once on `main` and keep the output.
2. `review/EXERCISE.md` (1.5 h incl. COMPARE).
3. Junior: J2 → J1 → J3 (J3 sets up the first web tests) (8 h).
4. **M1 via `agentic/WORKFLOW.md`** (the real `main` bug; everything else builds on it) (1 day).
5. Incidents 001 → 005 (2 to 3 h each). 001 and 004 reuse M1's knowledge, and 002 and 005 need a Redis (Docker).
6. M2 (expiry, back-pressure), M3 (limits + waiting room), M4 (k6 + SLOs) (3 to 4 days).
7. `navigation/TRADEOFFS.md` + `CHANGE_REQUEST.md` (3 h).
8. Senior: S1 (capacity plan), S3 (budgets/bulkheads), S2 (offline check-in) (3 to 4 days).
9. `interview/` last (it contains spoilers). Mock defense at the very end.

## Real bugs on `main` (not seeded): treat them as tickets, and don't fix them on main
- Concurrent reservations fail with 500 (measured 35/40): ladder M1.
- Expiry and seat-hold workers are never started: ladder M2.
- The Stripe webhook verifies a re-serialized body (it can't verify real Stripe events): review #3.
- 100 concurrent webhooks → P2028 transaction timeouts (QR rendering on the same event loop): review #10, background to incident 005.
- Global per-IP rate limit hits webhooks and venue scanners: ladder M3.

## Existing learning trees in this repo
- `docs/upskill/` (committed, ~3,350 lines): a generic "upskill lab" (cartography, stack mastery, katas, tickets). Its flow maps are useful context.
  It claims the jobs run and mentions load tests only as a wish. **KEEP** as background reading. Its ticket lists are superseded by `ladder/`.
- `astraupskill/` (untracked, with the user's uncommitted checkout/check-in changes): an idempotency and duplicate-scan course, which is the saturated skill. **KEEP as is**
  (it documents the working-tree change). This lab doesn't duplicate it.

Central concept pages: `C:\Users\Owner\Desktop\opusorganize\apprenticeship\curriculum\` (02 idempotency, 03 races, 06 caching, 07 migrations, 09 telemetry, 10 query plans, 11 a11y).
