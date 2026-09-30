export function allocateRequests(capacity,requests) {
  if(!Number.isSafeInteger(capacity)||capacity<0||requests.some(r=>!Number.isSafeInteger(r.quantity)||r.quantity<1))throw new RangeError('Invalid quantity');
  let remaining=capacity;
  const decisions=requests.map(r=>{
    const accepted=r.quantity<=remaining;
    if(accepted)remaining-=r.quantity;
    return {id:r.id,status:accepted?'accepted':'denied'};
  });
  return {decisions,remaining};
}
