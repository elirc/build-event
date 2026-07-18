import type { Prisma, PrismaClient } from '@prisma/client';

type Tx = Omit<PrismaClient, '$connect' | '$disconnect' | '$on' | '$transaction' | '$use' | '$extends'>;

export async function generateOrderNumber(tx: Prisma.TransactionClient | Tx) {
  const count = await tx.order.count();
  const year = new Date().getFullYear();
  return `TIX-${year}-${String(count + 1).padStart(6, '0')}`;
}
