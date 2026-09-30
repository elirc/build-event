# Sealed capstone and review notes

Reject a countdown implementation that treats client display time as inventory authority or assumes interval callbacks ran while a tab slept. Require a synchronization/lifecycle policy and a server reconciliation step.

For event handling, separate verified input, duplicate detection, state transition, and durable side effects. The teaching reducer does not verify signatures. A blanket “latest event wins” rule can resurrect or downgrade orders. Require explicit late-event behavior and a local fixture proving the application's agreed policy without making real payment calls.

## Assess a learner's explanation

Ask for the actual input and observable result, then change one assumption. A strong explanation adapts the test or identifies a missing product decision. A weak explanation repeats the reference implementation without explaining why its boundary belongs there.

Do not award runtime evidence for a written plan. Keep “source supports this,” “model reproduced this,” and “application reproduced this” as separate statements. If an existing implementation already handles a scenario, the useful contribution may be a test and a clearer contract rather than another fix.
