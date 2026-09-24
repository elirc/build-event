# SEALED: S2 offline-first check-in (reference outline + rubric)

**What a signature proves:** the payload `{tid, eid, code}` was issued by the holder of the signing key. It says **nothing** about refunds, transfers,
cancellations, or prior use. Those need state (a manifest or the server).

1. **Offline verification:** HS256 (`qr.ts:20-23`) means verifying requires the *signing* secret, so every door phone could mint tickets. Switch to **ES256**: the server
   keeps the private key, and devices get the **public** key in the manifest. Add a `kid` header so keys can rotate: sign new tickets with k2 while devices
   accept k1 and k2, and retire k1 after the event. `verifyTicketQR` needs `algorithms: ['ES256']` pinned (never let the token choose). Existing HS256 tickets need a
   re-issue plan (regenerate the QR on read, see incident 005).
2. **Manifest:** per event and door: `[{ tid, codeHash, status, tierName, attendeeInitials }]` + a revocation list + the public keys + `generatedAt`, signed by the
   server. Size: about 60 bytes/ticket gzipped → 2k tickets ≈ 120 KB, 60k ≈ 3.6 MB. Refresh every 60 s while online (a delta since `generatedAt`), cache it in
   IndexedDB, and authenticate the download with the staff session (`canScan`). Minimise PII: a door phone that's stolen leaks names.
3. **Duplicates offline:** same door → a local IndexedDB `scanned` set (instant, exact). Different doors while partitioned → you can't know. Options:
   (a) **accept-and-flag**: admit, sync later, and report doubles to security (the risk window = partition duration). (b) **door-partitioned tickets**: each ticket is valid at its
   assigned door only (removes cross-door duplicates, but hurts UX). (c) **peer sync** over local Wi-Fi/Bluetooth between door devices, which is complex. The reference is (a)
   with a fallback to (b) for high-value tiers (VIP), because at a conference the fraud cost (a duplicated screenshot) is lower than a 40-minute queue.
   Quantify: fraud needs a copied QR *and* two doors *and* a partition.
4. **Sync:** each scan is an event `{scanId (uuid v7), ticketId, deviceId, doorId, scannedAt(device), seqNo}`. The upload is idempotent by `scanId` (curriculum 02).
   Server rule: the first *server-accepted* check-in sets `CHECKED_IN`, using the conditional update the working tree already moves toward (`updateMany … WHERE status='VALID'`).
   Later scans become `duplicate_scan` records with both devices and times. Clock: use device time for display and **server receive order + per-device seqNo** for
   ordering, because device clocks are wrong (drill: one phone at 1970).
5. **Capacity:** today each scan pauses 2.5 s (`page.tsx:62-65`) + a network RTT (0.3 to 3 s on bad Wi-Fi), so about 15 to 20 scans/min per device. Needed: 2,000 people in 30 min =
   67/min total, about 17/min per door at 4 doors, which leaves zero headroom and collapses when Wi-Fi fails. Offline verify is ~50 ms, so with a 1 s UI pause that's ~50/min per device. Plan 2 devices per door.
6. **Drills:** device dies → its unsynced scans are lost unless synced every few seconds when online (the risk is bounded by the sync interval). Clock skew → handled by
   server ordering. Stale manifest (refund at 07:55) → the device admits a refunded ticket, and the refund is flagged on sync. The business accepts this or pushes revocations
   aggressively before doors. 400 queued scans on reconnect → a batch upload (≤ 100 per request), idempotent, with backoff+jitter (don't DDoS your own API with 4 devices × retries).

**Security vs throughput trades** (who signs off: the events ops lead + security): accept-and-flag across doors, PII in the manifest, and the manifest staleness window.

Rubric: ES256 + kid (critical: HS256 on devices is an automatic fail), manifest sizing, an explicit duplicate policy with a quantified risk, an idempotent sync, a clock strategy, and capacity arithmetic.
