# Decision record and worked design journal

## ADR: the boundary chosen for this case

**Status:** proposed teaching decision, not an approved application migration.

**Context:** A buyer selects tickets, obtains a time-bounded server hold, completes or abandons checkout, and can reconcile an uncertain payment outcome. The countdown is an estimate; the server owns admission and expiry.

**Required invariant:** Accepted holds and sales do not exceed authoritative capacity, and each logical release/payment outcome affects inventory at most once under the chosen reconciliation contract.

**Decision:** Keep inventory eligibility and order transition authority in the database transaction; treat payment delivery as a separate authenticated, replayable input.

**Alternative considered:** Serialize reservation commands per event through a durable ordered partition, with an authoritative consumer transaction, durable receipts, and deduplication. This can smooth a hot sale burst but adds queue latency, partition ownership, and recovery work; ordering alone still does not settle uncertain payment outcomes.

**Pitfall to reject:** Enforce limits only in the selector or regard external event arrival order as the complete business truth.

**Cost accepted:** This requires contention handling, explicit expiry/payment policies, durable event identities, and operational reconciliation for uncertain results.

**Revisit trigger:** If one event becomes a measured hot row, first bound admission and queueing for that event; partitioning must preserve the capacity invariant rather than splitting one counter into inconsistent copies.

An alternative can become appropriate under a different workload or requirement. The purpose of the record is to make that change legible. A trigger should refer to measured contention, an operating requirement, a query/evaluation result, or a clear product constraint—not a preference for a more fashionable architecture.

## Worked journal: a fictional design-learning entry

The following paragraph is a teaching narrative, not a claim about the user's work or a new production incident.

My first drawing put the payment provider at the end of a simple success path. The late-success example forced me to redraw it as a separate source of evidence that can arrive after local state changes. I then traced expiry and release as writes, not cleanup chores. That revealed the need to prove the eligible transition and counter effect together, including when two workers process the same order.

My next step would be to turn the strongest claim into a falsifiable example. I would state the initial values, put the competing action or failure at a specific boundary, and identify what must remain unchanged. If the source already implements the desired mechanism, I would characterize that behavior and preserve its evidence rather than propose a replacement just to make the exercise look larger.

I would also separate three levels of confidence: the diagram appears coherent, the code contains a relevant mechanism, and an executed test demonstrates the claimed outcome. Each is useful, but they are not interchangeable. The capacity worksheet supplies another kind of evidence: arithmetic under explicit assumptions. It does not fill in a missing benchmark or prove a service meets a latency objective.

## Write your own decision journal

Record the first design you considered, the concrete counterexample that changed it, and the simpler boundary you can now explain. Include one downside of the chosen design. Then change a requirement—higher contention, stricter freshness, a second process, revoked access, or an unavailable dependency—and explain whether the decision still holds.

Keep the actual source observation next to any claim about existing behavior. Label proposed APIs and schemas as proposed. If you later discuss this in an interview, distinguish reading, modeling, implementation, and runtime verification, and identify the artifacts you personally produced.
