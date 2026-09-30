# A bounded application change

## Story: an honest checkout status panel

Show a reservation countdown based on a documented server synchronization point and a monotonic elapsed estimate. Resynchronize after an extended suspension or an authoritative state change. When the timer reaches zero, stop promising a valid hold, but reconcile with the server rather than inventing final payment status.

Add a status panel that distinguishes pending hold, paid order, expiry, and a case requiring reconciliation. Map these teaching states to the actual order schema before implementation; do not add new persisted values solely because the lab uses them.

Acceptance: positive fractional time displays one second; expired time clamps at zero; a client wall-clock change does not extend the local estimate; duplicate trusted events do not repeat the modeled transition; a late success after expiry is surfaced for the agreed recovery path; an expiry after PAID does not downgrade paid state.

Use provider fixtures and local disposable data only. Keep real payment calls and webhook secrets out of the exercise. Exclude redesigning inventory allocation. Deliver a UI/contract change plus an integration plan for the actual webhook/service transaction and ticket-generation effects.

## Delivery contract

Produce a one-page proposal, an acceptance table, a focused practice diff, and a verification note. If the relevant code already behaves correctly, deliver the missing regression or characterization evidence instead of rewriting it. If setup is blocked, deliver the proposed diff and precise reproduction plan with runtime status pending; do not mark the capstone implemented.

Before accepting an agent's patch, explain the smallest failing example yourself. Limit its allowed files, name an excluded adjacent feature, and ask it to list assumptions. Review the whole diff, including removed assertions and changed defaults. Your final explanation must distinguish the application's existing guarantees from the new teaching model's choices.

Completion requires a before/after example visible at the right boundary, one unrelated behavior preserved, and one limitation stated plainly. “All tests pass” is not sufficient if the relevant case was never in the suite. End with a 90-second explanation aimed at a teammate who did not see these exercises.
