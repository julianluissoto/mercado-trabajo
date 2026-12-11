import { z } from "zod";
import { TRADES } from "@/lib/catalog";
import { db } from "@/lib/db";
import { boundingBox, distanceKm, MAX_COVERAGE_KM, type LatLon } from "@/lib/geo";

const tradeIds = TRADES.map((t) => t.id) as [string, ...string[]];

/** Pedido de presupuesto (también hay CHECK en la base). */
export const jobSchema = z.object({
  trade: z.enum(tradeIds, { error: "Elegí el oficio" }),
  description: z
    .string()
    .trim()
    .min(20, { error: "Contá un poco más qué necesitás (mínimo 20 caracteres)" })
    .max(2000, { error: "Hasta 2000 caracteres" }),
  provinciaId: z.string({ error: "Elegí la provincia" }).min(1, { error: "Elegí la provincia" }),
  localidadId: z.string({ error: "Elegí la localidad" }).min(1, { error: "Elegí la localidad" }),
  photos: z.array(z.string().max(200)).max(3, { error: "Podés subir hasta 3 fotos" }).default([]),
});

export const jobResponseSchema = z
  .string()
  .trim()
  .min(10, { error: "Escribí un mensaje de al menos 10 caracteres" })
  .max(1000, { error: "Hasta 1000 caracteres" });

/** Los pedidos abiertos se muestran a los profesionales durante este tiempo. */
export const JOB_DAYS = 30;
export const JOB_LIMIT = { max: 5, perHours: 24 } as const;

const since = () => new Date(Date.now() - JOB_DAYS * 86_400_000);

/** Profesionales del oficio cuya zona de cobertura incluye el punto del pedido. */
export async function prosForJob(trade: string, point: LatLon, excludeUserId: string) {
  const b = boundingBox(point, MAX_COVERAGE_KM);
  const rows = await db.profile.findMany({
    where: {
      trades: { has: trade },
      userId: { not: excludeUserId },
      lat: { gte: b.latMin, lte: b.latMax },
      lon: { gte: b.lonMin, lte: b.lonMax },
    },
    select: { id: true, userId: true, lat: true, lon: true, coverageKm: true },
  });
  return rows.filter((p) => distanceKm(point, p) <= p.coverageKm);
}

/** Pedidos abiertos que le sirven a un profesional (por oficio y zona de cobertura). */
export async function jobsForPro(profile: { id: string; userId: string; trades: string[]; lat: number; lon: number; coverageKm: number }) {
  const b = boundingBox(profile, profile.coverageKm);
  const rows = await db.jobRequest.findMany({
    where: {
      status: "OPEN",
      createdAt: { gte: since() },
      trade: { in: profile.trades },
      authorId: { not: profile.userId },
      lat: { gte: b.latMin, lte: b.latMax },
      lon: { gte: b.lonMin, lte: b.lonMax },
    },
    orderBy: { createdAt: "desc" },
    take: 50,
    include: {
      author: { select: { name: true } },
      responses: { where: { profileId: profile.id }, select: { id: true, message: true } },
      _count: { select: { responses: true } },
    },
  });
  return rows
    .map((r) => ({ ...r, distanceKm: distanceKm(profile, r) }))
    .filter((r) => r.distanceKm <= profile.coverageKm);
}
