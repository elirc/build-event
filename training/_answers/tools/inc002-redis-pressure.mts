/**
 * Sealed repro for incident 002. Run inside the incident worktree (it imports that tree's code):
 *   REDIS_URL=redis://127.0.0.1:6391 DATABASE_URL=... node --import tsx training/_answers/tools/inc002-redis-pressure.mts 3000
 * Needs a Redis started with a SMALL maxmemory and the same policy as docker-compose.yml (allkeys-lru),
 * e.g. redis-server --maxmemory 4mb --maxmemory-policy allkeys-lru, so a few thousand requests fill it.
 */
import { Redis } from 'ioredis';
import { Queue } from 'bullmq';

const requests = Number(process.argv[2] ?? 3000);
const redis = new Redis(process.env.REDIS_URL!);

async function queueHealth(label: string) {
  const q = new Queue('order-expiry', { connection: redis.duplicate({ maxRetriesPerRequest: null }) });
  const [delayed, repeatables, keys] = await Promise.all([
    q.getDelayedCount(),
    q.getRepeatableJobs(),
    redis.keys('bull:order-expiry:*'),
  ]);
  const info = await redis.info('stats');
  const mem = await redis.info('memory');
  const evicted = /evicted_keys:(\d+)/.exec(info)?.[1];
  const used = /used_memory_human:(\S+)/.exec(mem)?.[1];
  const cacheKeys = (await redis.keys('cache:*')).length;
  console.log(
    `[${label}] used_memory=${used} evicted_keys=${evicted} cache:* keys=${cacheKeys} | order-expiry: repeatables=${repeatables.length} delayed=${delayed} keys=${keys.length}`,
  );
  await q.close();
}

await redis.flushall();
// 1) Start the workers exactly the way app.ts does on this branch.
await import('../../../apps/api/src/jobs/expire-pending-orders.js');
await import('../../../apps/api/src/jobs/release-seat-holds.js');
await new Promise((r) => setTimeout(r, 1000));
await queueHealth('after boot');

// 2) Replay public traffic through the real Fastify app: event list with varied query strings.
const { buildApp } = await import('../../../apps/api/src/server.js');
const app = await buildApp();
const terms = ['jazz', 'conf', 'madison', 'rock', 'tech', 'night', 'fest'];
let status200 = 0;
for (let i = 0; i < requests; i++) {
  const url = `/api/v1/events?limit=20&utm_source=email&utm_campaign=drop&utm_id=${terms[i % terms.length]}${i}`;
  // Many distinct client IPs (the global limiter is 100/min per IP).
  const res = await app.inject({ method: "GET", url, remoteAddress: `10.${(i >> 16) & 255}.${(i >> 8) & 255}.${i & 255}` });
  if (res.statusCode === 200) status200++;
  if (i > 0 && i % 1000 === 0) await queueHealth(`after ${i} requests`);
}
await queueHealth(`after ${requests} requests (${status200} x 200)`);
await app.close();
process.exit(0);
