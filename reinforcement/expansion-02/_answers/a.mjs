export function holdClock({expiresAtServerMs,serverNowAtSyncMs,elapsedMs}) {
  if(![expiresAtServerMs,serverNowAtSyncMs,elapsedMs].every(Number.isFinite)||elapsedMs<0)throw new TypeError('Invalid time');
  const remainingMs=Math.max(0,expiresAtServerMs-serverNowAtSyncMs-elapsedMs);
  return {remainingMs,seconds:Math.ceil(remainingMs/1000),expired:remainingMs===0};
}
