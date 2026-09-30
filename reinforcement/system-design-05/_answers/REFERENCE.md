# Reference reasoning: BuildEvent

Attempt the [design interview](../06-interview-lab.md) first. This is one defensible direction, not a unique correct architecture or a production patch.

## The core answer

Keep inventory eligibility and order transition authority in the database transaction; treat payment delivery as a separate authenticated, replayable input. The invariant remains: **Accepted holds and sales do not exceed authoritative capacity, and each logical release/payment outcome affects inventory at most once under the chosen reconciliation contract.**

Begin with the existing reservation transaction and identify the row that carries the capacity decision. The version predicate and transaction are meaningful mechanisms, but the design must also explain how retries are classified and bounded. A database serialization failure is not automatically the same error type as a zero-row optimistic update; inspect the adapter's actual error behavior before claiming every transient conflict is retried.

Release, expiry, and successful payment are competing state transitions on an order and its reserved inventory. The proposed design makes the order's eligible transition conditional and coordinates the matching counter changes in the same transaction. Repeated delivery or two expiry workers must not decrement reserved capacity twice. Test this boundary directly instead of assuming any transaction containing the writes supplies the required eligibility check.

Payment events are accepted only after authenticating the provider message using the real raw-body/signature contract. Normalized events then enter a durable identity and state-transition policy. A late success after local expiry requires reconciliation with provider evidence and inventory policy; a toy REVIEW state exposes the issue but does not decide whether to refund or allocate capacity.

The UI retains one logical checkout identity and displays pending or uncertain results honestly. It can estimate remaining hold time from server synchronization and elapsed time, but every protected server operation must check the authoritative hold state. A fresh cached event page does not make a hold valid.

## The failure answer must name the boundary

Plan competing reserve calls for the last unit, two release attempts for one pending order, and a late-success/expiry race. Assert durable counters, order status, event receipts, and unrelated tiers. Keep live-provider behavior unverified unless an explicitly authorized controlled integration actually ran.

Reject an explanation that replaces this with a technology name. A queue does not by itself decide ownership, a transaction does not automatically include an external effect, and a cache key does not enforce authorization. Ask the learner to put the failure between two concrete steps and show the accepted, rejected, and unchanged state.

## Capacity and tradeoff answer

The cache number applies to eligible public browsing representations, not authoritative reservation checks. An average of10 writes/s can still hide a burst concentrated on one tier. Model the hot event separately, bound retries, and inspect lock/serialization behavior before treating extra API replicas as a capacity solution.

The accepted cost is: This requires contention handling, explicit expiry/payment policies, durable event identities, and operational reconciliation for uncertain results. The revisit trigger is: If one event becomes a measured hot row, first bound admission and queueing for that event; partitioning must preserve the capacity invariant rather than splitting one counter into inconsistent copies.

Accept alternatives that meet the same clarified contract and expose their costs. Do not reward unnecessary components or a fabricated production traffic number. The strongest follow-up asks what requirement would make this answer wrong and how the candidate would detect that change.

## What counts as completion

The learner can explain one happy path, one competing or failed path, the authoritative data identity, and one calculation with units. They can name the difference between inspected source and proposed design. An application guarantee still needs the corresponding runtime evidence. Historical tests remain historical; no new application verification is implied by reading these notes.
