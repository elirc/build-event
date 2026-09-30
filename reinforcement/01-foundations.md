# Foundations: Checkout-derived state and boundary arithmetic

## Read what the button actually does

Inspect TicketSelector. Find the quantity state, total calculation, maxPerOrder options, disabled selector, and Reserve button. Check whether the button has a handler in the current file; do not infer completed checkout wiring from its label. This is a source-reading observation, not a new incident injection.

Build a table with no selection, one paid ticket, one free ticket, and a previously selected tier that is now unavailable. Separate “total price equals zero” from “zero tickets selected.” Explain why using only total as eligibility can reject a legitimate free selection.

## Units before arithmetic

The inspected UI multiplies its tier price and displays two decimal places. Trace the real API type and service before claiming its unit. The lab deliberately uses integer cents with explicit names; it is not a silent change to the existing data contract.

Predict totals for two tickets at 1250 cents and one at 0 cents. Now use a fractional quantity and a negative quantity. Decide which layer should reject these, and why an HTML select's options cannot protect an HTTP endpoint from direct requests.

## Eligibility versus authority

Read the reservation service and locate its actual validation and transaction. Write a sequence where the UI sees one ticket left, two browsers both click, and only one can reserve. A client projection may enable a button but cannot grant inventory or confirm payment.

Draw a UI state table for idle, submitting, held, unavailable, and unknown outcome after timeout. A lost response is not proof that the reservation failed.

## Before you code

Write one prediction you are least sure of and name the smallest observation that would settle it. Distinguish a fact you read in source from behavior you actually ran. Use the source map in [README](README.md) to check the exact files.
