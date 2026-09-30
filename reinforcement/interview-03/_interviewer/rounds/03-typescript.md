# Interviewer notes: BuildEvent / TypeScript, schemas, and public contracts

Keep this file closed during a first attempt. Accept behaviorally correct alternatives that satisfy the declared contract. Source-grounded explanations and honest limitations matter more than matching these words. Return to the [candidate round](../../rounds/03-typescript.md) to run a new attempt.

## How to evaluate this round

Look for a clear distinction between compile-time reasoning and runtime trust. A cast changes what the checker assumes; it does not inspect a payload. The candidate should name the validator or construction boundary and explain why downstream functions may rely on its output. Not every internal helper needs to validate the same data again if the ownership and preconditions are explicit.

Ask the candidate to enumerate the legal outcome combinations. A discriminant should let the consumer handle the variant's required data without a chain of unrelated optional checks. In a TypeScript sketch, an exhaustive branch can expose a newly added variant during compilation; the candidate should still explain how an older deployed client handles an unfamiliar server value at runtime.

For optional values, insist on concrete examples rather than slogans. A missing patch field can mean preserve, null can mean clear, and zero can be a valid number, but the actual endpoint decides those meanings. Reject accidental policies introduced by truthiness or a generic object spread. Ask whether validation should reject unknown keys or strip them, and require that choice to be visible in tests.

Finish with a migration question: can a stored record or an older client still cross this boundary? Accept a narrowly scoped fallback with an old fixture. Do not reward a schema rewrite that silently changes behavior for existing callers. Junior success is an explainable contract with representative runtime examples, not the most elaborate generic type.

## 08.3.1 — The browser clock moves

### Expected project reasoning

**Invariant:** The displayed estimate must not invent a longer authoritative hold.

Use server-relative synchronization plus elapsed time for a display estimate, and let the server enforce expiry. Explain suspension and resynchronization limits. A countdown is not an inventory lock.

**Plausible wrong approach:** Calculate remaining time only from the user’s editable wall clock.

Use the exact starting fixture from [the candidate round](../../rounds/03-typescript.md). Require the candidate to predict its outcome before discussing an abstract pattern. If they propose a different product policy, ask them to state it explicitly and show how the acceptance examples change; do not confuse a policy disagreement with a JavaScript error.

### Follow-up and calibration

Ask which responsibility belongs to reservation service and authoritative order-event handling and which belongs to the ticket selector and checkout status. Then remove one assumption the candidate relied on: validated input, stable identity, one caller, one process, or unchanged scope. Require an updated example, not a new collection of buzzwords.

Award 0 for an unsupported or incorrect answer, 1 for a correct explanation without a discriminating example, and 2 for a correct mechanism plus a counterexample and an appropriately scoped observation. Record separate scores for mechanism, contract, verification, and communication. Do not score an unrun browser or database check as observed evidence. The notes provide a reasoning direction, not a memorization script or a substitute for inspecting the repository.


---

## 08.3.2 — Two buyers want the last ticket

### Expected project reasoning

**Invariant:** Accepted reservations must not exceed the authoritative available capacity.

Enforce admission atomically at the server’s inventory boundary and return a truthful rejection or retry result for the other request. A client-side max quantity check only improves the form experience.

**Plausible wrong approach:** Read availability then write a reservation without concurrency protection.

Use the exact starting fixture from [the candidate round](../../rounds/03-typescript.md). Require the candidate to predict its outcome before discussing an abstract pattern. If they propose a different product policy, ask them to state it explicitly and show how the acceptance examples change; do not confuse a policy disagreement with a JavaScript error.

### Follow-up and calibration

Ask which responsibility belongs to reservation service and authoritative order-event handling and which belongs to the ticket selector and checkout status. Then remove one assumption the candidate relied on: validated input, stable identity, one caller, one process, or unchanged scope. Require an updated example, not a new collection of buzzwords.

Award 0 for an unsupported or incorrect answer, 1 for a correct explanation without a discriminating example, and 2 for a correct mechanism plus a counterexample and an appropriately scoped observation. Record separate scores for mechanism, contract, verification, and communication. Do not score an unrun browser or database check as observed evidence. The notes provide a reasoning direction, not a memorization script or a substitute for inspecting the repository.


---

## 08.3.3 — A success event arrives twice

### Expected project reasoning

**Invariant:** Replaying the same accepted event must not repeat domain side effects.

Use durable event/operation identity at the effect boundary. A pure reducer can model expected transitions but cannot verify signatures, transactional deduplication, or external billing.

**Plausible wrong approach:** Treat the number of deliveries as the number of successful orders.

Use the exact starting fixture from [the candidate round](../../rounds/03-typescript.md). Require the candidate to predict its outcome before discussing an abstract pattern. If they propose a different product policy, ask them to state it explicitly and show how the acceptance examples change; do not confuse a policy disagreement with a JavaScript error.

