# BuildEvent: TypeScript, schemas, and public contracts

Work one case at a time in approximately 25 minutes. These are six distinct scenarios viewed through this interview round. Select a case you have not recently rehearsed. The [source map](../README.md), [scorecard](../SCORECARD.md), and [project defense](../PROJECT-DEFENSE.md) support your attempt. Afterward use the [separate interviewer notes](../_interviewer/rounds/03-typescript.md).

## How to run this round

Design the contract around this case without assuming that incoming JSON is already a trusted type. Use TypeScript sketches for a TypeScript project; use JSDoc plus the existing runtime-schema conventions for GitJira. Start the external input as unknown and identify the first boundary that may narrow or reject it.

Write a small outcome union whose variants require different caller behavior. Include the case's successful result and its important failure or uncertain result. Show an exhaustive consumer and explain what should happen when a new variant is introduced. Avoid a boolean plus several optional fields when that representation admits contradictory states.

The interviewer will supply an omitted property, explicit null, an empty string, zero, and a wrong primitive type. State which are meaningful for this contract; do not normalize all of them into one value by default. Add an old-client fixture that lacks a newly optional field and a malicious or malformed fixture that supplies a forbidden field.

Deliver type/schema sketches, an input-decision table, and a compatibility note. These are practice designs until checked against the repository's actual public contract; do not describe an uncompiled sketch as passing type verification.

## 08.3.1 — The browser clock moves

**Scenario.** A buyer changes the computer clock during a hold countdown. The UI should not treat local wall-clock changes as server extensions.

**Starting fixture.** Server sync now1000; expiry61000; elapsed monotonic5000; local clock jumps backward.

Your user is a ticket buyer; the affected surface is the ticket selector and checkout status. Keep event inventory, reservation identity, and order ownership visible in the model. The user-facing operation is to reserve capacity and reconcile an order result.

### Project-specific follow-through

Start at the [project source map](../README.md), then trace reservation service and authoritative order-event handling. Locate one current symbol that supports your explanation and one assumption the fixture adds. If the application already handles the scenario, characterize that behavior instead of inventing a fix. Record the repository state you inspected so later changes do not silently invalidate your answer.

Before opening the interviewer notes, write a result for the supplied fixture and one counterexample of your own. Ask the interviewer to vary exactly one fact, then explain what changes and what stays invariant. Finish with one sentence naming the evidence that would be needed to move from this practice answer to an application claim.

**Evidence to keep:** your first prediction, the artifact requested in this round, the strongest follow-up question, your revised explanation, and any check that remains unrun. Repeating the same answer faster is not the goal; surviving a changed input is.


---

## 08.3.2 — Two buyers want the last ticket

**Scenario.** The UI shows one remaining ticket to both buyers. Both submit a reservation nearly simultaneously.

**Starting fixture.** Capacity1; A requests1; B requests1 before either sees the other response.

Your user is a ticket buyer; the affected surface is the ticket selector and checkout status. Keep event inventory, reservation identity, and order ownership visible in the model. The user-facing operation is to reserve capacity and reconcile an order result.

### Project-specific follow-through

Start at the [project source map](../README.md), then trace reservation service and authoritative order-event handling. Locate one current symbol that supports your explanation and one assumption the fixture adds. If the application already handles the scenario, characterize that behavior instead of inventing a fix. Record the repository state you inspected so later changes do not silently invalidate your answer.

Before opening the interviewer notes, write a result for the supplied fixture and one counterexample of your own. Ask the interviewer to vary exactly one fact, then explain what changes and what stays invariant. Finish with one sentence naming the evidence that would be needed to move from this practice answer to an application claim.

**Evidence to keep:** your first prediction, the artifact requested in this round, the strongest follow-up question, your revised explanation, and any check that remains unrun. Repeating the same answer faster is not the goal; surviving a changed input is.


---

## 08.3.3 — A success event arrives twice

**Scenario.** The order service receives the same logical payment event more than once. The exercise assumes the event has already been authenticated and normalized.

**Starting fixture.** Order pending; eventE succeeds; eventE delivered again.

Your user is a ticket buyer; the affected surface is the ticket selector and checkout status. Keep event inventory, reservation identity, and order ownership visible in the model. The user-facing operation is to reserve capacity and reconcile an order result.

### Project-specific follow-through

