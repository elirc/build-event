# Event Ticketing Upskill Lab

This curriculum turns this repository into a training lab for a junior engineer growing toward mid-level and senior ownership. It teaches this codebase as it exists today and uses it to practice transferable engineering judgment: boundaries, contracts, validation, authorization, persistence, concurrency, testing, debugging, security, performance, and contribution workflow.

## Repo Identity

This is a TypeScript monorepo for an event ticketing platform. The frontend is a Next.js App Router app under `apps/web`; the backend is a Fastify API under `apps/api`; shared contracts live in `packages/shared`; signed QR ticket rendering lives in `packages/ticket-renderer`. The API uses Prisma with PostgreSQL models in `apps/api/prisma/schema.prisma:1-376`, Redis/BullMQ worker files in `apps/api/src/jobs/expire-pending-orders.ts:1-27` and `apps/api/src/jobs/release-seat-holds.ts:1-23`, and Stripe integration through `apps/api/src/services/order.service.ts:29-49` plus `apps/api/src/routes/webhook.routes.ts:10-43`. The key product flows are event discovery, organizer event creation, ticket reservation, checkout completion, QR generation, scanner check-in, seat holding, and waitlist offers. The code is freshly scaffolded and useful as a learning repo, but it should be treated as a work-in-progress rather than production-complete.

## How To Use This

### One Weekend

1. Read [00-fast-track.md](00-fast-track.md).
2. Trace event discovery and reservation in [01-codebase-cartography/05-key-flows.md](01-codebase-cartography/05-key-flows.md).
3. Complete two drills in [04-code-reading-gym/01-annotation-drills.md](04-code-reading-gym/01-annotation-drills.md).
4. Attempt one easy ticket from [06-contribution-practice/01-good-first-tickets.md](06-contribution-practice/01-good-first-tickets.md).

### Two Weeks

1. Read all of [01-codebase-cartography](01-codebase-cartography/README.md).
2. Study TypeScript, React, Fastify, Prisma, and workspace tooling in [02-stack-and-language-mastery](02-stack-and-language-mastery/README.md).
3. Write or sketch two missing tests from [05-quality-engineering/02-writing-tests-here.md](05-quality-engineering/02-writing-tests-here.md).
4. Do four review katas from [04-code-reading-gym/04-review-katas.md](04-code-reading-gym/04-review-katas.md).

### Eight Weeks

1. Work through one module per week.
2. Build one mid-level feature ticket from [06-contribution-practice/02-mid-level-feature-tickets.md](06-contribution-practice/02-mid-level-feature-tickets.md).
3. Write one RFC using [07-career-and-collaboration/02-writing-prs-and-rfcs.md](07-career-and-collaboration/02-writing-prs-and-rfcs.md).
4. Do the interview prep circuit in [07-career-and-collaboration/04-interview-prep-from-this-repo.md](07-career-and-collaboration/04-interview-prep-from-this-repo.md).

### Ongoing Contribution Practice

Use [08-reference/risk-register.md](08-reference/risk-register.md) to find realistic improvement areas. Keep changes small, follow existing patterns, write tests before widening behavior, and document risks in PR descriptions.

## Recommended Paths

| Learner | Path |
| --- | --- |
| Brand-new junior | Fast track, system map, glossary, language runtime, annotation drills, good-first tickets. |
| Junior with stack familiarity | Key flows, validation/auth, data model, writing tests, debugging scenarios, review katas. |
| Mid-level engineer new to this repo | File reading order, boundaries, pattern catalog, risk register, mid-level feature tickets. |
| Senior architecture reviewer | Architecture critique, risk register, observability, senior build projects, RFC guide. |

## Major Learning Tracks

- Product flow tracing: follow values from UI to API to database to side effects.
- TypeScript contracts: shared Zod schemas, DTO shapes, Prisma-generated types, and unsafe casts.
- Backend ownership: Fastify route boundaries, service logic, Prisma transactions, jobs, webhooks, and error translation.
- Frontend ownership: Server Components, client components, form state, React Query setup, API client behavior, and scanner UI.
- Quality engineering: test layers, debugging, performance, security, observability, and PR discipline.
- Career growth: code review, RFCs, maintainer communication, and interview storytelling.

## Conventions

- File claims are anchored with `path:line-line` when relative links would be noisy across nested docs.
- Fake code is always labeled `Illustrative fake code: not from this repo.`
- Drills ask you to write annotations, trace tables, review comments, or design notes.
- Self-grading rubrics use observable behavior: what you can locate, explain, test, critique, and improve.
- Verification notes identify commands run, files inspected, and uncertainties.

## Senior Mindset

A junior asks, "How do I make it work?" A mid-level engineer asks, "Is this the right pattern, and can I change it safely across layers?" A senior asks, "What does this commit us to, who pays the cost, what are the failure modes, and how do we reduce risk without adding unnecessary churn?" Use this repo to practice moving from implementation to ownership.

## Verification Notes

- Inspected with `rg --files`, package manifests, README, Docker, CI, Prisma schema, shared schemas, API routes/services, worker files, UI routes, and the one existing test.
- Earlier checks in this session: `npm run typecheck`, `npm run test`, `npm run lint`, and `npm run build` passed after initial fixes. See [08-reference/verification-log.md](08-reference/verification-log.md).
- Browser automation was attempted but the in-app browser backend was unavailable. Local HTTP checks showed port conflict on `3000`; a later alternate-port attempt was interrupted before completion.
