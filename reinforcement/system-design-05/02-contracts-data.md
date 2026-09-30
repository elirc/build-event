# Contracts, data ownership, and consistency

The tables are **proposed design contracts** for the worked case. They are not migration files, verified production schemas, or a claim that these exact endpoint paths exist. Compare them with the [source map](README.md) before any implementation.

## Data model

| Entity | Identity / candidate key | Important fields | Owner or purpose |
|---|---|---|---|
| TicketTier | (event_id, tier_id) | capacity, sold, reserved, version | Authoritative admission counters |
| Order/Hold | order_id | buyer, state, expiry, items, operation identity | Conditional lifecycle transition owner |
| PaymentEventReceipt | provider plus event_id | order reference, normalized kind, handling result | Durable repeated-delivery boundary |
| ReconciliationCase | case_id | order, observed facts, unresolved reason, next action | Explicit contradictory/uncertain outcome work |

Distinguish entity identity from operation identity. A record can receive many commands; a retry of one command should not automatically become a new intent. Include scope where it changes meaning. A globally unique-looking ID still needs authorization, and an opaque identifier should not be normalized as if it were human search text.

## Public API examples

| Illustrative endpoint | Input boundary | Accepted outcome | Other outcomes |
|---|---|---|---|
| POST /events/{id}/reservations | Authorized buyer, logical intent, tier quantities | 201 accepted hold with server expiry | 409 unavailable/conflict; bounded transient retry; validation errors |
| GET /orders/{id} | Authorized order identity | 200 current hold/payment/reconciliation status | No inference of failure from a missing client response |
| POST /payment-events | Provider raw body and signature under actual adapter contract | Acknowledgement after the chosen durable acceptance boundary | Invalid signature rejected; repeated event reconciles to prior handling |

For one write, add literal examples of omitted, explicit null, zero, wrong-type, stale, and unauthorized input where meaningful. Do not collapse them with a truthiness default. Return an outcome that lets the UI distinguish rejection, accepted-but-not-yet-observed work, and an uncertain response. A timeout does not prove the effect rolled back.

## Query and constraint review

Review pending-expiry scans and provider/event identity uniqueness. The counter invariant spans records/operations, so a simple field CHECK alone may not enforce every cross-row rule. Lock order, conditional transition, and transaction boundaries must be explained for multi-tier reservations and releases.

Write the actual predicate and order before proposing an index. Compare the read improvement with write/storage cost and use representative data when examining a plan. A complete cursor must match the complete order; a cursor alone does not freeze a changing dataset across requests. An index improves access to data, while a constraint or conditional transition enforces a different kind of rule.

## Consistency worksheet

Fill four rows for the design: authoritative mutation, immediate read after that mutation, another user's projection, and asynchronous notification/progress. For each, state the source of truth, acceptable staleness, and recovery action. Do not label the entire system strongly or eventually consistent without naming which operation the statement concerns.

The invariant to protect is **Accepted holds and sales do not exceed authoritative capacity, and each logical release/payment outcome affects inventory at most once under the chosen reconciliation contract.**. Identify the exact write predicate, transaction, or durable identity that enforces it. If the rule spans several records, explain why concurrent operations cannot each pass an earlier check and then commit an invalid combination. A transaction boundary and an isolation choice must be examined together.

## Compatibility, retention, and deletion

When adding a field or outcome, describe what an older client or stored object does. A safe proposal can expand readers first, backfill deliberately, and later require the new writer contract; the exact sequence depends on the repository. Do not call a schema sketch a completed migration.

Choose retention separately for authoritative records, command receipts, work intents, audit history, private source material, and cache entries. Expiring a receipt too early can change retry behavior. Keeping every private payload forever can create unnecessary exposure and operating cost. Record the product decision and recovery consequence rather than inventing a universal retention period.
