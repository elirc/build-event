# 04 Tooling And Build System

## Concept: Monorepo Task Graph

Turbo runs workspace scripts and understands dependencies. This matters because API and web depend on shared packages.

**Repo examples:**

- Root workspaces in `package.json:18-21`.
- Turbo build depends on upstream builds in `turbo.json:4-7`.
- Typecheck depends on upstream build in `turbo.json:13-15`.

Failure modes:

- Changing shared package exports without rebuilding consumers.
- Confusing root scripts with workspace scripts.
- CI passing because a package has placeholder tests.

Drill: If `packages/shared/src/schemas/order.schemas.ts` changes, which workspaces should typecheck?

## Concept: Codegen

Prisma Client is generated from schema. Generated types are not source-of-truth; the schema is.

**Repo examples:**

- Prisma generator in `apps/api/prisma/schema.prisma:6-8`.
- API build runs `prisma generate` in `apps/api/package.json:8`.
- CI runs `npm --workspace @ticketing/api run db:push` before checks in `.github/workflows/ci.yml:49`.

Failure modes:

- Stale Prisma Client after schema change.
- Schema changed without migration strategy.
- CI uses `db:push`, but production usually needs migrations.

Drill: Write a safe schema-change checklist for adding `Order.refundReason`.

## Concept: Lint, Typecheck, Test, Build

These checks answer different questions.

| Command | Question | Evidence |
| --- | --- | --- |
| `npm run lint` | Does code follow static quality rules? | `package.json:10`, workspace lint scripts |
| `npm run typecheck` | Do types line up across packages? | `package.json:11`, `turbo.json:13-15` |
| `npm run test` | Do tests pass? | `package.json:12`, `apps/api/tests/auth-schemas.test.ts:1-16` |
| `npm run build` | Can packages compile for production? | `package.json:9`, workspace build scripts |

Failure modes:

- A passing typecheck does not prove behavior.
- A passing test suite is weak if it only has one test.
- Next build includes lint warnings for `<img>` but still passes.

Drill: For a reservation bug, which command catches syntax, which catches type drift, which should catch behavior?

## Concept: Local Infra

Postgres and Redis run through Docker. Stripe is external unless mocked.

**Repo examples:**

- Postgres in `docker-compose.yml:2-11`.
- Redis in `docker-compose.yml:13-17`.
- API env validation in `apps/api/src/config.ts:4-20`.

Failure modes:

- Tests accidentally require real Stripe.
- Worker tests require Redis unless isolated.
- Local defaults hide missing production secrets.

Drill: Identify which tests should use real Postgres and which should mock dependencies.
