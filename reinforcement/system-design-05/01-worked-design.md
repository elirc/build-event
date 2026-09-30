# Worked design: Design ticket holds and payment reconciliation without overselling inventory

## Start with a bounded user journey

A buyer selects tickets, obtains a time-bounded server hold, completes or abandons checkout, and can reconcile an uncertain payment outcome. The countdown is an estimate; the server owns admission and expiry.

The invariant is: **Accepted holds and sales do not exceed authoritative capacity, and each logical release/payment outcome affects inventory at most once under the chosen reconciliation contract.**

Non-goals: Do not cache inventory admission as if it were public catalog content, promise that a browser countdown locks stock, or replace payment uncertainty with an automatic new purchase attempt.

Before choosing infrastructure, write three acceptance examples: an ordinary successful operation, a repeated or conflicting operation, and an unavailable dependency. Define what the user can still do in each case. A phrase such as highly available is incomplete until you name the operation and the behavior allowed when a dependency fails.

## Worked target architecture

This is the teaching design to evaluate, not a deployment inventory. [Source observations](README.md) distinguish what is present from what is proposed.

```mermaid
flowchart LR
    Buyer[Ticket selector] --> Reserve[Reservation API]
    Reserve --> DB[(Tier counters holds and orders)]
    Buyer --> Provider[Payment adapter]
    Provider --> Events[Authenticated payment-event handler]
    Events --> DB
    Expiry[Expiry/reconciliation worker] --> DB
    DB --> Status[Order status read]
    Status --> Buyer
```

Begin with the existing reservation transaction and identify the row that carries the capacity decision. The version predicate and transaction are meaningful mechanisms, but the design must also explain how retries are classified and bounded. A database serialization failure is not automatically the same error type as a zero-row optimistic update; inspect the adapter's actual error behavior before claiming every transient conflict is retried.

Release, expiry, and successful payment are competing state transitions on an order and its reserved inventory. The proposed design makes the order's eligible transition conditional and coordinates the matching counter changes in the same transaction. Repeated delivery or two expiry workers must not decrement reserved capacity twice. Test this boundary directly instead of assuming any transaction containing the writes supplies the required eligibility check.

Payment events are accepted only after authenticating the provider message using the real raw-body/signature contract. Normalized events then enter a durable identity and state-transition policy. A late success after local expiry requires reconciliation with provider evidence and inventory policy; a toy REVIEW state exposes the issue but does not decide whether to refund or allocate capacity.

The UI retains one logical checkout identity and displays pending or uncertain results honestly. It can estimate remaining hold time from server synchronization and elapsed time, but every protected server operation must check the authoritative hold state. A fresh cached event page does not make a hold valid.

## Read the diagram as a set of obligations

For each arrow, state the caller, trust context, timeout or transaction boundary, and observable outcome. Label a database write differently from a notification hint or a local draft update. A line crossing into a worker or provider is a potential failure window; it does not inherit atomicity from an earlier database transaction.

Choose one authoritative record for each decision. Derived caches and UI projections can be rebuilt only if the source of truth and reconstruction policy are clear. A read replica or cached response can be appropriate for some reads while being inappropriate for the admission decision that protects the invariant. Name that distinction before adding either component.

## First implementation slice and later growth

The first proposed slice should support the bounded journey with the existing architecture wherever possible. Include contract validation, authorization, the decisive state transition, a truthful response, and the focused regression that rejects the named failure. If the existing code already meets the behavior, the useful work is characterization and evidence rather than replacement.

Scale in response to a specific bottleneck. More stateless API instances may help request handling while leaving a hot row, connection limit, provider quota, or downstream queue unchanged. A queue can smooth a burst but cannot make sustained arrival exceed processing capacity indefinitely. A cache can reduce eligible reads but adds identity and freshness obligations.

Explain one alternative that could be correct under different requirements. Use the [decision record](05-design-decisions.md) to state the cost of your choice and the observation that would make you reconsider it. The goal is a design another engineer can challenge with a concrete failure, not the largest possible collection of boxes.
