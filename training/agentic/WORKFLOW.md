# Agentic workflow: ladder M1 (inventory under spike), run end to end

You direct, the agents type, you own the result. Budget: about half a day. Keep every artifact in `training/agentic/run-<date>/`.

## 0. Baseline (you, 20 min)
Scratch Postgres up, `prisma db push`, then run `node --import tsx training/tools/drop-sim.mts reserve --buyers 40 --capacity 150 --pool 9` **and** `--buyers 200`,
three times each. Save the output as `run-<date>/baseline.txt`, and save the Postgres log lines (`could not serialize …`) too. **Without a baseline, no agent claim is checkable.**

## 1. Spec + design note (you, 45 min, no agent)
`run-<date>/SPEC.md`, ≤ 1 page: the outcome contract (201 / 409 / 503 + Retry-After, never 5xx), the invariant (`reservedCount == Σ pending qty`, never > capacity),
the chosen design (M1 "explain before touching" Q3) with *why*, the files allowed to change, the non-goals (no waiting room, no schema rename), and the exact acceptance
commands + numbers. The agent gets this file, not a chat summary.

## 2. Implementer agent
Prompt skeleton:
> Implement `training/agentic/run-<date>/SPEC.md` in `apps/api`. Only touch the listed files plus new tests. Write the concurrency integration test **first** and show it
> failing on the current code. Then make it pass. Run `npx tsc --noEmit`, `npx vitest run`, and the two `drop-sim` commands, and paste raw outputs. Don't change `drop-sim.mts`.

Work in a worktree: `git worktree add ..\be-m1 -b training/m1-agentic HEAD`.

## 3. Adversarial reviewer (a different model if you have one; otherwise a fresh session with no implementer context)
> You are reviewing a diff to a ticketing API before a 50k-user on-sale. Review ONLY: correctness of the inventory invariant under concurrency, isolation-level
> semantics, transaction scope and lock hold time, pool usage, error-to-status mapping, test validity (does the test actually run concurrently against Postgres?),
> and failure handling. No style comments. For each finding: file:line, the failing interleaving or input, and the severity. Also list every claim in the PR text you could not verify from the diff.

## 4. Revision (implementer) → 5. Verification (you, not an agent)
Checklist; tick each with evidence:
- [ ] I ran the tests myself. The concurrency test **fails on `main`** and passes on the branch (a test that passes on both proves nothing).
- [ ] I read the whole diff. Is there any `catch` that swallows errors, any `// TODO`, any constant that makes the test pass (e.g. capacity hard-coded)?
- [ ] My `drop-sim` numbers vs the agent's pasted numbers match within noise. They came from *my* run.
- [ ] 0 × 5xx at 40 and 200 buyers, and `[counter matches orders]` on every run.
- [ ] No network call or sleep inside `$transaction`. `maxWait` and `timeout` weren't raised to hide the problem.
- [ ] The order-number change: is it unique under concurrency, and is it reversible? If it's a sequence, is there a real migration, given `.gitignore` excludes the migrations folder?
- [ ] Is the isolation-level change deliberate and explained in the PR?
- [ ] Fake or placeholder behaviour: mocked Prisma in a test that claims to test concurrency; `Promise.all` over a *sequential* loop; `vi.useFakeTimers` hiding real waits.

## 6. Your explanation (graded)
Write `run-<date>/EXPLANATION.md` (≤ 1 page) **without the agent**: why `main` returned 500s, why the new design can't oversell (say which lock and which `WHERE`),
what happens at request #201, and what you'd do next (M3). Then give the reviewer agent your explanation + `_answers/ladder-M1.md` and ask it to grade
mechanism accuracy (0-4), evidence (0-3), trade-offs (0-3), and to list every sentence it considers hand-waving.
