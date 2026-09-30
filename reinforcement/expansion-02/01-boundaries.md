# Boundary lessons: Hold countdowns and order-event reconciliation

## Three clocks can disagree

Read reservation.service and locate creation/use of expiresAt. Then inspect the web API boundary and any countdown consumer. Distinguish server wall time, client wall time, and elapsed time since a synchronization point. A user changing their laptop clock should not automatically extend a displayed hold.

The countdown lab accepts serverNowAtSyncMs and elapsedMs as inputs. Elapsed time is assumed monotonic and nonnegative; the model does not obtain it from a browser API. Compute the estimated server time from the synchronization point, clamp remaining time at zero, and use ceiling for displayed whole seconds so a positive fraction does not look expired prematurely.

That display remains an estimate. Network delay, tab suspension, and a stale synchronization point can make it inaccurate. The server decides whether the hold is valid when checkout proceeds. A visible “1 second left” is not a guarantee the next request will win a stock race.

## Events describe observations, not unlimited commands

Read webhook.routes and identify signature verification, order lookup, event-type handling, and downstream service calls. Write what source proves about each step and what needs a real integration test. Do not replace signature verification with the teaching event reducer; its events are already trusted synthetic inputs.

The reducer separates event delivery deduplication from order-state transitions. A duplicate event ID should not repeat an effect. A new event with an old or incompatible state implication requires a policy rather than a blind assignment. A late payment-success observation after an expired order is a reconciliation problem, not automatically permission to recreate inventory or label the order paid.

## Acknowledgement is not completion

Distinguish receiving a webhook, applying its durable order transition, generating tickets, and sending receipts. A 200 acknowledgement can be appropriate even for an already-processed event, but it does not mean every downstream side effect has completed. The actual service owns those boundaries; the model only changes a small in-memory record.

## Recovery should preserve uncertainty

Write user-visible messages for held, paid, expired, and requiresReview. Avoid showing paid just because the browser returned from a payment screen. The application needs authoritative order state and a clear recovery path when signals disagree. Keep the first block's quantity/price calculation separate from this later lifecycle.

## Make the boundary visible

For each source trace, record the caller, input representation, validation, state owner, returned value, and visible user consequence. Put a question mark beside every arrow you inferred rather than located. Resolve one question by reading its caller and one by proposing a focused test. A diagram full of accurate filenames can still miss an unhandled outcome.

End with three sentences: the invariant, the failure that would violate it, and the smallest observation that would detect the violation. Use [the source map](README.md) to keep this exercise attached to the actual repository.
