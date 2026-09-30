# Lab B: Reconcile trusted order observations

Practice duplicate and late-event policies without a payment provider or side effects.

## Exact teaching contract

Export `observeOrder(order,event)`. Order is a validated `{status,seen}` with status PENDING,PAID,EXPIRED,REVIEW and an array of event IDs. Event is validated `{id,type}` where type is paymentSucceeded or expired. If id is already seen, return the identical order. For a new event: PENDING success→PAID; PENDING expiry→EXPIRED; EXPIRED success→REVIEW; every other combination preserves status. Append id to a new seen array. Do not mutate input. These events are already trusted: signature checks, amount checks, inventory, refunds, and durable deduplication are outside this model.

## Work the examples before the implementation

Predict expiry then success, success then expiry, repeated success with the same ID, and two distinct success IDs. Explain which sequences require reconciliation rather than a silent status assignment.

Read `check.mjs`, write expected results for two cases, and then run it. The starter deliberately throws `Not implemented`. Implement `exercise.mjs` yourself and keep the supplied assertions unchanged. Add one test for an edge that is not already asserted, then demonstrate a plausible wrong implementation fails it.

From this lab directory:

```powershell
node --test check.mjs
```

The file is explicitly named `check.mjs` rather than a test/spec filename so conventional app test discovery does not collect an unfinished teaching exercise. There is no npm install, database, network, paid model, or payment call. These are small JavaScript models; types and application integration are separate practice tasks.

## Connect the model to the application

Trace webhook.routes and order.service. Map the synthetic policy to actual domain states and write an integration fixture for late/duplicate observations at the durable boundary.

Record what is simplified: input validation already assumed, event ordering promised by the caller, a missing persistence layer, or an injected clock. A passing model is useful only when you can name the guarantee the real app still needs.

After your own attempt, read [the reasoning guide](../../_answers/GUIDE.md). The separate reference is checked with:

```powershell
node check.mjs --reference
```

This second command verifies the author's answer, not your solution. If your solution differs but meets every stated contract, compare invariants and failure cases instead of matching lines. Save the failing output, corrected output, your extra assertion, and a short explanation of why the correction is sufficient for this model.
