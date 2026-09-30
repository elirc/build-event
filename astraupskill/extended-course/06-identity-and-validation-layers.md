# Identity and validation layers

## Read the route before judging the service

Read [order.routes.ts](../../apps/api/src/routes/order.routes.ts), [order.schemas.ts](../../packages/shared/src/schemas/order.schemas.ts), [auth.ts](../../apps/api/src/middleware/auth.ts), and [checkin.routes.ts](../../apps/api/src/routes/checkin.routes.ts). Earlier lessons deliberately identified service-level questions without assuming how callers behave. This chapter resolves some of those questions by following the HTTP boundary. The method is transferable: locate the layer that owns each claim, then check whether every relevant entry point crosses it.

The reservation route parses a shared schema before calling the service. That schema requires a nonempty event identifier, an array of one to ten items, nonempty tier identifiers, and integer quantities between one and ten. The service's missing explicit integer check therefore does not mean this normal route accepts fractional quantities. The route supplies that constraint. A direct service caller, test, or future job would still need to respect or enforce the service's input contract.

This is a useful example of correcting an initial suspicion through source evidence. Good review does not reward accumulating alarming possibilities. It rewards identifying the actual boundary and reporting the remaining issue precisely. After reading the schema, you can say that this route enforces integer quantities and per-item bounds. You still cannot say it aggregates repeated tier identifiers, because the shown schema does not include a uniqueness or grouping refinement.

## Validation has several dimensions

Schema validation establishes shape and basic value constraints. The service checks whether a tier exists, belongs to the event, is on sale, is active, and has sufficient availability. These require current database state rather than just the request object. Ownership of the pending checkout is derived from the authenticated request user, not accepted as a user identifier in the reservation body. Each layer contributes a different kind of evidence.

Use a malformed request and a well-formed but invalid request to see the distinction. A quantity of one and a half should fail schema parsing on the route. An integer quantity of two for a tier belonging to another event passes basic shape validation but should fail the service's event relationship check. A well-formed request by an unauthenticated caller should fail before either becomes an authorized reservation attempt. Grouping all three as "invalid input" obscures which test and response contract should cover each case.

The order retrieval and release routes load the order and compare its owner with the authenticated user. Checkout passes the authenticated user identifier into its service, which performs the comparison there. The location varies, so a code review should trace the complete route rather than assume every service independently enforces ownership. If a new internal caller bypasses a route-owned check, that caller must provide a replacement guarantee or use a safer service boundary.

## Event access is scoped to an organizer relationship

The authentication middleware expects a bearer header and verifies the access token. The event-access middleware extracts the event identifier, requires a user, loads the event, and allows the event's organizer directly. Otherwise it looks up membership by user and that event organizer. It then checks the requested capability, scan or edit. The check-in route requests scan access; the stats route does the same.

This is more specific than a global staff role. A person with permission for one organizer is not automatically authorized for every event in the system. The membership lookup's organizer scope matters. A test should use two organizers and two events to expose accidental scope widening. A single-event fixture with one administrator can pass while failing to challenge the relationship that protects cross-organizer data.

Capability separation also matters. A member can have scan permission without edit permission, or vice versa, depending on stored flags. The middleware branches on the requested capability. Do not infer that a role-name check elsewhere overrides this route's event-scoped policy. Read the actual pre-handler array and the middleware used by the endpoint you are evaluating.

The check-in service then validates the QR's event and stored ticket event. Those are additional consistency checks, not substitutes for staff access control. A valid ticket for an event should not grant arbitrary callers the right to mutate attendance. Conversely, authorized event staff should not be able to admit a ticket from another event merely because they have scan permission. Both dimensions must hold.

## Worked authorization matrix

Build a matrix with rows for organizer, member with scan permission, member with edit-only permission, unrelated authenticated user, and unauthenticated caller. Add columns for a known event's check-in endpoint and its stats endpoint. From the route and middleware, the organizer and scan-enabled member are intended to pass the access gate. Edit-only membership does not satisfy the scan capability. Unrelated users fail membership authorization. Unauthenticated callers fail authentication before useful event work should proceed through the normal handler flow.

Then add missing-event and missing-event-identifier cases for middleware-level tests. The route shape normally provides an identifier, but the middleware contains an explicit missing-identifier response. Testing the middleware directly can exercise that branch. Do not confuse direct middleware coverage with evidence that a malformed URL reaches it in the same way through the router.

After access succeeds, the QR token body still must be a nonempty string, and the check-in service may reject the ticket for its own reasons. A denied ticket is not necessarily an authorization failure. The response category should help staff understand whether they lack permission, presented an invalid credential, or encountered an already-used entitlement. This distinction helps both user experience and incident classification.

## Aggregate quantity and resource abuse

The request schema bounds items and each item quantity, which limits one simple request dimension. Repeated tier identifiers remain a separate semantic question. If the business rule is at most four tickets for one tier per order, two three-ticket entries should be considered together. The service currently compares each item with the tier's per-order maximum separately. A proposed normalizer can aggregate duplicates, but its place in the flow should be clear and its arithmetic validated before database effects.

Do not mistake a request-size bound for comprehensive load protection. A syntactically valid request can still trigger multiple database operations, contention, and retries. The server registers a general rate limit, but proving admission behavior for a popular ticket release requires separate tests of deployment topology, identity keys, queues, and database pressure. This chapter identifies the basic source controls; it does not certify capacity from a numeric configuration value.

A good expansion task is to define a canonical reservation request: one item per tier, integral positive quantities, a bounded total, and an event relationship checked against current state. Then specify how errors map to user actions. A schema error asks the client to correct the request. A stock conflict asks the user to revise quantity or availability. A transient capacity failure suggests a bounded retry. Keeping these categories distinct reduces blind resubmission.

## Independent exercises

**BE-06.1: Revise the finding.** A reviewer says, "The reservation endpoint accepts fractional quantities because the service checks only minimum and maximum." Write a corrected finding using the shared schema and route. Preserve any legitimate concern about direct callers without misrepresenting the endpoint.

**BE-06.2: Cross-organizer access.** Design fixtures for two organizers, a scan-only member of the first, and one event per organizer. Predict authorization for each event and add an edit-only member case. Identify which query key makes the scope explicit.

**BE-06.3: Layered rejection.** Create four requests rejected respectively by authentication, shape validation, event-tier relationship validation, and inventory availability. For each, name the relevant source layer and one assertion a focused test should make. Finish with a proposed duplicate-tier normalization rule and label it as new behavior.
