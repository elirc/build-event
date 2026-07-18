# 03 Maintainer Communication

## Ask For Help Without Outsourcing Thinking

Good question shape:

1. What you are trying to do.
2. What you inspected.
3. What you tried.
4. What happened.
5. Your current hypothesis.
6. The smallest question.

Example:

> I am adding a reservation conflict test. I traced the route at `apps/api/src/routes/order.routes.ts:13-21` and the lock at `apps/api/src/services/reservation.service.ts:88-96`. My test is flaky because both promises sometimes fail after the first creates a pending order for the same user. I think I need two users. Is that the intended invariant?

## Bug Report Template

```md
## Summary

## Reproduction
1.
2.
3.

## Expected

## Actual

## Evidence
- Logs:
- Screenshots:
- File anchors:

## Suspected Layer

## Minimal Fix Idea
```

## Feature Proposal Template

```md
## User Story
As a ..., I want ..., so that ...

## Current Behavior

## Proposed Behavior

## Files/Flows Involved

## Risks

## Test Strategy
```

## Responding To Requested Changes

Good:

> Thanks, agreed. I replaced the role-only check with `requireEventAccess('edit')`, added a stranger-user test, and reran `npm --workspace @ticketing/api run test`.

Weak:

> Fixed.

## Respectful Disagreement

Use evidence:

> I see why moving QR generation into the transaction feels safer. My concern is transaction duration: current code commits tickets first at `apps/api/src/services/order.service.ts:52-89` and generates QR after at `apps/api/src/services/order.service.ts:91-92`. Could we keep that boundary and add a retry job instead?
