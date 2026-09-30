# BuildEvent: JavaScript reasoning and live coding

Work one case at a time in approximately 30 minutes. These are six distinct scenarios viewed through this interview round. Select a case you have not recently rehearsed. The [source map](../README.md), [scorecard](../SCORECARD.md), and [project defense](../PROJECT-DEFENSE.md) support your attempt. Afterward use the [separate interviewer notes](../_interviewer/rounds/01-javascript.md).

## How to run this round

You are pairing on a small helper around this case. First restate the input/output contract, including whether inputs are already validated. Turn the fixture into a literal JavaScript value. Write the smallest function signature that represents one decision; keep I/O outside it. Explain the baseline approach before optimizing.

Use the first five minutes to clarify identity, ordering, mutation, and the result for an empty input. Spend fifteen minutes implementing or writing executable pseudocode, then reserve ten minutes for examples and follow-up questions. Speak when you make a decision or encounter uncertainty; narrating every keystroke obscures the reasoning.

The interviewer will change one assumption: duplicate identity, a missing field, a reordered input, or a shared nested reference. Predict the result before editing your code. Explain whether the change violates a precondition or reveals an unhandled valid case. Compare a linear scan with an indexed approach and count the index's space cost. Do not claim constant-time end-to-end behavior merely because one Map lookup is efficient.

Submit your function, two worked traces, three assertions, and a complexity explanation. If the domain needs persistence, identify the boundary your pure function leaves unproved.

## 08.1.1 — The browser clock moves

**Scenario.** A buyer changes the computer clock during a hold countdown. The UI should not treat local wall-clock changes as server extensions.

**Starting fixture.** Server sync now1000; expiry61000; elapsed monotonic5000; local clock jumps backward.

Your user is a ticket buyer; the affected surface is the ticket selector and checkout status. Keep event inventory, reservation identity, and order ownership visible in the model. The user-facing operation is to reserve capacity and reconcile an order result.

### Project-specific follow-through

Start at the [project source map](../README.md), then trace reservation service and authoritative order-event handling. Locate one current symbol that supports your explanation and one assumption the fixture adds. If the application already handles the scenario, characterize that behavior instead of inventing a fix. Record the repository state you inspected so later changes do not silently invalidate your answer.

Before opening the interviewer notes, write a result for the supplied fixture and one counterexample of your own. Ask the interviewer to vary exactly one fact, then explain what changes and what stays invariant. Finish with one sentence naming the evidence that would be needed to move from this practice answer to an application claim.

**Evidence to keep:** your first prediction, the artifact requested in this round, the strongest follow-up question, your revised explanation, and any check that remains unrun. Repeating the same answer faster is not the goal; surviving a changed input is.


---

## 08.1.2 — Two buyers want the last ticket

**Scenario.** The UI shows one remaining ticket to both buyers. Both submit a reservation nearly simultaneously.

**Starting fixture.** Capacity1; A requests1; B requests1 before either sees the other response.

Your user is a ticket buyer; the affected surface is the ticket selector and checkout status. Keep event inventory, reservation identity, and order ownership visible in the model. The user-facing operation is to reserve capacity and reconcile an order result.

### Project-specific follow-through

Start at the [project source map](../README.md), then trace reservation service and authoritative order-event handling. Locate one current symbol that supports your explanation and one assumption the fixture adds. If the application already handles the scenario, characterize that behavior instead of inventing a fix. Record the repository state you inspected so later changes do not silently invalidate your answer.

Before opening the interviewer notes, write a result for the supplied fixture and one counterexample of your own. Ask the interviewer to vary exactly one fact, then explain what changes and what stays invariant. Finish with one sentence naming the evidence that would be needed to move from this practice answer to an application claim.

**Evidence to keep:** your first prediction, the artifact requested in this round, the strongest follow-up question, your revised explanation, and any check that remains unrun. Repeating the same answer faster is not the goal; surviving a changed input is.


---

## 08.1.3 — A success event arrives twice

**Scenario.** The order service receives the same logical payment event more than once. The exercise assumes the event has already been authenticated and normalized.

**Starting fixture.** Order pending; eventE succeeds; eventE delivered again.

Your user is a ticket buyer; the affected surface is the ticket selector and checkout status. Keep event inventory, reservation identity, and order ownership visible in the model. The user-facing operation is to reserve capacity and reconcile an order result.

### Project-specific follow-through

