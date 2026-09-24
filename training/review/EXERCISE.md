# Blind review: buildevent on drop day (60 min)

**Scenario.** You joined the team three weeks before the biggest on-sale in the company's history: 50,000 people will be waiting
at 10:00:00 for 8,000 tickets. Your lead asks: *"Review `main` as if you were on call that morning. What breaks first, what
breaks worst, and what did we claim that isn't true?"*

**Scope.** Review the committed code on `main` (`git show HEAD:<path>` if the working tree has local edits):
`apps/api/src/**`, `apps/api/prisma/schema.prisma`, `packages/**/src`, `apps/web/src/app/**`, `docker-compose.yml`,
`.github/workflows/ci.yml`, `README.md`.

**Rules**
- 60 minutes, timer on. No agent, no reading `training/_answers/`.
- Every finding needs **evidence** (`file:line`) and **"what happens at 10:00:03 on drop day"**. A finding you can't make concrete is a hunch; list hunches separately.
- Rank findings by production severity: CRITICAL (tickets can't be sold or are sold wrongly) / HIGH (outage or big degradation under load) / MEDIUM / LOW.
- Tag each finding with a category: correctness · data integrity · capacity/back-pressure · failure handling · timeouts · operability · security · tests · "claimed but not true".
- Mark any finding you think is a typical **old-AI-generated smell** (fake integration, docs that claim behaviour the code lacks, tests that prove nothing, hardcoded fallbacks).

**Hints on where to look (not what to find)**
1. Follow one buyer: event page, availability, reserve, checkout, webhook, tickets, scanner.
2. For every piece of shared state (a row, a Redis key, a pool, a queue), ask: *how many requests touch it per second at 10:00?*
3. For every call to another system (Postgres, Redis, Stripe), ask: *what's the timeout, and who waits while it runs?*
4. For every background job, ask: *who starts it, and how would anyone notice that it stopped?*

**Deliverable.** `training/review/MY_FINDINGS.md` (a table: # · severity · category · evidence · drop-day consequence · AI smell?).
Then open `training/_answers/review.md` and fill in `COMPARE.md`.
