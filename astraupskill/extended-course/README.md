# BuildEvent: state transitions under pressure

This extension begins from the existing retry-safety starter. It teaches how to make claims about the actual implementation, construct adversarial schedules, and separate database guarantees from external effects. The course is being expanded in installments. The chapters linked here are complete lessons; the full commissioned route is not yet complete.

Read the original [starter](../README.md) first. Work on paper or in a disposable exercise directory. Do not restore historical snapshots over current services.

## Available route

1. [Reservation state and the retry boundary](01-reservation-and-retry.md)
2. [Payment creation and local binding](02-payment-and-binding.md)
3. [Completion, admission, and irreversible effects](03-completion-and-admission.md)
4. [Independent answers and review criteria](review-01.md)
5. [Expiration and competing outcomes](04-expiration-and-competing-outcomes.md)
6. [Webhook evidence and reconciliation](05-webhook-evidence-and-reconciliation.md)
7. [Identity and validation layers](06-identity-and-validation-layers.md)
8. [Expiry, callback, and access answers](review-02.md)

The remaining route will cover money, QR recovery, load admission, offline scanning, observability, test doubles versus PostgreSQL evidence, bounded failure laboratories, and independent capstones. These are planned topics, not linked or claimed as finished material.

## Evidence rules

Source links refer to the local checkout. Described interleavings are reasoning exercises unless explicitly marked as executed results. Existing training measurements are historical artifacts. Reading them does not rerun their experiment. A fake transaction can verify call sequencing without proving rollback, serialization, or PostgreSQL error classification.

The six lessons contain eighteen independent exercises, with separate answers. No application code changes or runtime installations are part of this installment.
