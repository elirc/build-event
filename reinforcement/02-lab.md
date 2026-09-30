# Isolated lab: Summarize ticket selection with explicit units

This is a small executable model, deliberately separate from the application. It uses Node's built-in test runner and has no package install, service, database, network call, or paid API dependency. It is JavaScript so you can focus on behavior first; the transfer task connects it back to this repository's JS/TS code.

## Contract

Implement `summarizeSelection(tiers, quantities)`.

- Tiers are validated synthetic records `{id, priceCents, maxPerOrder, available}` with unique string IDs and nonnegative safe-integer numeric fields. This teaching model supports one currency only.
- quantities is an object keyed by tier ID. Missing quantities mean zero. Reject unknown tier keys with RangeError, even when their quantity is zero.
- Every present quantity must be a nonnegative safe integer no greater than both maxPerOrder and available. Reject violations with RangeError.
- Return `{quantity, totalCents, canReserve}`. Sum selected units and integer-cent line totals. Reject an unsafe-integer aggregate quantity or total with RangeError.
- canReserve is true exactly when quantity > 0. A free-ticket selection is eligible. Do not mutate either input.

canReserve here means “passes this client calculation,” not “server has reserved inventory” or “payment succeeded.”

## Work sequence

1. Read `lab/contract-check.mjs`. Predict the output of two cases on paper before editing anything.
2. Run the command below. The checked-in starter throws `Not implemented`; this first failure is intentional.
3. Implement only `lab/exercise.mjs`. Keep the tests unchanged until the supplied contract passes.
4. Add one test from your own boundary case. Explain which plausible wrong implementation it rejects.
5. Change one line of your implementation to a plausible mistake and show a test turns red. Undo only that experimental change.
6. Write down the distinction between this pure model and the real app boundary. Continue to [transfer](03-transfer.md).

From this pack's directory:

```powershell
node --test lab/contract-check.mjs
```

Or from the repository root, use `reinforcement/lab/contract-check.mjs` in that command.
Node 22.16.0 was available during authoring; no dependencies are needed for these `.mjs` files.

## Debugging prompts

- Does your button logic confuse zero price with zero quantity?
- Are you checking both current availability and per-order maximum?
- Did a hidden unknown tier survive because you iterated only known tiers?
- Did the total leave JavaScript's exact integer range?

## Completion evidence

Record the input, expected result, actual result, and the first place they diverge. A passing test with an assertion deleted does not count. Leave the app's source untouched while solving this lab.

After your attempt, compare [the reasoning guide](_answers/GUIDE.md). The separate reference implementation is checked with:

```powershell
node lab/contract-check.mjs --reference
```

That command exercises the answer, not your solution. It is for comparison after the attempt and for validating the teaching material.
