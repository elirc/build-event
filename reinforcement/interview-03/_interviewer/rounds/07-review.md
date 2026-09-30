# Interviewer notes: BuildEvent / Code-review and take-home defense

Keep this file closed during a first attempt. Accept behaviorally correct alternatives that satisfy the declared contract. Source-grounded explanations and honest limitations matter more than matching these words. Return to the [candidate round](../../rounds/07-review.md) to run a new attempt.

## How to evaluate this round

A strong review is specific enough that the author can reproduce the issue. It points to a mechanism and a concrete input, then asks for a focused correction or explains a proposed one. A comment such as improve error handling is too vague unless it names the rejected or uncertain outcome and its current consequence.

Use the case invariant as the standard for blocking feedback. If two implementations satisfy it, discuss maintainability or cost as a tradeoff rather than inventing a correctness claim. Check the test diff as carefully as the implementation diff: a removed assertion can make a suite green by deleting the behavior it once protected.

For compatibility, ask whether existing callers, saved data, query keys, or operation IDs change meaning. For scope, inspect raw server responses and predicates rather than only the visible component. For asynchronous work, inspect rejection and cleanup paths as well as success. The candidate does not need to find every imaginable issue; they need to prioritize the ones this patch can actually introduce.

In the take-home defense, ask what the candidate chose not to build and why. A candid answer should name the time constraint, retained invariant, and deferred evidence. If they used an assistant, ask which assumptions they checked and which test rejected a plausible bad suggestion. Junior success is a reasoned review that helps another engineer improve the patch while preserving the distinction between requirement and preference.

## 08.7.1 — The browser clock moves

### Expected project reasoning

**Invariant:** The displayed estimate must not invent a longer authoritative hold.

Use server-relative synchronization plus elapsed time for a display estimate, and let the server enforce expiry. Explain suspension and resynchronization limits. A countdown is not an inventory lock.

**Plausible wrong approach:** Calculate remaining time only from the user’s editable wall clock.

Use the exact starting fixture from [the candidate round](../../rounds/07-review.md). Require the candidate to predict its outcome before discussing an abstract pattern. If they propose a different product policy, ask them to state it explicitly and show how the acceptance examples change; do not confuse a policy disagreement with a JavaScript error.

### Follow-up and calibration

Ask which responsibility belongs to reservation service and authoritative order-event handling and which belongs to the ticket selector and checkout status. Then remove one assumption the candidate relied on: validated input, stable identity, one caller, one process, or unchanged scope. Require an updated example, not a new collection of buzzwords.

Award 0 for an unsupported or incorrect answer, 1 for a correct explanation without a discriminating example, and 2 for a correct mechanism plus a counterexample and an appropriately scoped observation. Record separate scores for mechanism, contract, verification, and communication. Do not score an unrun browser or database check as observed evidence. The notes provide a reasoning direction, not a memorization script or a substitute for inspecting the repository.


---

## 08.7.2 — Two buyers want the last ticket

### Expected project reasoning

**Invariant:** Accepted reservations must not exceed the authoritative available capacity.

Enforce admission atomically at the server’s inventory boundary and return a truthful rejection or retry result for the other request. A client-side max quantity check only improves the form experience.

**Plausible wrong approach:** Read availability then write a reservation without concurrency protection.

Use the exact starting fixture from [the candidate round](../../rounds/07-review.md). Require the candidate to predict its outcome before discussing an abstract pattern. If they propose a different product policy, ask them to state it explicitly and show how the acceptance examples change; do not confuse a policy disagreement with a JavaScript error.

### Follow-up and calibration

Ask which responsibility belongs to reservation service and authoritative order-event handling and which belongs to the ticket selector and checkout status. Then remove one assumption the candidate relied on: validated input, stable identity, one caller, one process, or unchanged scope. Require an updated example, not a new collection of buzzwords.

Award 0 for an unsupported or incorrect answer, 1 for a correct explanation without a discriminating example, and 2 for a correct mechanism plus a counterexample and an appropriately scoped observation. Record separate scores for mechanism, contract, verification, and communication. Do not score an unrun browser or database check as observed evidence. The notes provide a reasoning direction, not a memorization script or a substitute for inspecting the repository.


---

## 08.7.3 — A success event arrives twice

### Expected project reasoning

**Invariant:** Replaying the same accepted event must not repeat domain side effects.

Use durable event/operation identity at the effect boundary. A pure reducer can model expected transitions but cannot verify signatures, transactional deduplication, or external billing.

**Plausible wrong approach:** Treat the number of deliveries as the number of successful orders.

Use the exact starting fixture from [the candidate round](../../rounds/07-review.md). Require the candidate to predict its outcome before discussing an abstract pattern. If they propose a different product policy, ask them to state it explicitly and show how the acceptance examples change; do not confuse a policy disagreement with a JavaScript error.

