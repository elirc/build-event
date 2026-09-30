# Tests that reject a plausible wrong implementation

## Scenario: changing the laptop clock extends checkout

Server synchronization says 100000 ms, hold expiry is 110000 ms, and monotonic elapsed time is 3500 ms. Predict remaining time and displayed seconds. Then move the client wall clock backward one hour. A countdown based on the synchronized elapsed model is unaffected; a direct expiry-minus-Date.now calculation may jump.

Test the pure arithmetic, then separately test the UI's clock source and behavior after a suspended tab resumes. The arithmetic test cannot prove elapsedMs was measured correctly. Require a resynchronization policy when the estimate is too old.

## Scenario: a late success resurrects an expired order

Order O expires locally, then a trusted success event arrives. A reducer sets status PAID unconditionally and a downstream job assumes inventory is still held. The teaching policy sends this to REVIEW instead. Compare that with a duplicate success after PAID, which should be harmless and not send the order backward.

The observed race needs a product and backend decision. Do not “fix” it by dropping every late provider event; doing so could conceal money movement that requires reconciliation. Record the actual event and authoritative order evidence without exposing secrets.

## Investigation method

Start with two competing hypotheses. For each, predict an observation that would be different if it were true. Inspect the smallest relevant boundary before editing. Preserve the original failing input and record whether you observed a symptom, reproduced a mechanism, or merely reasoned about it.

Build three layers of evidence: a pure contract case; the real module or adapter with controlled dependencies; and one user-visible or database-visible outcome. State explicitly which layers you ran. Avoid replacing the boundary under investigation with a mock that already assumes the desired answer.

For timing cases, control a clock or promise rather than sleeping. For data cases, include at least two organizations or two independent entities where relevant. For mutation cases, assert both the returned outcome and unchanged unrelated state. Include a negative test that would reject the tempting shortcut named in the scenario.

After the first passing fix, introduce one small wrong variation in your own lab solution, run the relevant check, and revert only that variation. Keep the failing assertion as evidence that the test can detect the mechanism. Do not seed defects in the application's main working tree.

Write a short handoff: symptom; reproduction input; confirmed cause or remaining hypotheses; smallest change; tests actually run; remaining integration risk. A reviewer should be able to resume without reading your entire chat history.
