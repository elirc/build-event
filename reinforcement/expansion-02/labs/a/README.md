# Lab A: A countdown from synchronized server time

Make units and clock assumptions explicit before attaching a timer to a component.

## Exact teaching contract

Export `holdClock({expiresAtServerMs,serverNowAtSyncMs,elapsedMs})`. Timestamps must be finite Numbers; elapsedMs must be finite and nonnegative. Invalid values throw TypeError. Return `{remainingMs,seconds,expired}` with remainingMs=max(0,expiry-(serverSync+elapsed)), seconds=Math.ceil(remainingMs/1000), expired exactly when remainingMs is zero. Inputs use safe finite arithmetic for this model. Do not read real clocks or schedule timers. elapsedMs is a supplied monotonic duration, not a count of interval callbacks.

## Work the examples before the implementation

Calculate 110000 expiry,100000 sync,3500 elapsed. Repeat at9999,10000,10001 elapsed and explain the inclusive expiry boundary.

Read `check.mjs`, write expected results for two cases, and then run it. The starter deliberately throws `Not implemented`. Implement `exercise.mjs` yourself and keep the supplied assertions unchanged. Add one test for an edge that is not already asserted, then demonstrate a plausible wrong implementation fails it.

From this lab directory:

```powershell
node --test check.mjs
```

The file is explicitly named `check.mjs` rather than a test/spec filename so conventional app test discovery does not collect an unfinished teaching exercise. There is no npm install, database, network, paid model, or payment call. These are small JavaScript models; types and application integration are separate practice tasks.

## Connect the model to the application

Inspect the actual checkout hold contract and clock source. Add a browser-lifecycle test for resume/resynchronization; the pure arithmetic cannot verify the supplied elapsed measurement.

Record what is simplified: input validation already assumed, event ordering promised by the caller, a missing persistence layer, or an injected clock. A passing model is useful only when you can name the guarantee the real app still needs.

After your own attempt, read [the reasoning guide](../../_answers/GUIDE.md). The separate reference is checked with:

```powershell
node check.mjs --reference
```

This second command verifies the author's answer, not your solution. If your solution differs but meets every stated contract, compare invariants and failure cases instead of matching lines. Save the failing output, corrected output, your extra assertion, and a short explanation of why the correction is sufficient for this model.