### Follow-up and calibration

Ask which responsibility belongs to reservation service and authoritative order-event handling and which belongs to the ticket selector and checkout status. Then remove one assumption the candidate relied on: validated input, stable identity, one caller, one process, or unchanged scope. Require an updated example, not a new collection of buzzwords.

Award 0 for an unsupported or incorrect answer, 1 for a correct explanation without a discriminating example, and 2 for a correct mechanism plus a counterexample and an appropriately scoped observation. Record separate scores for mechanism, contract, verification, and communication. Do not score an unrun browser or database check as observed evidence. The notes provide a reasoning direction, not a memorization script or a substitute for inspecting the repository.


---

## 08.7.4 — Success arrives after local expiry

### Expected project reasoning

**Invariant:** Late contradictory outcomes need an explicit reconciliation policy.

The teaching model sends this case to REVIEW; real behavior must reconcile provider evidence and inventory policy. Explain why a status switch alone cannot determine whether money moved or capacity can still be allocated.

**Plausible wrong approach:** Translate every success event directly into confirmed inventory.

Use the exact starting fixture from [the candidate round](../../rounds/07-review.md). Require the candidate to predict its outcome before discussing an abstract pattern. If they propose a different product policy, ask them to state it explicitly and show how the acceptance examples change; do not confuse a policy disagreement with a JavaScript error.

### Follow-up and calibration

Ask which responsibility belongs to reservation service and authoritative order-event handling and which belongs to the ticket selector and checkout status. Then remove one assumption the candidate relied on: validated input, stable identity, one caller, one process, or unchanged scope. Require an updated example, not a new collection of buzzwords.

Award 0 for an unsupported or incorrect answer, 1 for a correct explanation without a discriminating example, and 2 for a correct mechanism plus a counterexample and an appropriately scoped observation. Record separate scores for mechanism, contract, verification, and communication. Do not score an unrun browser or database check as observed evidence. The notes provide a reasoning direction, not a memorization script or a substitute for inspecting the repository.


---

## 08.7.5 — A quantity is outside the public contract

### Expected project reasoning

**Invariant:** The server validates the public numeric contract independently of browser controls.

Reject invalid quantities before inventory mutation. Use integer and range checks with precise error behavior, and separately test an allowed quantity that still exceeds current availability.

**Plausible wrong approach:** Trust min/max attributes on an HTML input as the whole validation layer.

Use the exact starting fixture from [the candidate round](../../rounds/07-review.md). Require the candidate to predict its outcome before discussing an abstract pattern. If they propose a different product policy, ask them to state it explicitly and show how the acceptance examples change; do not confuse a policy disagreement with a JavaScript error.

### Follow-up and calibration

Ask which responsibility belongs to reservation service and authoritative order-event handling and which belongs to the ticket selector and checkout status. Then remove one assumption the candidate relied on: validated input, stable identity, one caller, one process, or unchanged scope. Require an updated example, not a new collection of buzzwords.

Award 0 for an unsupported or incorrect answer, 1 for a correct explanation without a discriminating example, and 2 for a correct mechanism plus a counterexample and an appropriately scoped observation. Record separate scores for mechanism, contract, verification, and communication. Do not score an unrun browser or database check as observed evidence. The notes provide a reasoning direction, not a memorization script or a substitute for inspecting the repository.


---

## 08.7.6 — A pending operation is shown as failure

### Expected project reasoning

**Invariant:** Uncertain completion must not be presented as a confirmed failure.

Display a pending/unknown state and offer a bounded status reconciliation path tied to the existing operation identity. Avoid implying that starting another purchase is safe merely because the first response was lost.

**Plausible wrong approach:** Show failed and generate a new purchase identity on every timeout.

Use the exact starting fixture from [the candidate round](../../rounds/07-review.md). Require the candidate to predict its outcome before discussing an abstract pattern. If they propose a different product policy, ask them to state it explicitly and show how the acceptance examples change; do not confuse a policy disagreement with a JavaScript error.

### Follow-up and calibration

Ask which responsibility belongs to reservation service and authoritative order-event handling and which belongs to the ticket selector and checkout status. Then remove one assumption the candidate relied on: validated input, stable identity, one caller, one process, or unchanged scope. Require an updated example, not a new collection of buzzwords.

Award 0 for an unsupported or incorrect answer, 1 for a correct explanation without a discriminating example, and 2 for a correct mechanism plus a counterexample and an appropriately scoped observation. Record separate scores for mechanism, contract, verification, and communication. Do not score an unrun browser or database check as observed evidence. The notes provide a reasoning direction, not a memorization script or a substitute for inspecting the repository.
