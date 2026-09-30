export function observeOrder(order,event) {
  if(order.seen.includes(event.id))return order;
  let status=order.status;
  if(status==='PENDING')status=event.type==='paymentSucceeded'?'PAID':'EXPIRED';
  else if(status==='EXPIRED'&&event.type==='paymentSucceeded')status='REVIEW';
  return {...order,status,seen:[...order.seen,event.id]};
}
