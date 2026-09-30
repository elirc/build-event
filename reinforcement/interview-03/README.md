# 08. BuildEvent: interview preparation

A ticketing workflow connects selection to a temporary hold and an eventual order outcome. Explain which state the browser may display, which state the server owns, and why payment-event arrival order needs a deliberate policy.

This is an additive third block. Keep the [original foundations](../README.md) and [second practice block](../expansion-02/README.md). This block focuses on explaining, implementing, testing, and defending decisions under interview conditions. The scenarios are synthetic practice cases anchored to the source map, not claims of newly discovered application bugs.

## Start with one interview round

| Round | Practice | Timebox |
|---|---|---|
| 1 | [JavaScript reasoning and live coding](rounds/01-javascript.md) | 30 min per case |
| 2 | [React component and interaction interview](rounds/02-react.md) | 35 min per case |
| 3 | [TypeScript, schemas, and public contracts](rounds/03-typescript.md) | 25 min per case |
| 4 | [Asynchronous JavaScript and API boundaries](rounds/04-async-api.md) | 30 min per case |
| 5 | [Debugging and test-design interview](rounds/05-debugging.md) | 35 min per case |
| 6 | [Junior system-design and data-model interview](rounds/06-design.md) | 40 min per case |
| 7 | [Code-review and take-home defense](rounds/07-review.md) | 30 min per case |
| 8 | [Project explanation and behavioral interview](rounds/08-behavioral.md) | 25 min per case |

Each round has six project scenarios. That makes **48 scenario/round combinations**, not 48 unrelated production incidents. Revisit the same situation from different engineering roles: an algorithm can be correct while its UI ownership, API scope, or verification claim is wrong. Interviewer guidance is kept in a separate folder; close it until after your attempt.

Use the [coding challenge](coding/README.md), [study plan](STUDY-PLAN.md), [project defense](PROJECT-DEFENSE.md), and [scorecard](SCORECARD.md). The three complete mocks are [frontend](mocks/frontend.md), [full stack](mocks/full-stack.md), and [project defense](mocks/project-defense.md). The [all-project interview route](<../../../opusorganize/junior-reinforcement/interview-03/README.md>) explains how to choose projects without trying to finish everything in one sitting.

## Six scenarios

1. **The browser clock moves:** A buyer changes the computer clock during a hold countdown. The UI should not treat local wall-clock changes as server extensions.
2. **Two buyers want the last ticket:** The UI shows one remaining ticket to both buyers. Both submit a reservation nearly simultaneously.
3. **A success event arrives twice:** The order service receives the same logical payment event more than once. The exercise assumes the event has already been authenticated and normalized.
4. **Success arrives after local expiry:** The order has been marked expired before a delayed success notification arrives. Silently ignoring or accepting it would embed a business policy by accident.
5. **A quantity is outside the public contract:** A caller bypasses the selector and sends a negative, fractional, or excessive ticket quantity.
6. **A pending operation is shown as failure:** The browser times out while an order is still being processed. The view immediately encourages a brand-new purchase attempt.

## Actual source to inspect

- [apps/web/src/components/events/TicketSelector.tsx](<../../apps/web/src/components/events/TicketSelector.tsx>)
- [apps/web/src/lib/api-client.ts](<../../apps/web/src/lib/api-client.ts>)
- [apps/api/src/services/reservation.service.ts](<../../apps/api/src/services/reservation.service.ts>)
- [packages/shared/src/types/ticket.ts](<../../packages/shared/src/types/ticket.ts>)
- [packages/shared/src/schemas/order.schemas.ts](<../../packages/shared/src/schemas/order.schemas.ts>)
- [training/README.md](<../../training/README.md>)

Read current symbols and callers before attributing a guarantee to the application. A lab fixture may introduce an explicit version, policy, or field that the app does not have. The local Node challenge verifies its written teaching contract only. React sketches, TypeScript/JSDoc sketches, database plans, and browser claims require their own checks.

The intended audience is a junior software engineer practicing fundamentals and project explanations. Scoring is educational and is not an employer's hiring rubric or a guarantee of interview outcomes. Personal mastery starts **not assessed**.
