# COMPARE: my findings vs the reference review

Fill this in **after** writing `MY_FINDINGS.md` and only then reading `training/_answers/review.md`.

| Reference # | Severity | Did I find it? (yes / partly / no) | If partly or no: what did I look at instead? |
|---|---|---|---|
| 1 | | | |
| 2 | | | |
| … | | | |

## Findings I had that the reference doesn't
| My # | Is it real? (verify with code, not with vibes) | Severity after verifying |
|---|---|---|

## The pattern behind my misses
Tick the ones that apply and write one sentence of evidence for each:
- [ ] I read functions one at a time and never asked **how many requests per second** touch the same row, key or pool.
- [ ] I trusted `README.md` / file names ("expire-pending-orders") without checking that anything **imports** the job.
- [ ] I didn't ask **"what's the timeout?"** for Stripe, Redis and the Prisma pool.
- [ ] I treated the web app as a real client when parts of it are stubs.
- [ ] I didn't check infra config (`docker-compose.yml`) as code.
- [ ] I found security/authz issues (the saturated skill) and stopped looking.
- [ ] Other:

## One habit I'll use in the next review
(One sentence. For example: "For each background job, I grep for its import before reading its body.")

Score: (reference CRITICAL + HIGH found) / (reference CRITICAL + HIGH total) = ____
