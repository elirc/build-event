# Transfer the idea into BuildEvent

## Characterize the selector before wiring more behavior

Add component tests for no selection, a paid selection, and a free selection. Define what happens if props update and a selected quantity exceeds new availability. Options include resetting with an explanation or showing an invalid selection; choose and test one, rather than silently reserving less than the user selected.

Preserve the real unit contract across the web/API boundary. If introducing integer minor units, it requires a deliberate boundary conversion and compatibility review, not a local multiply-by-100 patch.

Then return to the existing J3 reservation UI ticket. Require a server-confirmed hold before showing reserved, distinguish held from paid, and handle an uncertain timeout by reconciliation. A mocked selector test cannot verify inventory contention; the existing M1/service tests own that boundary.

Deliver three selector tests, one availability-change case, a unit map from UI to service, and an explicit unknown-outcome state with user-facing recovery text.

## Review a proposed change

An agent sets `canReserve = totalCents > 0`, removes server quantity checks because the select is bounded, and shows “Confirmed” as soon as fetch starts. Use a free ticket, a forged direct request, and a lost response as three separate counterexamples. Each exposes a different boundary mistake.

## Evidence boundary

Work in your own practice branch or isolated workspace and inspect existing changes first. Do not switch or reset the owner's working tree. Describe any uncommitted source your exercise depends on; a worktree from HEAD does not include it. Use the existing package scripts after reading their targets. Run one repository at a time, with disposable fixtures for data tests. The authoring pass supplied exercises, not these application changes.

For a TS repository, sketch the input/output types and one discriminated union before implementation. Name which invalid input still needs runtime validation. For GitJira's JS code, use its existing JSDoc/shared-schema conventions instead of converting the app to TypeScript.
