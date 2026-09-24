// training/load/drop.k6.js : "ticket drop" load-test SKELETON (ladder M4).
// NOT wired into CI. Never point it at anything you don't own.
//
//   k6 run -e BASE_URL=http://localhost:3001/api/v1 -e EVENT_SLUG=techconf-2026 \
//          -e TOKENS_FILE=./tokens.json training/load/drop.k6.js
//
// The TODOs are the exercise. Before you fill them in, write your answers to the
// "Explain before touching" questions in training/ladder/M4-k6-slo-load-test.md.

import http from 'k6/http';
import { check, sleep } from 'k6';
import { SharedArray } from 'k6/data';
import { Counter, Trend } from 'k6/metrics';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3001/api/v1';
const EVENT_SLUG = __ENV.EVENT_SLUG || 'techconf-2026';

// Pre-minted access tokens, one per virtual buyer. Do NOT log in from inside the test.
// TODO(M4-1): explain in your write-up WHY logging 50k users in at T0 would measure the
//             wrong thing (look at apps/api/src/utils/password.ts and auth.service.ts).
const tokens = new SharedArray('tokens', () => {
  if (!__ENV.TOKENS_FILE) return [];
  return JSON.parse(open(__ENV.TOKENS_FILE));
});

// Business outcomes, not just HTTP codes. A 409 SOLD_OUT is a *correct* answer on drop day.
const reserveOutcome = new Counter('reserve_outcome'); // tagged { outcome: ok|sold_out|busy|rate_limited|error }
const reserveLatency = new Trend('reserve_latency_ms', true);

export const options = {
  scenarios: {
    // 1) Browsers: event page + availability polling, before and during the drop.
    browse: {
      executor: 'ramping-arrival-rate',
      exec: 'browse',
      startRate: 20,
      timeUnit: '1s',
      preAllocatedVUs: 200,
      maxVUs: 2000,
      stages: [
        // TODO(M4-2): shape this from your capacity model (50k users, ~how many page views/s?)
        { target: 200, duration: '2m' },
        { target: 200, duration: '3m' },
      ],
    },
    // 2) The drop: buyers hammer POST /orders/reserve the moment sales open.
    drop: {
      executor: 'ramping-arrival-rate',
      exec: 'reserve',
      startTime: '2m', // on-sale moment
      startRate: 0,
      timeUnit: '1s',
      preAllocatedVUs: 500,
      maxVUs: 5000,
      stages: [
        // TODO(M4-3): a spike is not a ramp. Justify the numbers you choose.
        { target: 500, duration: '10s' },
        { target: 500, duration: '1m' },
        { target: 0, duration: '30s' },
      ],
    },
    // 3) TODO(M4-4): a venue check-in scenario (constant-arrival-rate from ~30 scanners).
  },
  thresholds: {
    // TODO(M4-5): replace with the SLOs you wrote in the ticket. Examples of the SHAPE only:
    'http_req_duration{scenario:browse}': ['p(95)<300'],
    'reserve_latency_ms': ['p(95)<1500'],
    'reserve_outcome{outcome:error}': ['count<1'],
    // TODO(M4-6): an abort-on-fail threshold so the test stops hurting a sick system.
  },
};

let eventCache = null;

export function browse() {
  const res = http.get(`${BASE_URL}/events/${EVENT_SLUG}`, { tags: { name: 'GET /events/:slug' } });
  check(res, { 'event 200': (r) => r.status === 200 });
  if (res.status === 200 && !eventCache) eventCache = res.json();
  if (eventCache) {
    const a = http.get(`${BASE_URL}/events/${eventCache.id}/availability`, { tags: { name: 'GET availability' } });
    check(a, { 'availability 200': (r) => r.status === 200 });
  }
  sleep(1 + Math.random() * 2); // TODO(M4-7): does think time matter with an arrival-rate executor?
}

export function reserve() {
  if (!eventCache) {
    const res = http.get(`${BASE_URL}/events/${EVENT_SLUG}`);
    if (res.status !== 200) return;
    eventCache = res.json();
  }
  const token = tokens.length ? tokens[__VU % tokens.length] : '';
  const tier = eventCache.ticketTiers[0]; // TODO(M4-8): pick a tier the way real buyers do
  const res = http.post(
    `${BASE_URL}/orders/reserve`,
    JSON.stringify({ eventId: eventCache.id, items: [{ tierId: tier.id, quantity: 1 }] }),
    { headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, tags: { name: 'POST /orders/reserve' } },
  );
  reserveLatency.add(res.timings.duration);

  // TODO(M4-9): map status + body.code to outcomes. 201 ok, 409 SOLD_OUT sold_out,
  //             409 EXISTING_CHECKOUT ?, 503 busy, 429 rate_limited, 5xx error.
  const outcome = res.status === 201 ? 'ok' : res.status >= 500 && res.status !== 503 ? 'error' : 'other';
  reserveOutcome.add(1, { outcome });

  // TODO(M4-10): a real client honours Retry-After on 429/503. Model that, or explain why not.
}

// TODO(M4-11): handleSummary() that writes a JSON summary to training/load/results/<date>.json