Start at the [project source map](../README.md), then trace reservation service and authoritative order-event handling. Locate one current symbol that supports your explanation and one assumption the fixture adds. If the application already handles the scenario, characterize that behavior instead of inventing a fix. Record the repository state you inspected so later changes do not silently invalidate your answer.

Before opening the interviewer notes, write a result for the supplied fixture and one counterexample of your own. Ask the interviewer to vary exactly one fact, then explain what changes and what stays invariant. Finish with one sentence naming the evidence that would be needed to move from this practice answer to an application claim.

**Evidence to keep:** your first prediction, the artifact requested in this round, the strongest follow-up question, your revised explanation, and any check that remains unrun. Repeating the same answer faster is not the goal; surviving a changed input is.


---

## 08.3.4 — Success arrives after local expiry

**Scenario.** The order has been marked expired before a delayed success notification arrives. Silently ignoring or accepting it would embed a business policy by accident.

**Starting fixture.** Order EXPIRED; later trusted event says payment succeeded.

Your user is a ticket buyer; the affected surface is the ticket selector and checkout status. Keep event inventory, reservation identity, and order ownership visible in the model. The user-facing operation is to reserve capacity and reconcile an order result.

### Project-specific follow-through

Start at the [project source map](../README.md), then trace reservation service and authoritative order-event handling. Locate one current symbol that supports your explanation and one assumption the fixture adds. If the application already handles the scenario, characterize that behavior instead of inventing a fix. Record the repository state you inspected so later changes do not silently invalidate your answer.

Before opening the interviewer notes, write a result for the supplied fixture and one counterexample of your own. Ask the interviewer to vary exactly one fact, then explain what changes and what stays invariant. Finish with one sentence naming the evidence that would be needed to move from this practice answer to an application claim.

**Evidence to keep:** your first prediction, the artifact requested in this round, the strongest follow-up question, your revised explanation, and any check that remains unrun. Repeating the same answer faster is not the goal; surviving a changed input is.


---

## 08.3.5 — A quantity is outside the public contract

**Scenario.** A caller bypasses the selector and sends a negative, fractional, or excessive ticket quantity.

**Starting fixture.** Payload quantity=-1,1.5,or101; synthetic maximum100.

Your user is a ticket buyer; the affected surface is the ticket selector and checkout status. Keep event inventory, reservation identity, and order ownership visible in the model. The user-facing operation is to reserve capacity and reconcile an order result.

### Project-specific follow-through

Start at the [project source map](../README.md), then trace reservation service and authoritative order-event handling. Locate one current symbol that supports your explanation and one assumption the fixture adds. If the application already handles the scenario, characterize that behavior instead of inventing a fix. Record the repository state you inspected so later changes do not silently invalidate your answer.

Before opening the interviewer notes, write a result for the supplied fixture and one counterexample of your own. Ask the interviewer to vary exactly one fact, then explain what changes and what stays invariant. Finish with one sentence naming the evidence that would be needed to move from this practice answer to an application claim.

**Evidence to keep:** your first prediction, the artifact requested in this round, the strongest follow-up question, your revised explanation, and any check that remains unrun. Repeating the same answer faster is not the goal; surviving a changed input is.


---

## 08.3.6 — A pending operation is shown as failure

**Scenario.** The browser times out while an order is still being processed. The view immediately encourages a brand-new purchase attempt.

**Starting fixture.** Request sent; no definitive response; order outcome unknown.

Your user is a ticket buyer; the affected surface is the ticket selector and checkout status. Keep event inventory, reservation identity, and order ownership visible in the model. The user-facing operation is to reserve capacity and reconcile an order result.

### Project-specific follow-through

Start at the [project source map](../README.md), then trace reservation service and authoritative order-event handling. Locate one current symbol that supports your explanation and one assumption the fixture adds. If the application already handles the scenario, characterize that behavior instead of inventing a fix. Record the repository state you inspected so later changes do not silently invalidate your answer.

Before opening the interviewer notes, write a result for the supplied fixture and one counterexample of your own. Ask the interviewer to vary exactly one fact, then explain what changes and what stays invariant. Finish with one sentence naming the evidence that would be needed to move from this practice answer to an application claim.

**Evidence to keep:** your first prediction, the artifact requested in this round, the strongest follow-up question, your revised explanation, and any check that remains unrun. Repeating the same answer faster is not the goal; surviving a changed input is.
