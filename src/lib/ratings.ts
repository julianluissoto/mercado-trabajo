import type { Prisma, PrismaClient } from "@/generated/prisma/client";
import { ratingScore } from "@/lib/ranking";

type Tx = Prisma.TransactionClient | PrismaClient;

/**
 * Bloquea el perfil (dos reseñas simultáneas no pisan el promedio) y recalcula
 * ratingAvg, ratingCount y ratingScore. Llamar dentro de una transacción.
 */
export async function lockProfile(tx: Tx, profileId: string) {
  await tx.$queryRaw`SELECT id FROM "Profile" WHERE id = ${profileId} FOR UPDATE`;
}

export async function recomputeRatings(tx: Tx, profileId: string) {
  const agg = await tx.review.aggregate({ where: { profileId }, _avg: { stars: true }, _count: true });
  const avg = agg._avg.stars ?? 0;
  await tx.profile.updateMany({
    where: { id: profileId },
    data: { ratingAvg: avg, ratingCount: agg._count, ratingScore: ratingScore(avg, agg._count) },
  });
}
