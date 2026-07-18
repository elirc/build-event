# Risk Register

| Risk | Evidence | File Anchors | Impact | Likelihood | Suggested Test | Suggested Fix | Confidence |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Sparse tests around critical flows | Only one schema test found | `apps/api/tests/auth-schemas.test.ts:1-16` | High | High | Add reservation/check-in/webhook tests | Build API test harness | High |
| Webhook raw-body verification may fail | Reconstructs body when object | `apps/api/src/routes/webhook.routes.ts:16-24` | High | Medium | Stripe signed payload test | Raw body parser route | Medium |
| Order number collision under concurrency | Uses order count | `apps/api/src/services/order-number.ts:4-8` | Medium | Medium | Parallel order creation test | DB sequence/random id/retry unique violation | Medium |
| Duplicate check-in race | Read then update without conditional status | `apps/api/src/services/checkin.service.ts:24-48` | Medium | Medium | Parallel same-ticket scans | Conditional `updateMany` where status valid | Medium |
| Waitlist position race | Last position read then create | `apps/api/src/services/waitlist.service.ts:15-28` | Medium | Medium | Parallel joins | Transaction/counter/unique position per tier | Medium |
| Demo fallback hides API outage | Catch returns demo data | `apps/web/src/app/page.tsx:31-32`, `apps/web/src/app/events/[slug]/page.tsx:53-68` | Medium | High in production | Fetch failure UI test | Env-gated demo fallback and error state | High |
| Event creation form not persisted | Submit logs only | `apps/web/src/app/organizer/events/new/page.tsx:48-52` | Medium | High | UI integration test | Wire mutation to API | High |
| Seat holds separate from ticket reservations | Seat hold service and reservation service do not interact | `apps/api/src/services/seating.service.ts:23-47`, `apps/api/src/services/reservation.service.ts:52-132` | High for reserved seating | High if feature used | Reserved-seat checkout test | Include seat ids in reservation/complete flow | High |
| Worker process not scripted | Worker modules exist, package scripts absent | `apps/api/src/jobs/expire-pending-orders.ts:1-27`, `apps/api/package.json:7-19` | Medium | Medium | Deployment smoke test | Add worker scripts/process docs | High |
| Dev secret defaults | Defaults in config | `apps/api/src/config.ts:5-17` | High if deployed | Low/Medium | Production env validation test | Fail fast in production without explicit secrets | Medium |
| Cookie lacks explicit secure production flag | Cookie options omit `secure` | `apps/api/src/routes/auth.routes.ts:12-16` | Medium | Medium | Auth cookie test | Add `secure` by env | Medium |
| Missing observability in workers | No logs/metrics | `apps/api/src/jobs/expire-pending-orders.ts:14-27` | Medium | High | Worker failure simulation | Structured logs + metrics | High |
| Cursor pagination stability | Sort by startsAt, cursor by id | `apps/api/src/repositories/event.repository.ts:71-75` | Low/Medium | Medium | Pagination duplicate/missing test | Composite cursor or stable order | Medium |
| Scanner camera dependency hard to test | Dynamic browser package | `apps/web/src/app/scan/[eventId]/page.tsx:33-49` | Medium | Medium | Mock scanner UI test | Adapter wrapper | Medium |
