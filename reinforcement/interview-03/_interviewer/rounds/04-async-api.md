# Interviewer notes: BuildEvent / Asynchronous JavaScript and API boundaries

Keep this file closed during a first attempt. Accept behaviorally correct alternatives that satisfy the declared contract. Source-grounded explanations and honest limitations matter more than matching these words. Return to the [candidate round](../../rounds/04-async-api.md) to run a new attempt.

## How to evaluate this round

A good answer distinguishes scheduling, response arrival, and authoritative completion. It does not infer that a timeout rolled back the server or that aborting a browser request erased an accepted operation. The candidate chooses an identity that matches the intended sharing or retry boundary, then checks that identity when applying results.

For shared in-flight work, ask what remains after failure. A cleanup path must not strand later callers behind a settled rejected promise unless retaining failures is an explicit caching policy. For retries, ask which failures are eligible, how attempts are bounded, and whether repeating a mutation could duplicate an effect. Read retry policy and mutation idempotency are separate contracts.

Use a controlled schedule: launch A, launch B, resolve B, then resolve A. Require assertions about the accepted result and rejected stale work, not merely that both promises settled. Add the scope-switch or lost-response variation from the candidate's explanation. No arbitrary sleep is needed when the race is caused by an order the test can choose.

If the proposed answer needs an atomic database write, unique operation receipt, or authenticated event, make the candidate name that dependency rather than bury it inside a generic request helper. Junior success is a sound local timeline with a clearly identified external guarantee. Claims such as exactly once, safe retry, or cancellation must be narrowed to what the code and evidence actually establish.

## 08.4.1 — The browser clock moves

### Expected project reasoning

**Invariant:** The displayed estimate must not invent a longer authoritative hold.

Use server-relative synchronization plus elapsed time for a display estimate, and let the server enforce expiry. Explain suspension and resynchronization limits. A countdown is not an inventory lock.

**Plausible wrong approach:** Calculate remaining time only from the user’s editable wall clock.

Use the exact starting fixture from [the candidate round](../../rounds/04-async-api.md). Require the candidate to predict its outcome before discussing an abstract pattern. If they propose a different product policy, ask them to state it explicitly and show how the acceptance examples change; do not confuse a policy disagreement with a JavaScript error.

### Follow-up and calibration

Ask which responsibility belongs to reservation service and authoritative order-event handling and which belongs to the ticket selector and checkout status. Then remove one assumption the candidate relied on: validated input, stable identity, one caller, one process, or unchanged scope. Require an updated example, not a new collection of buzzwords.

Award 0 for an unsupported or incorrect answer, 1 for a correct explanation without a discriminating example, and 2 for a correct mechanism plus a counterexample and an appropriately scoped observation. Record separate scores for mechanism, contract, verification, and communication. Do not score an unrun browser or database check as observed evidence. The notes provide a reasoning direction, not a memorization script or a substitute for inspecting the repository.


---

## 08.4.2 — Two buyers want the last ticket

### Expected project reasoning

**Invariant:** Accepted reservations must not exceed the authoritative available capacity.

Enforce admission atomically at the server’s inventory boundary and return a truthful rejection or retry result for the other request. A client-side max quantity check only improves the form experience.

**Plausible wrong approach:** Read availability then write a reservation without concurrency protection.

Use the exact starting fixture from [the candidate round](../../rounds/04-async-api.md). Require the candidate to predict its outcome before discussing an abstract pattern. If they propose a different product policy, ask them to state it explicitly and show how the acceptance examples change; do not confuse a policy disagreement with a JavaScript error.

### Follow-up and calibration

Ask which responsibility belongs to reservation service and authoritative order-event handling and which belongs to the ticket selector and checkout status. Then remove one assumption the candidate relied on: validated input, stable identity, one caller, one process, or unchanged scope. Require an updated example, not a new collection of buzzwords.

Award 0 for an unsupported or incorrect answer, 1 for a correct explanation without a discriminating example, and 2 for a correct mechanism plus a counterexample and an appropriately scoped observation. Record separate scores for mechanism, contract, verification, and communication. Do not score an unrun browser or database check as observed evidence. The notes provide a reasoning direction, not a memorization script or a substitute for inspecting the repository.


---

## 08.4.3 — A success event arrives twice

### Expected project reasoning

**Invariant:** Replaying the same accepted event must not repeat domain side effects.

Use durable event/operation identity at the effect boundary. A pure reducer can model expected transitions but cannot verify signatures, transactional deduplication, or external billing.

**Plausible wrong approach:** Treat the number of deliveries as the number of successful orders.

Use the exact starting fixture from [the candidate round](../../rounds/04-async-api.md). Require the candidate to predict its outcome before discussing an abstract pattern. If they propose a different product policy, ask them to state it explicitly and show how the acceptance examples change; do not confuse a policy disagreement with a JavaScript error.

