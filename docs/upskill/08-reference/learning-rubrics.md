# Learning Rubrics

## Junior Rubric

Observable behaviors:

- Can run install/dev/test commands or report failures clearly.
- Can name `apps/web`, `apps/api`, `packages/shared`, and `packages/ticket-renderer`.
- Can trace one UI route to one API route.
- Can add a small schema or component test following existing style.
- Can avoid drive-by refactors.

Self-assessment:

- [ ] I can explain `npm run typecheck` vs `npm run test`.
- [ ] I can find where event creation is validated.
- [ ] I can explain why a route needs auth.
- [ ] I can make a one-file docs/test change.

## Mid-Level Rubric

Observable behaviors:

- Can design a cross-layer change with API, schema, service, UI, and tests.
- Can identify missing permission checks and IDOR risks.
- Can write useful service/integration tests.
- Can debug by narrowing layers rather than guessing.
- Can review PRs for correctness, maintainability, and fit.

Self-assessment:

- [ ] I can explain reservation optimistic locking.
- [ ] I can identify transaction boundaries.
- [ ] I can write a test for a failure path.
- [ ] I can propose a rollback plan.

## Senior Rubric

Observable behaviors:

- Can critique architecture with evidence and uncertainty labels.
- Can identify reliability/security/performance risks before incidents.
- Can propose migrations that preserve behavior and reduce blast radius.
- Can teach others using real anchors.
- Can write RFCs and align stakeholders.

Self-assessment:

- [ ] I can explain what this repo commits maintainers to.
- [ ] I can distinguish confirmed issues from hypotheses.
- [ ] I can design observability for a critical flow.
- [ ] I can lead a risky change in stages.

## Drill Scoring

- Weak answer: names files but cannot explain ownership.
- Solid answer: traces input/output and names validation boundary.
- Strong answer: identifies invariant, risk, test strategy, and alternative design.
