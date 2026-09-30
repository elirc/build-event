# Sealed reasoning: BuildEvent

Read after writing your own attempt. This guide answers only the new reinforcement exercises; it does not disclose the existing incident solutions.

## Arithmetic and eligibility

Two 1250-cent tickets plus one free ticket give quantity 3, totalCents 2500, and canReserve true. A single free ticket also gives canReserve true. Quantity, price, and reservation state are distinct facts.

Validate unknown keys before summing known tiers; otherwise unsupported selections vanish silently. Validate quantities against both stock observed by the client and the per-order limit. A product of individually safe integers or their sum can exceed the exact integer range, so validate the aggregate as well.

## Transfer limits

This lab's single-currency integer-cent contract does not establish the existing API's representation or generalize to currencies with other scales. Inspect the current types and service. The app transfer may only need a better predicate and tests, not a money migration.

The inspected selector disables Reserve when total is zero. The free-ticket fixture exposes why price alone is not an adequate eligibility definition if free tiers are allowed by the agreed product contract. Confirm that policy before changing it.

## Request state

Only the server can authoritatively allocate stock. A successful reservation still does not prove payment. A timeout may leave the mutation outcome unknown; preserve the selection and reconcile using the established reservation contract. Do not train the user to blindly resubmit.

## Reference limits

`reference.mjs` implements the simplified contract in this pack. It is not a production patch or a recommendation to replace existing library behavior. The app transfer requires its own tests, source review, and runtime evidence.
