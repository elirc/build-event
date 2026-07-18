# Verification Log

Date: 2026-05-28

## Files And Areas Inspected

- File inventory: `rg --files`.
- Git state: `git status --short -- .` from project directory. Result: `?? ./` because Git root is `C:/Users/Owner`, not the `buildevent` folder.
- Root metadata: `README.md`, `package.json`, `turbo.json`, `.env.example`, `.github/workflows/ci.yml`, `docker-compose.yml`.
- Workspaces: `apps/api/package.json`, `apps/web/package.json`, `packages/shared/package.json`, `packages/ticket-renderer/package.json`.
- API composition: `apps/api/src/server.ts`, plugins, middleware, routes, services, jobs.
- Persistence: `apps/api/prisma/schema.prisma`, `apps/api/prisma/seed.ts`.
- Shared contracts: `packages/shared/src/schemas/*.ts`, `packages/shared/src/constants/limits.ts`.
- QR package: `packages/ticket-renderer/src/qr.ts`.
- UI: event list/detail, organizer create form, checkout, scanner, tickets, provider, API client, components.
- Tests: `apps/api/tests/auth-schemas.test.ts`.

## Commands Run In This Session

| Command | Result | Notes |
| --- | --- | --- |
| `npm install` | Passed earlier | Reported 15 audit findings from dependencies. |
| `npm --workspace @ticketing/api run db:generate` | Passed earlier | Prisma Client generated. |
| `npm run typecheck` | Passed earlier | All workspaces. |
| `npm run test` | Passed earlier | One API test passed; shared/web/renderer have placeholder test scripts. |
| `npm run build` | Passed earlier | Web build emitted `<img>` warnings only. |
| `npm run lint` | Passed earlier | Warnings only for plain `<img>` in Next. |
| `Invoke-WebRequest http://localhost:3000` | Returned 200 earlier | Later discovered port belonged to another local app. |
| Browser automation via in-app browser | Failed | Browser backend `iab` unavailable. |
| `rg --files` | Passed | Used for inventory. |

## Uncertainties

- No external Stripe webhook was executed.
- No real database migration/seed was run during the documentation pass.
- No browser screenshot verification was possible because the in-app browser backend was unavailable.
- Some risks are labeled "possible" because they require integration/load tests to prove.

## Docs Created

- Full tree under `docs/upskill/`.
- Interview prep file: `docs/upskill/07-career-and-collaboration/04-interview-prep-from-this-repo.md`.

## Follow-Up Verification To Run Before Teaching From A Live App

```bash
docker compose up -d
npm --workspace @ticketing/api run db:push
npm --workspace @ticketing/api run db:seed
npm --workspace @ticketing/api run dev
cd apps/web && npx next dev --port 3002
```

Then manually open:

- `http://localhost:3002`
- `http://localhost:3002/events/techconf-2026`
- `http://localhost:3002/organizer/events/new`