Start at the [project source map](../README.md), then trace reservation service and authoritative order-event handling. Locate one current symbol that supports your explanation and one assumption the fixture adds. If the application already handles the scenario, characterize that behavior instead of inventing a fix. Record the repository state you inspected so later changes do not silently invalidate your answer.

Before opening the interviewer notes, write a result for the supplied fixture and one counterexample of your own. Ask the interviewer to vary exactly one fact, then explain what changes and what stays invariant. Finish with one sentence naming the evidence that would be needed to move from this practice answer to an application claim.

**Evidence to keep:** your first prediction, the artifact requested in this round, the strongest follow-up question, your revised explanation, and any check that remains unrun. Repeating the same answer faster is not the goal; surviving a changed input is.


---

## 08.1.4 — Success arrives after local expiry

**Scenario.** The order has been marked expired before a delayed success notification arrives. Silently ignoring or accepting it would embed a business policy by accident.

**Starting fixture.** Order EXPIRED; later trusted event says payment succeeded.

Your user is a ticket buyer; the affected surface is the ticket selector and checkout status. Keep event inventory, reservation identity, and order ownership visible in the model. The user-facing operation is to reserve capacity and reconcile an order result.

### Project-specific follow-through

Start at the [project source map](../README.md), then trace reservation service and authoritative order-event handling. Locate one current symbol that supports your explanation and one assumption the fixture adds. If the application already handles the scenario, characterize that behavior instead of inventing a fix. Record the repository state you inspected so later changes do not silently invalidate your answer.

Before opening the interviewer notes, write a result for the supplied fixture and one counterexample of your own. Ask the interviewer to vary exactly one fact, then explain what changes and what stays invariant. Finish with one sentence naming the evidence that would be needed to move from this practice answer to an application claim.

**Evidence to keep:** your first prediction, the artifact requested in this round, the strongest follow-up question, your revised explanation, and any check that remains unrun. Repeating the same answer faster is not the goal; surviving a changed input is.


---

## 08.1.5 — A quantity is outside the public contract

**Scenario.** A caller bypasses the selector and sends a negative, fractional, or excessive ticket quantity.

**Starting fixture.** Payload quantity=-1,1.5,or101; synthetic maximum100.

Your user is a ticket buyer; the affected surface is the ticket selector and checkout status. Keep event inventory, reservation identity, and order ownership visible in the model. The user-facing operation is to reserve capacity and reconcile an order result.

### Project-specific follow-through

Start at the [project source map](../README.md), then trace reservation service and authoritative order-event handling. Locate one current symbol that supports your explanation and one assumption the fixture adds. If the application already handles the scenario, characterize that behavior instead of inventing a fix. Record the repository state you inspected so later changes do not silently invalidate your answer.

Before opening the interviewer notes, write a result for the supplied fixture and one counterexample of your own. Ask the interviewer to vary exactly one fact, then explain what changes and what stays invariant. Finish with one sentence naming the evidence that would be needed to move from this practice answer to an application claim.

**Evidence to keep:** your first prediction, the artifact requested in this round, the strongest follow-up question, your revised explanation, and any check that remains unrun. Repeating the same answer faster is not the goal; surviving a changed input is.


---

## 08.1.6 — A pending operation is shown as failure

**Scenario.** The browser times out while an order is still being processed. The view immediately encourages a brand-new purchase attempt.

**Starting fixture.** Request sent; no definitive response; order outcome unknown.

Your user is a ticket buyer; the affected surface is the ticket selector and checkout status. Keep event inventory, reservation identity, and order ownership visible in the model. The user-facing operation is to reserve capacity and reconcile an order result.

### Project-specific follow-through

Start at the [project source map](../README.md), then trace reservation service and authoritative order-event handling. Locate one current symbol that supports your explanation and one assumption the fixture adds. If the application already handles the scenario, characterize that behavior instead of inventing a fix. Record the repository state you inspected so later changes do not silently invalidate your answer.

Before opening the interviewer notes, write a result for the supplied fixture and one counterexample of your own. Ask the interviewer to vary exactly one fact, then explain what changes and what stays invariant. Finish with one sentence naming the evidence that would be needed to move from this practice answer to an application claim.

**Evidence to keep:** your first prediction, the artifact requested in this round, the strongest follow-up question, your revised explanation, and any check that remains unrun. Repeating the same answer faster is not the goal; surviving a changed input is.
