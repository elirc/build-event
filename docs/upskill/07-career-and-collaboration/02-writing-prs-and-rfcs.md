# 02 Writing PRs And RFCs

## PR Description Template

```md
## Summary
- What changed:
- Why:

## How I Tested
- [ ] npm run typecheck
- [ ] npm run test
- [ ] npm run lint
- [ ] npm run build
- Other:

## Risk
- Behavior risk:
- Data/migration risk:
- Security risk:
- Rollback:

## Screenshots/Logs
- UI:
- API/logs:

## Follow-Ups
- ...
```

## Commit Messages

Good:

- `test(api): cover organizer registration validation`
- `fix(api): guard duplicate check-in updates`
- `docs(upskill): add reservation trace table`

Weak:

- `fix stuff`
- `updates`
- `wip`

## When To Write An RFC

Write an RFC when a change affects architecture, data model, public API, security boundary, payment flow, or operational model.

Examples from this repo:

- Raw-body safe Stripe webhooks.
- Seat-aware checkout.
- Notification outbox.
- Reservation load testing strategy.
- Public API contract generation.

## RFC Template

```md
# RFC: [Title]

## Problem

## Goals

## Non-Goals

## Current Behavior
Anchors:
- `path:line-line`

## Proposal

## Alternatives Considered

## Data Model / API Changes

## Security Considerations

## Performance Considerations

## Test Plan

## Rollout And Rollback

## Open Questions
```

## Drill

Write an RFC for "Make order numbers concurrency-safe" using `apps/api/src/services/order-number.ts:1-8` as current behavior.
