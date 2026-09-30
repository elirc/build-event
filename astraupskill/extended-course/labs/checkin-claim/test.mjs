import assert from 'node:assert/strict';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
if (!process.argv[2]) throw new Error('Pass a generated candidate module');
const { createCheckinService } = await import(pathToFileURL(path.resolve(process.argv[2])));
function fixture(options = {}) {
  let row = options.missing ? null : { id: 'ticket-a', eventId: 'event-a', ticketCode: 'code-a', status: 'VALID', attendeeName: 'Example attendee', tier: { name: 'General' }, seat: null, ...options.row };
  const payload = options.invalid ? null : { tid: 'ticket-a', eid: 'event-a', code: 'code-a', ...options.payload };
  let reads = 0;
  let writes = 0;
  const prisma = { ticket: {
    async findUnique() { reads++; return row ? structuredClone(row) : null; },
    async updateMany({ where, data }) {
      writes++;
      if (options.race === 'checked') row = { ...row, status: 'CHECKED_IN', checkedInAt: 'winner-time', checkedInBy: { firstName: 'Other', lastName: 'Staff' } };
      if (options.race === 'revoked') row = { ...row, status: 'REVOKED' };
      if (options.race === 'deleted') row = null;
      if (!row || row.id !== where.id || row.eventId !== where.eventId || (where.status !== undefined && row.status !== where.status)) return { count: 0 };
      row = { ...row, ...data };
      return { count: 1 };
    },
  }};
  return { service: createCheckinService(prisma, () => payload, 'invented-fixture-only'), state: () => ({ row, reads, writes }) };
}
const cases = [
  ['invalid credential avoids database', { invalid: true }, (r,s) => { assert.equal(r.error,'Invalid QR code'); assert.equal(s.reads,0); }],
  ['payload event mismatch avoids database', { payload: { eid:'other' } }, (r,s) => { assert.equal(r.success,false); assert.equal(s.reads,0); }],
  ['missing ticket', { missing:true }, r => assert.equal(r.error,'Ticket not found')],
  ['stored code mismatch', { row:{ ticketCode:'different' } }, (r,s) => { assert.equal(r.error,'Invalid ticket code'); assert.equal(s.writes,0); }],
  ['stored event mismatch', { row:{ eventId:'other' } }, (r,s) => { assert.equal(r.success,false); assert.equal(s.writes,0); }],
  ['already admitted', { row:{ status:'CHECKED_IN', checkedInAt:'prior', checkedInBy:null } }, r => { assert.equal(r.alreadyCheckedIn.at,'prior'); assert.equal(r.alreadyCheckedIn.by,'Unknown staff'); }],
  ['initial nonvalid state', { row:{ status:'REVOKED' } }, (r,s) => { assert.equal(r.error,'Ticket is revoked'); assert.equal(s.writes,0); }],
  ['successful claim', {}, (r,s) => { assert.equal(r.success,true); assert.equal(s.row.status,'CHECKED_IN'); assert.equal(s.row.checkedInById,'staff-a'); }],
  ['competing claim preserves winner', { race:'checked' }, (r,s) => { assert.equal(r.success,false); assert.equal(r.alreadyCheckedIn.by,'Other Staff'); assert.equal(s.row.checkedInAt,'winner-time'); }],
  ['competing revocation is not overwritten', { race:'revoked' }, (r,s) => { assert.equal(r.error,'Ticket is revoked'); assert.equal(s.row.status,'REVOKED'); }],
  ['deleted between read and claim', { race:'deleted' }, r => assert.equal(r.error,'Ticket not found')],
];
let failed=0;
for (const [name,options,check] of cases) {
  try { const f=fixture(options); const result=await f.service.checkIn('opaque-fixture','event-a','staff-a'); check(result,f.state()); console.log('PASS '+name); }
  catch { failed++; console.log('FAIL '+name); }
}
console.log(JSON.stringify({cases:cases.length,passed:cases.length-failed,failed}));
process.exitCode=failed ? 1 : 0;
