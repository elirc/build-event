# Review: representation, holds, offline policy, and pressure

## BE-07.1: Units and policy

The unit price and subtotal are expressed in major currency units in the visible numeric calculations. The percentage and fixed fee produce a total in those same units. Checkout multiplies the stored total by one hundred and rounds to the provider's integer minor-unit amount. A subtotal producing a fractional-cent percentage fee exposes the policy question: which intermediate values are rounded, and which rounded total is authoritative for receipts and charges?

The correct answer labels units at every step. It does not assume a database column's decimal precision without reading the schema, or infer provider behavior from a mocked call. A strong proposal makes the receipt and provider request derive from one declared pricing result.

## BE-07.2: Non-additive fees

Two separate orders each incur the fixed fee, while one combined order incurs it once under the shown formula. Therefore simple additivity across orders is not a valid property. A more useful property can require nondecreasing total as quantity increases for a fixed nonnegative price under this specific fee policy. Another can require consistency between the chosen rounded total and the provider's minor-unit amount.

State that these properties assume no promotions or alternative pricing rules. Properties are domain hypotheses, not mathematical decorations. A failing property can reveal an invalid test assumption as well as an implementation defect.

## BE-07.3: Validation boundaries

Zero follows the free-order path. Negative and non-finite paid totals are rejected. A tiny positive total whose rounded minor-unit amount is below one is rejected. An ordinary positive total with a safe positive integer conversion can proceed. A conversion beyond the safe-integer range is rejected. These are source-visible branches, not a certification of every value the database can store or every amount the provider accepts.

## BE-08.1: Duplicate seat identifiers

The same seat repeated twice contributes two entries to input length but only one distinct database row to the update. The equality check can fail. A proposal may reject duplicate selections with a clear validation error, or normalize them and compare against the distinct count. The answer must choose and document a policy rather than presenting one as current implementation.

## BE-08.2: Cleanup scope

Cleanup matches requested identifiers held by the current user. It does not distinguish a hold created by this invocation from an older hold owned by that user. A unique attempt identity would let compensation target its own claims, while a transactional all-or-nothing design could avoid the partial acquisition under an appropriate database boundary. Either proposal still needs a recovery policy for interrupted operations and an explicit treatment of existing holds.

## BE-08.3: Failure with no unavailable seats

The acquisition can fail its count rule, cleanup can release the user's holds, and the final query can then find no currently unavailable seats. The success flag remains false. The interface should explain that the selection was not held and refresh availability rather than treating an empty list as success. A proposed response can separate acquisition failure reason from the later availability snapshot.

## BE-09.1: Artifact repair

Signing failure prevents a usable token, encoding failure prevents the image, and storage failure prevents persisted readiness even if an image was computed. A proposed readiness record should identify the ticket and generation attempt or status. A repair assertion can decode the image and verify that its credential identifies the intended ticket and event under the intended key configuration. It need not require identical image bytes across every library version.

## BE-09.2: Partition policy

Two disconnected doors with the same unused-ticket snapshot can both admit copies before reconciliation. An online-only policy trades availability for centralized checking. A provisional offline policy accepts duplicate risk while preserving throughput. Door partitioning can reduce certain conflicts but adds operational constraints. Full credit requires naming the relaxed guarantee and the staff-visible behavior, not claiming a local set solves global coordination.

## BE-09.3: Verification authority

A symmetric verification secret can also confer signing power in the proposed device design. An asymmetric public verification key can separate verification from signing authority. It does not make disconnected devices share used-ticket state or obtain fresh revocation information. Key distribution, rotation, and device trust remain design concerns even after choosing a different signature scheme.

## BE-10.1: Amplified work

Three attempts per logical reservation mean the database sees roughly three times the transaction-attempt volume represented by logical request count in that scenario. Record attempts and outcomes separately. A bounded admission proposal can reject excess work with an explicit retry policy or queue it with deadlines and a capacity limit. It must be evaluated under a measured workload rather than justified by invented throughput numbers.

## BE-10.2: Uncertain timeout

The first request may have failed before committing, or it may have committed while the response was lost or delayed. A timeout alone cannot distinguish them. The client needs authoritative checkout or order state, ideally correlated to a stable logical request identity in a proposed design. Blindly issuing another logical operation can create ambiguity; blindly releasing can undo a hold the user still wants.

## BE-10.3: Artifact incident evidence

Record order and ticket identifiers, completion state, artifact readiness, classified generation or storage failure, attempt timing, and a correlation identifier. Omit signing secrets and full credential payloads. A count and oldest age of completed tickets lacking ready artifacts can reveal a growing delivery backlog. The metric should reflect the defined readiness state rather than assuming every nonempty field is a validated artifact.
