# Types, runtime values, and compatibility

Define ServerTimestampMs, MonotonicElapsedMs, and RemainingMs in your sketch. Explain which values can be serialized and which lose meaning across a reload. A timestamp plus an elapsed duration is valid only when both refer to the same synchronization point.

Represent PENDING,PAID,EXPIRED,REVIEW as an explicit teaching state union. A successful payment observation arriving after expiry should produce a distinct reconciliation outcome under this policy. Do not bury it in an optional error message on an otherwise paid object.

An authenticated provider event, a parsed JSON object, and an internal order command are separate types and trust levels. List the runtime checks between them. The model accepts validated events, so it cannot establish webhook signature integrity or order ownership.

## Contract worksheet

Write five concrete examples before coding: valid input, missing input, explicitly empty input, wrong primitive type, and a value valid yesterday but stale now. Record whether each is rejected, normalized, ignored, or accepted with a distinct outcome. “TypeScript catches it” is insufficient for JSON, browser storage, events, or a database row returned through an unchecked cast.

Use a discriminated union for outcomes that require different UI behavior. In a TypeScript practice file, make a consumer switch exhaustive and demonstrate which new variant should force a review. In GitJira, use its JSDoc and schema conventions rather than converting the project. Keep proposed type snippets in your practice work until you have verified the actual application contract.

Choose one backwards-compatibility risk: an old caller omits a new field, a saved object has an older shape, or an older client interprets a new outcome as success. Describe a migration or fallback and a test using an old fixture. A renamed property is a contract change even when all currently compiled callers are updated.
