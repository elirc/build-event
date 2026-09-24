# S2 (senior): offline-first venue check-in with flaky connectivity

**Context.** The scanner (`apps/web/src/app/scan/[eventId]/page.tsx`) POSTs every scan to `/events/:eventId/checkin` and shows "Network error" on
any failure. There's no timeout, no local state and no queue. Venue Wi-Fi at a 2,000-person conference collapses when doors open. The QR is an
HS256 JWT of `{ tid, eid, code }` with no expiry (`packages/ticket-renderer/src/qr.ts:10-24`), signed with `TICKET_SIGNING_SECRET`. Check-in status
is a column on `Ticket` (`status`, `checkedInAt`, `checkedInById`). Door staff are team members with `canScan` (`middleware/auth.ts:25-47`).

**The ask (from the events ops lead).**
> Doors open at 08:00 for 2,000 attendees across 4 entrances, and the Wi-Fi *will* drop. Scanning must keep working offline for at least 30 minutes.
> The same ticket must not get two people in, not at two different doors and not at the same door. Staff need to see "already scanned at Door B at 08:14".

**Constraints**
- Scanners are phones running the web app (a PWA is allowed). Assume no native app.
- A lost or stolen scanner must not be able to mint valid tickets.
- The server remains the source of truth after sync. Ticket transfers and refunds can happen up to doors-open.

**Your deliverable** (`training/ladder/S2-DESIGN.md`, ≤ 3 pages)
1. **Offline verification:** how a device verifies a QR without the server. Address the HS256 shared-secret problem (what must change in `qr.ts`?)
   and key rotation (`kid`).
2. **Manifest:** what the device downloads before doors open (ticket IDs + status + revocations?), its size for 2,000 and 60,000 tickets, how it's refreshed, and how it's authenticated.
3. **Duplicate prevention offline:** same door (local store) vs different doors (the network is down). Pick a policy (accept-and-flag, or door-partitioned
   tickets, or peer sync over local network) and quantify the risk window.
4. **Sync protocol:** an idempotent upload of scan events (`scanId`, `ticketId`, `deviceId`, `scannedAt`), conflict rules (first-scan-wins by what clock?),
   and server-side conflict reporting. Link idempotency to curriculum 02. Don't re-derive it.
5. **Capacity:** scans/min per door today (the 2.5 s pause in `page.tsx:62-65` plus the network) vs needed (2,000 people in 30 min at 4 doors).
6. **Failure drills:** a device dies mid-shift, the clock is wrong on one phone, the manifest is stale (a refund issued at 07:55), and the network returns with 400 queued scans from 4 devices.

**Explain before writing**
- What exactly does a valid signature prove, and what does it *not* prove (revoked, refunded, transferred, already used)?
- Which of your offline decisions trade **security** for **throughput**? Say who signs off on that trade.

Answer: `training/_answers/ladder-S2.md`