### Follow-up and calibration

Ask which responsibility belongs to reservation service and authoritative order-event handling and which belongs to the ticket selector and checkout status. Then remove one assumption the candidate relied on: validated input, stable identity, one caller, one process, or unchanged scope. Require an updated example, not a new collection of buzzwords.

Award 0 for an unsupported or incorrect answer, 1 for a correct explanation without a discriminating example, and 2 for a correct mechanism plus a counterexample and an appropriately scoped observation. Record separate scores for mechanism, contract, verification, and communication. Do not score an unrun browser or database check as observed evidence. The notes provide a reasoning direction, not a memorization script or a substitute for inspecting the repository.


---

## 08.3.4 — Success arrives after local expiry

### Expected project reasoning

**Invariant:** Late contradictory outcomes need an explicit reconciliation policy.

The teaching model sends this case to REVIEW; real behavior must reconcile provider evidence and inventory policy. Explain why a status switch alone cannot determine whether money moved or capacity can still be allocated.

**Plausible wrong approach:** Translate every success event directly into confirmed inventory.

Use the exact starting fixture from [the candidate round](../../rounds/03-typescript.md). Require the candidate to predict its outcome before discussing an abstract pattern. If they propose a different product policy, ask them to state it explicitly and show how the acceptance examples change; do not confuse a policy disagreement with a JavaScript error.

### Follow-up and calibration

Ask which responsibility belongs to reservation service and authoritative order-event handling and which belongs to the ticket selector and checkout status. Then remove one assumption the candidate relied on: validated input, stable identity, one caller, one process, or unchanged scope. Require an updated example, not a new collection of buzzwords.

Award 0 for an unsupported or incorrect answer, 1 for a correct explanation without a discriminating example, and 2 for a correct mechanism plus a counterexample and an appropriately scoped observation. Record separate scores for mechanism, contract, verification, and communication. Do not score an unrun browser or database check as observed evidence. The notes provide a reasoning direction, not a memorization script or a substitute for inspecting the repository.


---

## 08.3.5 — A quantity is outside the public contract

### Expected project reasoning

**Invariant:** The server validates the public numeric contract independently of browser controls.

Reject invalid quantities before inventory mutation. Use integer and range checks with precise error behavior, and separately test an allowed quantity that still exceeds current availability.

**Plausible wrong approach:** Trust min/max attributes on an HTML input as the whole validation layer.

Use the exact starting fixture from [the candidate round](../../rounds/03-typescript.md). Require the candidate to predict its outcome before discussing an abstract pattern. If they propose a different product policy, ask them to state it explicitly and show how the acceptance examples change; do not confuse a policy disagreement with a JavaScript error.

### Follow-up and calibration

Ask which responsibility belongs to reservation service and authoritative order-event handling and which belongs to the ticket selector and checkout status. Then remove one assumption the candidate relied on: validated input, stable identity, one caller, one process, or unchanged scope. Require an updated example, not a new collection of buzzwords.

Award 0 for an unsupported or incorrect answer, 1 for a correct explanation without a discriminating example, and 2 for a correct mechanism plus a counterexample and an appropriately scoped observation. Record separate scores for mechanism, contract, verification, and communication. Do not score an unrun browser or database check as observed evidence. The notes provide a reasoning direction, not a memorization script or a substitute for inspecting the repository.


---

## 08.3.6 — A pending operation is shown as failure

### Expected project reasoning

**Invariant:** Uncertain completion must not be presented as a confirmed failure.

Display a pending/unknown state and offer a bounded status reconciliation path tied to the existing operation identity. Avoid implying that starting another purchase is safe merely because the first response was lost.

**Plausible wrong approach:** Show failed and generate a new purchase identity on every timeout.

Use the exact starting fixture from [the candidate round](../../rounds/03-typescript.md). Require the candidate to predict its outcome before discussing an abstract pattern. If they propose a different product policy, ask them to state it explicitly and show how the acceptance examples change; do not confuse a policy disagreement with a JavaScript error.

### Follow-up and calibration

Ask which responsibility belongs to reservation service and authoritative order-event handling and which belongs to the ticket selector and checkout status. Then remove one assumption the candidate relied on: validated input, stable identity, one caller, one process, or unchanged scope. Require an updated example, not a new collection of buzzwords.

Award 0 for an unsupported or incorrect answer, 1 for a correct explanation without a discriminating example, and 2 for a correct mechanism plus a counterexample and an appropriately scoped observation. Record separate scores for mechanism, contract, verification, and communication. Do not score an unrun browser or database check as observed evidence. The notes provide a reasoning direction, not a memorization script or a substitute for inspecting the repository.
