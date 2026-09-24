# M4 (mid): design the drop load test and its SLOs (k6)

**Context.** There's no load test and no SLO. `training/load/drop.k6.js` is a **skeleton** with numbered TODOs (M4-1 … M4-11). It is not wired into CI and must stay that way.
`training/tools/drop-sim.mts` is an in-process simulator, which is useful for mechanisms but is **not** a load test of the HTTP stack.

**Ticket (from the SRE).**
> Before TechConf goes on sale, I want a written SLO for the drop and a k6 test that tells us, pass/fail, whether one API instance meets it.
> Then tell me how many instances we need.

**Constraints**
- Never run it against anything but your local stack (or a staging stack you own).
- No logins inside the test. Pre-mint tokens with a script (TODO M4-1 explains why).
- Business outcomes are measured separately from HTTP status (a 409 SOLD_OUT is a *correct* answer).

**Definition of done**
- `training/load/SLO.md` (you write it): 3 to 5 SLIs with targets. For example: reserve p95 latency for *all* outcomes, 5xx rate, oversell = 0,
  availability p95, and time-to-usable-ticket (links to incident 005).
- `drop.k6.js` completed: three scenarios (browse, drop, check-in), thresholds = your SLOs, an abort-on-fail threshold, and `handleSummary` JSON output.
- A token-minting script `training/load/mint-tokens.mts` that creates N users and signs access tokens with the local `JWT_SECRET` (local only!).
- A one-page `training/load/RESULTS.md`: the baseline on `main`, the result after M1, and the **capacity estimate**: instances needed for 50k users, with your assumptions written out.

**Explain before touching**
1. Why an **arrival-rate** executor instead of a fixed number of VUs for a drop? What does closed-model testing hide (coordinated omission)?
2. Estimate the load: 50k people, a 60 s window around T0, a 3 s availability poll, 1.2 reserve attempts per person. Give requests/s by route at peak.
3. Which SLO would you **page** on during the drop, and which ones are "review after"?
4. What will the test measure wrongly if the rate limiter is on (`server.ts:35`), and what if it's off? Which one do you run?
5. What must be seeded before the test (events, tiers with `salesStartAt` in the past, users), and how do you reset between runs?

<details><summary>Hints</summary>

- k6 `scenarios` with `startTime` lets the drop start 2 minutes into browsing.
- Tag requests (`tags: { name }`) so thresholds apply per route.
- Little's law: in-flight = arrival rate × latency. Use it for pool and instance sizing.
</details>

Answer: `training/_answers/ladder-M4.md`
