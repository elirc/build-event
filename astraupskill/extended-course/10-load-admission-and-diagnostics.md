# Load admission and diagnostics

## Start from the work the request creates

Read [server.ts](../../apps/api/src/server.ts), [reservation.service.ts](../../apps/api/src/services/reservation.service.ts), and the existing [ticket-drop training](../../training/README.md). The server registers a rate limit of one hundred requests per minute. Reservation can attempt its transaction multiple times and sleep between recognized optimistic conflicts. The expiry worker processes batches separately. These are visible controls and workloads, not a measured capacity guarantee.

The training folder contains prior scenarios and recorded experiments. Treat those as historical material with their stated environment and scope. This extension does not rerun them merely by linking them. If you reuse a historical latency or success count in a new report, identify it as historical and avoid implying the current checkout was measured under the same conditions.

A popular sale creates several different loads. Browsing availability can be read-heavy. Reserving inventory creates write contention on a small number of hot tiers. Checkout contacts a provider. Completion creates ticket records and artifacts. Scanner traffic later has different latency and reliability needs. A single requests-per-second number hides these differences. Build a workload mix before deciding which limit or queue protects which resource.

## Retries consume capacity

Suppose one logical reservation produces three transaction attempts before succeeding. The user counts one request; the database processes three attempts. A monitoring panel showing only successful orders can miss the extra work. Retry amplification is the ratio between underlying attempts and logical operations. It becomes especially important when contention increases, because retries can add pressure to the same resource that caused them.

The current retry delay includes random jitter that grows with attempt number. Jitter can reduce synchronized retries in a simplified workload, but it is not proof that the system stabilizes under overload. If requests arrive faster than useful work can complete, delaying some attempts does not remove the excess demand. Admission control needs an explicit policy for rejecting, queuing, or deferring work before expensive contention accumulates.

Do not solve this by queueing every request indefinitely. An unbounded queue converts immediate overload into long waits, stale requests, and memory or storage pressure. For ticket reservations, the user may no longer want the order when a delayed request finally runs. A bounded queue proposal needs deadlines, cancellation semantics, visible queue position or status where appropriate, and an idempotent identity for the eventual reservation attempt.

## Worked capacity budget

Use invented numbers for a planning exercise: assume a disposable benchmark establishes that a specific database configuration sustains a particular reservation attempt rate at an acceptable latency. If each successful logical request averages two attempts under contention, the logical throughput budget is lower than the attempt budget. If completion work shares the same database, reserve capacity for it rather than allowing new reservations to consume every connection.

These numbers must be measured for a real deployment before use. The exercise teaches the accounting, not a universal throughput estimate. Record hardware, database version, schema, initial inventory, request distribution, connection limits, and the exact revision when you run a benchmark. A result without its workload and environment is difficult to compare and easy to misuse.

Also define the terminal outcomes counted as useful. A fast sold-out response is not the same business result as a successful reservation, but it can be an appropriate outcome after inventory is exhausted. A flood of internal errors is different. Report accepted holds, legitimate stock conflicts, capacity rejections, and unexpected errors separately. A low average latency can look excellent if the system immediately fails every request.

## Timeouts and cancellation are not rollback

A client timeout tells the client that it did not observe a response in time. It does not prove the server stopped working or that a transaction did not commit. If the client blindly submits a new request after timeout, the server may see overlapping attempts. The existing pending-checkout observation helps some sequential cases, but it is not a universal request-idempotency protocol for arbitrary retries.

A proposed client operation identifier can help a server reconcile repeated requests to one logical intent. The server would need to persist the relationship and define parameter mismatch handling. Merely attaching a request header without implementing durable semantics does not change correctness. The same reasoning applies to a queue job identifier: it must be connected to the business operation and its result, not just to one transport attempt.

Cancellation has similar ambiguity. A browser closing does not automatically revoke a committed reservation. A deliberate release route exists and verifies ownership before calling release. If the release request times out, the client again needs a way to inspect current state rather than assuming either success or failure. Teach clients to reconcile uncertain outcomes through authoritative state where possible.

## Diagnostics should explain transitions

A useful trace correlates request identity, logical operation identity, order identity, and relevant attempt number. These identifiers serve different purposes. A request identifier changes across retries; an order identifier should remain stable once created. The server's request identifier generator provides correlation for an HTTP request, but it is not by itself a business idempotency key.

For reservation, record classified outcomes such as existing checkout, insufficient inventory, recognized contention retry, and unclassified database failure. For payment binding, distinguish direct winner, reconciled winner, and changed-order conflict. For completion, distinguish transaction success from artifact readiness. For scanning, distinguish invalid credential, wrong event, non-valid ticket, and lost claim. These classifications make incidents diagnosable without dumping entire request bodies or secrets into logs.

Metrics should support a question. Retry count answers whether contention is amplifying work. Oldest expired-hold age answers whether recovery is keeping up. Artifact-not-ready count answers whether completed sales can deliver credentials. Scan conflict count by event helps identify operational contention, but it should not automatically be interpreted as fraud. The meaning of a metric comes from the state transition it observes.

## Independent exercises

**BE-10.1: Retry budget.** Build a hypothetical workload in which one logical reservation averages three transaction attempts. Explain how reporting only logical request rate understates database work. Propose a metric and a bounded overload response without asserting unmeasured throughput.

**BE-10.2: Timeout reconciliation.** A client times out while reserving, then immediately retries. Draw two possible server outcomes for the first request and explain what authoritative state the client needs before deciding to create another checkout or release a hold.

**BE-10.3: Diagnostic packet.** Design a minimal incident record for a completed order with missing QR artifacts. Include identifiers and classified outcomes, omit credential values, and define one metric that would detect the backlog before many customers contact support.