### Follow-up and calibration

Ask which responsibility belongs to reservation service and authoritative order-event handling and which belongs to the ticket selector and checkout status. Then remove one assumption the candidate relied on: validated input, stable identity, one caller, one process, or unchanged scope. Require an updated example, not a new collection of buzzwords.

Award 0 for an unsupported or incorrect answer, 1 for a correct explanation without a discriminating example, and 2 for a correct mechanism plus a counterexample and an appropriately scoped observation. Record separate scores for mechanism, contract, verification, and communication. Do not score an unrun browser or database check as observed evidence. The notes provide a reasoning direction, not a memorization script or a substitute for inspecting the repository.


---

## 08.4.4 — Success arrives after local expiry

### Expected project reasoning

**Invariant:** Late contradictory outcomes need an explicit reconciliation policy.

The teaching model sends this case to REVIEW; real behavior must reconcile provider evidence and inventory policy. Explain why a status switch alone cannot determine whether money moved or capacity can still be allocated.

**Plausible wrong approach:** Translate every success event directly into confirmed inventory.

Use the exact starting fixture from [the candidate round](../../rounds/04-async-api.md). Require the candidate to predict its outcome before discussing an abstract pattern. If they propose a different product policy, ask them to state it explicitly and show how the acceptance examples change; do not confuse a policy disagreement with a JavaScript error.

### Follow-up and calibration

Ask which responsibility belongs to reservation service and authoritative order-event handling and which belongs to the ticket selector and checkout status. Then remove one assumption the candidate relied on: validated input, stable identity, one caller, one process, or unchanged scope. Require an updated example, not a new collection of buzzwords.

Award 0 for an unsupported or incorrect answer, 1 for a correct explanation without a discriminating example, and 2 for a correct mechanism plus a counterexample and an appropriately scoped observation. Record separate scores for mechanism, contract, verification, and communication. Do not score an unrun browser or database check as observed evidence. The notes provide a reasoning direction, not a memorization script or a substitute for inspecting the repository.


---

## 08.4.5 — A quantity is outside the public contract

### Expected project reasoning

**Invariant:** The server validates the public numeric contract independently of browser controls.

Reject invalid quantities before inventory mutation. Use integer and range checks with precise error behavior, and separately test an allowed quantity that still exceeds current availability.

**Plausible wrong approach:** Trust min/max attributes on an HTML input as the whole validation layer.

Use the exact starting fixture from [the candidate round](../../rounds/04-async-api.md). Require the candidate to predict its outcome before discussing an abstract pattern. If they propose a different product policy, ask them to state it explicitly and show how the acceptance examples change; do not confuse a policy disagreement with a JavaScript error.

### Follow-up and calibration

Ask which responsibility belongs to reservation service and authoritative order-event handling and which belongs to the ticket selector and checkout status. Then remove one assumption the candidate relied on: validated input, stable identity, one caller, one process, or unchanged scope. Require an updated example, not a new collection of buzzwords.

Award 0 for an unsupported or incorrect answer, 1 for a correct explanation without a discriminating example, and 2 for a correct mechanism plus a counterexample and an appropriately scoped observation. Record separate scores for mechanism, contract, verification, and communication. Do not score an unrun browser or database check as observed evidence. The notes provide a reasoning direction, not a memorization script or a substitute for inspecting the repository.


---

## 08.4.6 — A pending operation is shown as failure

### Expected project reasoning

**Invariant:** Uncertain completion must not be presented as a confirmed failure.

Display a pending/unknown state and offer a bounded status reconciliation path tied to the existing operation identity. Avoid implying that starting another purchase is safe merely because the first response was lost.

**Plausible wrong approach:** Show failed and generate a new purchase identity on every timeout.

Use the exact starting fixture from [the candidate round](../../rounds/04-async-api.md). Require the candidate to predict its outcome before discussing an abstract pattern. If they propose a different product policy, ask them to state it explicitly and show how the acceptance examples change; do not confuse a policy disagreement with a JavaScript error.

### Follow-up and calibration

Ask which responsibility belongs to reservation service and authoritative order-event handling and which belongs to the ticket selector and checkout status. Then remove one assumption the candidate relied on: validated input, stable identity, one caller, one process, or unchanged scope. Require an updated example, not a new collection of buzzwords.

Award 0 for an unsupported or incorrect answer, 1 for a correct explanation without a discriminating example, and 2 for a correct mechanism plus a counterexample and an appropriately scoped observation. Record separate scores for mechanism, contract, verification, and communication. Do not score an unrun browser or database check as observed evidence. The notes provide a reasoning direction, not a memorization script or a substitute for inspecting the repository.
