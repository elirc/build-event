# Laboratory: the admission claim under an adversarial schedule

## What this experiment executes

The [generator](labs/checkin-claim/generate.mjs) reads the current [check-in service](../../apps/api/src/services/checkin.service.ts). It removes its two TypeScript signatures and imports, then injects the verifier and signing-secret dependency through the factory. The service's check-in method and branch body remain current source. The generated manifest records the source hash and the adaptation. This is an actual-source control-flow experiment with a fake persistence layer, not a reimplementation of the entire service and not a native database test.

The distinction matters. A pure state model can help reason about one invariant, but it may accidentally omit a branch present in the real function. This extraction exercises the current checks, conditional update arguments, and loser reconciliation. The fake still defines how updates and reads behave, so it cannot establish PostgreSQL concurrency or cryptographic correctness. State both halves of that evidence statement when reporting results.

The deliberately broken starter removes only valid status from the mutation predicate. It preserves the earlier read-time status checks. That makes the fault realistic: many implementations validate eligibility once and then perform an unconditional update, assuming nothing relevant can change in between. The exercise asks you to explain why the initial check cannot replace the mutation condition.

## Safe execution

Run from the extended-course directory. The output must be a fresh direct child of the operating system temporary directory with the required prefix. Existing output is refused. The generator neither modifies the application nor installs dependencies. The generated test runner uses Node's built-in assertion facilities and does not start an HTTP server.

```powershell
$claimOut = Join-Path ([System.IO.Path]::GetTempPath()) 'buildevent-checkin-first'
node .\labs\checkin-claim\generate.mjs --out $claimOut
node (Join-Path $claimOut 'test.mjs') (Join-Path $claimOut 'reference.mjs')
node (Join-Path $claimOut 'test.mjs') (Join-Path $claimOut 'starter.mjs')
```

The reference should pass eleven cases. The starter should pass nine and fail the competing-claim and competing-revocation cases. Repair only the generated starter by restoring the valid-status condition, then run it again. All eleven should pass. Keep the failing output as evidence that the test detects the intended fault; a report containing only the repaired result cannot show that the assertions distinguished the broken behavior.

The lab leaves the temporary files available for inspection. Choose another fresh name to generate again. If a source anchor changes, the generator stops before writing. Review the current method before updating the extraction. Do not remove its source checks merely to force an old lesson to run against a changed implementation.

## How the fake makes the race deterministic

The fake returns a copied valid row on the first read. Immediately before evaluating the update predicate, it can replace the stored row with checked-in state, revoked state, or no row. The actual service then submits its mutation condition. The fake implements equality for the relevant identifier, event, and optional status fields and reports whether a row matched.

This is a scheduled interleaving, not two operating-system threads racing nondeterministically. It is useful because it places the state change exactly between observation and claim every time. A flaky test that hopes two requests overlap at the right millisecond is harder to interpret. Determinism lets the learner attribute a failure to the missing predicate rather than to test timing.

For the competing-claim case, the fake installs a winner's time and staff name. The reference loses the claim, rereads, and returns that winner information. The broken starter overwrites state because its predicate no longer requires validity. The case therefore checks both refusal of a second success and preservation of the prior winner's metadata. A test asserting only a false boolean would miss part of the audit consequence.

For competing revocation, the reference reports the new non-valid state. The starter overwrites it with checked-in state. This demonstrates that the condition protects against more than duplicate scanners. Any relevant state change can invalidate a stale eligibility read. The deleted-row case remains safe in both variants because the row no longer exists; removing one condition does not break every possible race.

## Interpret the passing cases

Invalid payload and payload-event mismatch avoid database reads. Missing ticket, stored-code mismatch, stored-event mismatch, already-admitted state, and initial non-valid state exercise early rejection. The ordinary success case verifies the stored staff identifier and terminal status. These checks support useful local claims about sequencing and response behavior.

They do not verify signature parsing because the verifier is injected as a deterministic fixture. They do not verify route access because the HTTP middleware is not loaded. They do not test real relation joins, database transactions, or the physical gate. A learner who writes "eleven tests prove secure admission" has discarded the experiment's most important qualification.

The source hash identifies the exact input used by extraction. Compare it after the exercise to confirm the application remained unchanged. If a teammate later modifies the service, regenerate from the new source and review whether the same cases still represent its contract. A passing historical lab should not be used as evidence for unexamined future code.

## Independent exercises

**BE-11.1: Predict the fault.** Before running the starter, identify the two failing cases and explain why the deleted-row case still passes. Name the exact difference between a read-time eligibility check and the mutation predicate.

**BE-11.2: Extend the fake carefully.** Propose one additional event-identity case and one additional winner-metadata case. Explain what behavior your fake must implement to make each assertion meaningful, and what database claim it still cannot prove.

**BE-11.3: Repair report.** Record reference, starter, and repaired summaries with the source hash and explicit output path. Write a two-sentence evidence statement that distinguishes actual service control flow from simulated persistence and mocked credential verification.
