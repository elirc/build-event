# Transfer workbook: BuildEvent

Complete one variation per short session. Write your first answer without an agent or answer key, then revise it after checking source or running a small experiment. For each variation, supply a concrete input, predicted result, invariant, and test boundary. A paragraph repeating a general principle does not complete the exercise.

## Variation 1: Fractional second

Only 1 ms remains. Predict displayed seconds and whether the server is guaranteed to accept checkout. Explain why presentation rounding and authority are different questions.

## Variation 2: Tab asleep

The tab resumes after several minutes. Describe which synchronization data remains meaningful and what should happen before enabling a final action. A setInterval tick count is not necessarily elapsed time.

## Variation 3: Duplicate delivery

The same trusted event ID arrives twice. Identify the state and side effects that must remain unchanged on the second observation. Explain why an in-memory seen set is not durable deduplication.

## Variation 4: Late payment

A success event arrives after expiry. Compare silently ignoring it, marking PAID, and entering a reconciliation path. State which business evidence is needed to choose a production policy.

## Variation 5: Expiry after payment

A delayed expiry job runs after the order is PAID. Explain why blindly applying the latest delivered event is wrong even if event delivery is reliable.

## Variation 6: Acknowledged but not generated

The webhook returned 200 but QR generation is pending. Define what the user sees and what status proves payment versus ticket availability. Avoid collapsing every downstream state into the webhook response.

## Review without an answer key

Choose two variations and exchange them with a reviewer, or ask an agent to challenge only your assumptions. Require a counterexample, not a rewritten solution. Record the strongest objection, whether you accepted it, and the evidence that settled it. Keep disagreements about product policy separate from disagreements about code behavior.

## Retrieval schedule and score

Tomorrow, reproduce one transition or boundary table from memory. In seven days, write an edge test without reading the reference. In three weeks, transfer the idea to a different project and identify the assumption that changes.

Score 0–2 each for source tracing, lab A, lab B, application evidence, and explanation. A 2 requires your own counterexample and supporting observation; a 1 means a correct explanation without independent evidence; a 0 means missing or incorrect. Target 8/10, but leave application work pending if you did not run it. Scores describe this exercise, not a professional seniority level.

Record: date; commit/worktree context; original prediction; observation; revised rule; verification still pending; next repetition date. Human mastery is **not assessed** until you provide this evidence.
