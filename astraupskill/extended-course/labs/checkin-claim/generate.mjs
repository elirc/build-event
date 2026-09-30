import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
if (args.length !== 2 || args[0] !== '--out' || !path.isAbsolute(args[1])) throw new Error('Use --out ABSOLUTE_TEMP_CHILD');
const output = path.resolve(args[1]);
const temp = fs.realpathSync(os.tmpdir());
if (fs.realpathSync(path.dirname(output)).toLowerCase() !== temp.toLowerCase() || !/^buildevent-checkin-[a-z0-9-]+$/i.test(path.basename(output))) throw new Error('Use a direct temporary child named buildevent-checkin-*');
if (fs.existsSync(output)) throw new Error('Destination exists; choose a fresh name');
const here = path.dirname(fileURLToPath(import.meta.url));
const sourcePath = path.resolve(here, '../../../../apps/api/src/services/checkin.service.ts');
const source = fs.readFileSync(sourcePath, 'utf8');
const replacements = [
  ["import type { PrismaClient } from '@prisma/client';", ''],
  ["import { verifyTicketQR } from '@ticketing/ticket-renderer';", ''],
  ["import { config } from '../config.js';", ''],
  ['createCheckinService(prisma: PrismaClient)', 'createCheckinService(prisma, verifyTicketQR, signingSecret)'],
  ['checkIn(qrToken: string, eventId: string, staffUserId: string)', 'checkIn(qrToken, eventId, staffUserId)'],
  ['config.TICKET_SIGNING_SECRET', 'signingSecret'],
];
let reference = source;
for (const [before, after] of replacements) {
  if (reference.split(before).length !== 2) throw new Error('Source anchor changed: review extraction');
  reference = reference.replace(before, after);
}
const predicate = "where: { id: ticket.id, eventId, status: 'VALID' }";
if (reference.split(predicate).length !== 2) throw new Error('Claim predicate changed: review starter');
const starter = reference.replace(predicate, 'where: { id: ticket.id, eventId }');
fs.mkdirSync(output);
for (const [name, content] of Object.entries({ 'reference.mjs': reference, 'starter.mjs': starter, 'test.mjs': fs.readFileSync(path.join(here, 'test.mjs'), 'utf8') })) {
  fs.writeFileSync(path.join(output, name), content, { encoding: 'utf8', flag: 'wx' });
}
fs.writeFileSync(path.join(output, 'manifest.json'), JSON.stringify({source: sourcePath, sha256: crypto.createHash('sha256').update(source).digest('hex'), extraction: 'Current service body; type annotations/imports removed and verifier/config injected as factory parameters', starter_fault: 'VALID status removed only from mutation predicate', scope: 'Actual service control flow over deterministic in-memory Prisma-shaped fake; no SQL, cryptography, HTTP, or physical admission'}, null, 2), { encoding: 'utf8', flag: 'wx' });
console.log(output);
