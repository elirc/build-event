# Sealed reasoning guide

Attempt both labs and write the investigation hypotheses before reading. These answers concern only this expansion, not the existing Opus incidents.

## Countdown calculation

Estimate current server time as serverNowAtSyncMs plus elapsedMs, then remainingMs is max(0, expiresAtServerMs minus that estimate). At 100000+3500 against expiry110000, 6500 ms remains and the display is 7 seconds. A 1 ms remainder displays 1, while zero displays 0.

The model rejects nonfinite timestamps and negative/nonfinite elapsed time. It does not use Date.now, so an unrelated client wall-clock change cannot affect it. The real UI must still supply a trustworthy elapsed measurement and resynchronize after lifecycle events.

## Event policy

Ignore already-seen event IDs. PENDING plus paymentSucceeded becomes PAID; PENDING plus expired becomes EXPIRED. EXPIRED plus paymentSucceeded becomes REVIEW. PAID never downgrades on expired. REVIEW remains REVIEW under subsequent modeled events. Every newly observed validated event ID is recorded, even if the state stays the same.

This policy deliberately avoids pretending that event arrival order equals domain order. It also does not claim to resolve a real provider dispute or restore inventory. The source webhook/service contract must decide the actual reconciliation behavior.

## Durable boundary

An in-memory seen array is sufficient for the deterministic lab and insufficient across process crashes or replicas. Recording an event as seen before its durable effect can lose work; recording it after a non-atomic effect can repeat work. The real integration test must exercise that transaction boundary and downstream effects separately.

## Compare mechanisms, not spelling

For each difference from the reference, classify it as another valid implementation, a violated contract, or an assumption absent from the exercise. Show a concrete input for the second category. If you cannot produce one, do not call a stylistic preference a correctness defect.

Return to the application source before adopting a model. The reference deliberately omits infrastructure guarantees that would require browser, database, or provider evidence. It is an executable explanation, not a production patch.
