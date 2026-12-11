import { cache } from "react";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { getCustomTrades, getMainTrades } from "@/lib/trades";
import type { ProfileFilters } from "@/lib/filters";
import { boundingBox, distanceKm, MAX_COVERAGE_KM, type LatLon } from "@/lib/geo";
import { getLocalidades, isProvinciaId } from "@/lib/georef";

const norm = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

const MAX_RESULTS = 60; // paginación: post-MVP
const CANDIDATES = 500;

const cardSelect = {
  id: true,
  name: true,
  trades: true,
  description: true,
  localidadNombre: true,
  provinciaNombre: true,
  lat: true,
  lon: true,
  coverageKm: true,
  verificationStatus: true,
  urgent24h: true,
  featuredUntil: true,
  ratingAvg: true,
  ratingCount: true,
  ratingScore: true,
  createdAt: true,
  user: { select: { image: true } },
  media: { select: { url: true }, orderBy: { createdAt: "asc" }, take: 1 },
} satisfies Prisma.ProfileSelect;

type Row = Prisma.ProfileGetPayload<{ select: typeof cardSelect }>;
export type ProfileCardData = Row & { distanceKm: number | null; featured: boolean };

/** Punto de referencia del filtro: "cerca de mí" o el centro de la localidad elegida. */
async function referencePoint(f: ProfileFilters): Promise<LatLon | null> {
  if (f.lat != null && f.lon != null) return { lat: f.lat, lon: f.lon };
  if (f.provincia && f.localidad) {
    const loc = (await getLocalidades(f.provincia).catch(() => [])).find((l) => l.id === f.localidad);
    if (loc) return { lat: loc.lat, lon: loc.lon };
  }
  return null;
}

export async function searchProfiles(f: ProfileFilters): Promise<ProfileCardData[]> {
  const point = await referencePoint(f);
  const where: Prisma.ProfileWhereInput = {};
  if (f.trade) where.trades = { has: f.trade };
  if (f.verified) where.verificationStatus = "APPROVED";
  if (f.urgent) where.urgent24h = true;
  if (point) {
    // Prefiltro por caja (radio máximo); el filtro exacto por cobertura se hace abajo
    const b = boundingBox(point, MAX_COVERAGE_KM);
    where.lat = { gte: b.latMin, lte: b.latMax };
    where.lon = { gte: b.lonMin, lte: b.lonMax };
  } else if (f.provincia) {
    where.provinciaId = f.provincia;
  }
  if (f.q) {
    // Texto libre: nombre, descripción, localidad, o el nombre del oficio ("plomer" → plomero)
    const [custom, main] = await Promise.all([getCustomTrades().catch(() => []), getMainTrades()]);
    const tradeMatches = [
      ...main.filter((t) => norm(t.label).includes(norm(f.q)) || norm(t.plural).includes(norm(f.q))).map((t) => t.id),
      ...custom.filter((t) => norm(t.label).includes(norm(f.q))).map((t) => t.label),
    ];
    where.OR = [
      { name: { contains: f.q, mode: "insensitive" } },
      { description: { contains: f.q, mode: "insensitive" } },
      { localidadNombre: { contains: f.q, mode: "insensitive" } },
      ...(tradeMatches.length ? [{ trades: { hasSome: tradeMatches } }] : []),
    ];
  }

  const rows = await db.profile.findMany({ where, select: cardSelect, take: CANDIDATES, orderBy: { ratingScore: "desc" } });
  const now = Date.now();

  let list: ProfileCardData[] = rows.map((r) => ({
    ...r,
    distanceKm: point ? distanceKm(point, r) : null,
    featured: !!r.featuredUntil && r.featuredUntil.getTime() > now,
  }));
  // Zona de cobertura: el punto buscado tiene que estar dentro del radio del profesional
  if (point) list = list.filter((p) => p.distanceKm! <= p.coverageKm);

  const bySort: Record<ProfileFilters["sort"], (a: ProfileCardData, b: ProfileCardData) => number> = {
    rating: (a, b) => b.ratingScore - a.ratingScore || b.ratingCount - a.ratingCount,
    reviews: (a, b) => b.ratingCount - a.ratingCount || b.ratingScore - a.ratingScore,
    distance: (a, b) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0),
    name: (a, b) => a.name.localeCompare(b.name, "es"),
  };
  // Destacados primero (excepto al ordenar por nombre o distancia, que son pedidos explícitos)
  const featuredFirst = f.sort === "rating" || f.sort === "reviews";
  list.sort((a, b) => (featuredFirst ? Number(b.featured) - Number(a.featured) : 0) || bySort[f.sort](a, b) || b.createdAt.getTime() - a.createdAt.getTime());
  return list.slice(0, MAX_RESULTS);
}

/** Localidades que tienen al menos un perfil en la provincia (para enlaces SEO). */
export async function localidadesConPerfiles(provinciaId: string, trade?: string) {
  if (!isProvinciaId(provinciaId)) return [];
  const rows = await db.profile.findMany({
    where: { provinciaId, ...(trade ? { trades: { has: trade } } : {}) },
    distinct: ["localidadId"],
    select: { localidadId: true, localidadNombre: true },
    orderBy: { localidadNombre: "asc" },
  });
  return rows.map((r) => ({ id: r.localidadId, nombre: r.localidadNombre }));
}

/** ids de Prisma (cuid): evita consultar la base con basura de la URL. */
export const isProfileId = (id: string) => /^[a-z0-9]{20,32}$/.test(id);

/**
 * Perfil completo para /profesional/[id]. `cache` de React: generateMetadata y la página
 * comparten la misma consulta dentro de un request.
 */
export const getProfile = cache(async (id: string) => {
  if (!isProfileId(id)) return null;
  return db.profile.findUnique({
    where: { id },
    include: {
      user: { select: { image: true } },
      media: { orderBy: { createdAt: "asc" } },
      references: { orderBy: { name: "asc" } },
      reviews: {
        orderBy: { updatedAt: "desc" },
        include: { author: { select: { name: true, image: true } } },
      },
      _count: { select: { favorites: true } },
    },
  });
});

export type FullProfile = NonNullable<Awaited<ReturnType<typeof getProfile>>>;

/** Tarjetas de los favoritos de un usuario (más recientes primero). */
export async function favoriteProfiles(userId: string): Promise<ProfileCardData[]> {
  const favs = await db.favorite.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    select: { profile: { select: cardSelect } },
  });
  const now = Date.now();
  return favs.map(({ profile: r }) => ({ ...r, distanceKm: null, featured: !!r.featuredUntil && r.featuredUntil.getTime() > now }));
}
