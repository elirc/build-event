# Command Cheatsheet

Status values:

- Verified: run or already passed in this session.
- Inferred: present in scripts/config but not rerun during this documentation pass.
- Not yet scripted: code exists but package script is missing.

| Task | Command | Status | Evidence |
| --- | --- | --- | --- |
| Install | `npm install` | Verified earlier | `package-lock.json`, root npm workspace |
| Dev all | `npm run dev` | Inferred | `package.json:7`, `turbo.json:8-11` |
| Web dev | `npm --workspace @ticketing/web run dev` | Inferred; port 3000 conflict observed earlier | `apps/web/package.json:8` |
| Alternate web dev | `cd apps/web && npx next dev --port 3002` | Inferred | Next CLI behavior |
| API dev | `npm --workspace @ticketing/api run dev` | Inferred | `apps/api/package.json:7` |
| Build all | `npm run build` | Verified earlier | `package.json:9` |
| Typecheck all | `npm run typecheck` | Verified earlier | `package.json:11` |
| Test all | `npm run test` | Verified earlier | `package.json:12` |
| Lint all | `npm run lint` | Verified earlier | `package.json:10` |
| Format | `npm run format` | Inferred | `package.json:13` |
| API tests only | `npm --workspace @ticketing/api run test` | Verified earlier through root test | `apps/api/package.json:13` |
| Prisma generate | `npm --workspace @ticketing/api run db:generate` | Verified earlier | `apps/api/package.json:14` |
| Prisma push | `npm --workspace @ticketing/api run db:push` | Inferred | `apps/api/package.json:16` |
| Prisma migrate dev | `npm run db:migrate` | Inferred | `package.json:14` |
| Seed DB | `npm run db:seed` | Inferred | `package.json:15`, `apps/api/prisma/seed.ts` |
| Docker services | `docker compose up -d` | Inferred | `docker-compose.yml:1-20` |
| Order expiry worker | no script yet | Not yet scripted | `apps/api/src/jobs/expire-pending-orders.ts:1-27` |
| Seat hold worker | no script yet | Not yet scripted | `apps/api/src/jobs/release-seat-holds.ts:1-23` |

## Targeted Reading Commands

```bash
rg --files
rg "reserveTickets|requireEventAccess|PaymentIntent|Waitlist" apps packages
```

PowerShell line-number helper:

```powershell
$i=0; Get-Content path/to/file.ts | ForEach-Object { $i++; '{0,4}: {1}' -f $i, $_ }
```
