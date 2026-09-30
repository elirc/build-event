# QR artifacts and offline admission

## A QR image is a representation of a credential

Read [qr.ts](../../packages/ticket-renderer/src/qr.ts), [qr.service.ts](../../apps/api/src/services/qr.service.ts), and [checkin.service.ts](../../apps/api/src/services/checkin.service.ts). The renderer signs a payload containing ticket identifier, event identifier, and ticket code using HS256 with no timestamp. It then encodes the token as an image. The QR service stores the generated data URL on the ticket. These are separate stages: payload construction, signing, image encoding, and persistence.

The image does not itself become an authoritative admission record. It carries a token that the online service verifies and relates to a stored ticket. Current ticket status still controls admission. A validly signed token for a ticket that is no longer valid is rejected by the state check. Keeping credential authenticity separate from entitlement status is essential when considering reprints, refunds, revocation, and offline scanning.

The source does not put an expiry claim in the payload construction shown here. That is an observation about generated credentials, not permission to invent token lifetimes elsewhere. A future token-expiry policy would require coordinated decisions about event duration, clock skew, reissuance, and offline operation. It should also distinguish a token's expiry from the event's end time and the ticket's current database status.

## Rendering failure is not entitlement failure

The QR service first generates the data URL and then updates the ticket row. If rendering fails, that storage update does not occur. If storage fails after rendering, the computed image may exist only in memory. Repeating generation for the same ticket can be a reasonable proposed repair, but its interaction with stored readiness and changed signing keys must be defined.

Because the payload is based on stable ticket fields and signing omits a timestamp, the signing input is stable while those fields and the signing secret remain unchanged. Avoid extending that observation into an untested byte-for-byte image reproducibility guarantee across library versions. Token construction and image encoding have different dependencies. A recovery worker usually needs the artifact to represent the same entitlement, not necessarily to have an identical compressed image encoding forever.

An artifact-readiness design should distinguish missing data, generation failure, storage failure, and a read failure at delivery time. A data URL field being nonempty is useful evidence but may not prove that the image is parseable or that the token is accepted by the current verifier. A stronger repair test can decode a generated artifact and verify the embedded credential under the intended key configuration, while keeping real customer data out of fixtures.

## Offline verification changes key distribution

An offline scanner cannot ask the database for every ticket state. It needs local information sufficient to decide something about the presented credential. The current symmetric signing design means a party holding the same secret used for verification may also be able to create signatures. Shipping the server signing secret to every phone is therefore not a neutral implementation detail. A proposed offline architecture should explicitly review what authority each device receives.

One proposal is asymmetric signing: devices receive verification keys, while signing authority remains server-side. That is a new design, not an implemented feature in this source. It still does not solve duplicate use across disconnected doors. It improves the separation between verifying an issued credential and minting one, but global admission state remains a coordination problem.

Another proposal is a locally cached allowlist with signed synchronization metadata. This raises different questions: how fresh is the list, how are revoked tickets represented, what happens to tickets sold after the snapshot, and how is device loss handled? There is no single offline mode that magically preserves every online property without connectivity. The course's goal is to make the tradeoffs visible enough for an event operator to choose a policy.

## Worked partition: two disconnected doors

Doors A and B synchronize at 6:00 p.m. with the same valid-ticket list. Connectivity fails. At 6:10 p.m., one copy of a ticket is presented at A and another at B. Each device's local state says unused. Each can mark its own copy used and admit the presenter. When connectivity returns, the server can discover the conflict, but it cannot retroactively prevent both physical admissions.

Possible policies change the tradeoff. Assigning tickets or seat ranges to specific doors reduces some cross-door ambiguity but requires operational enforcement and exception handling. Requiring online confirmation preserves centralized coordination while sacrificing availability during a partition. Allowing provisional offline admission prioritizes throughput and customer access while accepting a duplicate-risk policy. The choice belongs in the product and event operations contract, not hidden inside a retry loop.

A local scan queue should distinguish an attempted presentation from confirmed server admission. If a scanner displays a green success state before reconciliation, the user interface has already made an operational promise. Relabeling the queued event as provisional only in backend logs does not undo that promise. Design the display, sound, staff instructions, and conflict workflow together.

## Reconciliation needs evidence and restraint

An offline scan record can include a device-generated operation identifier, ticket identity, device identity, local observation time, and the policy under which admission occurred. The server should not blindly trust a device clock as a universal ordering authority. Devices can drift or be reconfigured. If two scans conflict, a timestamp alone may be insufficient to decide which was physically first.

Reconciliation should retain the distinction between conflict detection and blame. Duplicate credentials can result from copying, accidental rescanning, staff workflow, or delayed synchronization. A technical system can report the evidence without pretending to know intent. For the educational capstone, define which conflicts require staff review and what information is necessary without collecting unnecessary attendee details.

Key rotation adds another timeline. An offline device needs to know which verification keys remain valid for already-issued credentials and how to obtain updates. A policy that immediately removes every old key can strand legitimate tickets during an event. A policy that never retires keys expands the period of exposure after compromise. The implementation exercise should propose a bounded rotation and revocation policy, but must not claim that the existing single-secret code already supports it.

## Independent exercises

**BE-09.1: Artifact recovery.** Separate signing, encoding, and storage failures for one issued ticket. Propose a readiness record and a repair assertion that verifies the entitlement represented by the artifact without requiring historical byte-identical image output.

**BE-09.2: Offline promise.** Explain the two-door partition with a concrete timeline. Choose an operational policy and state which online guarantee it relaxes. Avoid claiming global duplicate prevention from two independent local used-ticket sets.

**BE-09.3: Device authority.** Compare distributing a symmetric signing secret with distributing an asymmetric verification key in a proposed design. Then identify two remaining problems that asymmetric verification does not solve, including offline duplicate use and stale revocation information.
