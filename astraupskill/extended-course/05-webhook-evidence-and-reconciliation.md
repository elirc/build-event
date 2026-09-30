# Webhook evidence and reconciliation

## A callback is a new entry point

Read [webhook.routes.ts](../../apps/api/src/routes/webhook.routes.ts), [server.ts](../../apps/api/src/server.ts), and the completion and release methods already studied. The payment provider callback is not simply the continuation of the customer's checkout HTTP request. It arrives independently, can carry a different failure and retry pattern, and must establish its own authenticity before using payload data to select local work.

The route checks for a signature header and invokes the provider library's event constructor with a body, signature, and configured webhook secret. A missing header produces a bad-request response. Construction failures also produce a bad-request response. Only a successfully constructed event reaches the type-specific handling. This structure is the authenticity boundary visible in the route.

The route accepts a string or buffer body directly; otherwise it constructs a JSON string from the parsed body. That fallback is important to review because signature verification commonly depends on the precise representation expected by the provider contract. This course does not claim that reserializing an object preserves an original wire representation. A source review should trace body parsing and plugin registration before concluding that valid real callbacks will pass. A mocked constructor accepting any string would not expose representation problems.

## Authentication does not establish every business relation

For a payment-success event, the handler reads `metadata.orderId`, loads the order, and completes it if its current status is pending. For a cancellation event, it reads the same metadata identifier and releases the reservation when the identifier is present. These are the business links visible in the handler. The shown success branch does not additionally compare the event object's identifier to the order's stored payment-intent identifier, or compare paid amount and currency to local expectations.

Do not turn that observation into an unsupported claim that arbitrary unauthenticated callers can complete orders. The signature constructor is an earlier gate. The precise review finding is that an authentic provider event still needs application-level correspondence rules, and this handler uses metadata and pending status for the correspondence shown here. Authentic origin and correct local association are different claims.

A proposed verification layer might require the persisted intent binding to match, compare expected amount and currency, and record the provider event identity. It would also need a policy for a legitimate success event arriving before the local binding becomes visible. Rejecting every temporarily unbound event without a recovery path could lose real payments. Good validation design describes mismatches, late binding, and retry behavior together rather than adding checks without considering ordering.

## Worked trace: success after expiration

The customer starts a payment while the order is pending. The local expiry worker later releases the reservation and marks the order expired. A success callback then arrives. The handler reloads the order and sees a non-pending state, so it does not call completion from that branch. It still reaches its normal received response if nothing else throws. The callback acknowledgement therefore does not mean that tickets were issued.

This can be a correct technical result while leaving an unresolved business incident: the provider reports money received, but the local order has no completed entitlement. The source shown does not automatically refund or reallocate on this branch. A proposed reconciliation queue could record the mismatch for a policy decision. The lesson is to separate transport acknowledgement from successful fulfillment and from financial settlement.

Now reverse the order: completion wins first, then a cancellation callback arrives. Release reads the completed order and returns without changing it. That is not a complete refund policy either. The provider's event meanings and possible transitions must be understood before mapping cancellation to entitlement removal. This chapter only describes the source's current routing and the need for a business-state policy.

## Duplicate events and post-commit failure

A duplicate success callback finds a completed order and skips completion. This helps avoid issuing tickets again after a successful earlier completion. But recall the artifact gap: completion can commit ticket rows and then fail during QR generation. If that exception escapes the handler, a later provider retry can find the order already completed and skip the generation path. Retrying the callback is therefore not sufficient evidence that all artifacts will eventually become ready.

Track three separate states in the incident table: provider event delivery, local entitlement completion, and artifact readiness. A single boolean received response cannot describe them all. A row may say callback failed, order completed, one artifact missing. Another may say callback acknowledged, order expired, payment successful. These combinations look contradictory only when the system is incorrectly reduced to one status.

The handler shown does not persist a processed-event ledger. That absence does not automatically mean every duplicate causes duplicated database effects; the order-state guards provide some protection. Conversely, adding a processed-event ledger would not automatically fix incomplete fulfillment. If the event is marked processed before all required effects become recoverable, the ledger can prevent useful retries. Define precisely what processed means and where recovery responsibility moves after that marker is written.

## Test at the right boundary

A handler interaction test can provide a constructed event and assert that a pending order invokes completion, a completed order does not, and cancellation invokes release only when the metadata identifier is present. A signature-path test should exercise missing and rejected signatures. A body-representation test must use the actual parsing setup and verifier behavior appropriate to the provider contract; a stub that accepts arbitrary payloads cannot establish compatibility.

A database-backed callback test can verify that duplicate successful events do not create additional tickets under the chosen schedule. An artifact-failure test can show the committed entitlement and missing readiness after a rejected generation. A provider sandbox test, if separately authorized and configured, can examine real delivery and signature behavior. These experiments should not be merged into one vague statement that webhooks were tested.

Keep payload logging constrained. Teaching fixtures should use invented identifiers and omit real customer or credential data. An incident report usually needs event identity, order identity, observed local state, and a classified outcome. It does not need to reproduce an entire signed payload or secret. This is a practical observability design choice: retain enough correlation to investigate without making the diagnostic artifact a second sensitive datastore.

## A reconciliation design exercise

Propose a table of mismatch categories before selecting infrastructure. Categories might include success for an expired order, success for an unknown order, mismatched bound intent, and completed entitlement with missing artifacts. For each, define whether the system can repair automatically, needs a retry after local state catches up, or needs an operator decision. Do not assign automatic inventory allocation to every paid event without checking capacity and fairness implications.

Then define convergence. A repeated inspection of the same mismatch should not create a second refund, duplicate tickets, or repeatedly notify the customer. That requires stable action identities and durable result evidence in the proposed design. The current handler is not a distributed transaction coordinator. Your proposal should be honest about remote operations that can time out after succeeding and local writes that can fail after a remote response.

**BE-05.1: Acknowledgement matrix.** Produce three rows: pending success with completed artifacts, expired-order success, and completion followed by artifact failure. For each, record local entitlement state, artifact state, and whether the handler normally reaches its received response. State assumptions where an exception changes the result.

**BE-05.2: Authentic but mismatched.** Explain why a valid signature does not by itself prove that the local order, bound intent, amount, and currency correspond. Propose a correspondence check and a recovery policy for events arriving before binding. Do not claim those additions already exist.

**BE-05.3: Event ledger review.** A teammate proposes marking an event processed immediately after signature verification. Give a failure schedule that makes this marker premature. Define a narrower durable meaning for the marker or a separate pending-work record that preserves recovery after interruption.
