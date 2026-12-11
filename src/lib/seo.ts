import type { TradeInfo } from "@/lib/catalog";
import { db } from "@/lib/db";
import { getLocalidades, getProvincias, type Localidad, type Provincia } from "@/lib/georef";
import { localidadSlugs, slugify } from "@/lib/slug";
import { getMainTrades } from "@/lib/trades";

/**
 * Páginas SEO: /[oficio], /[oficio]/[provincia] y /[oficio]/[provincia]/[localidad].
 * Los slugs salen de los nombres de Georef (ver src/lib/slug.ts).
 */
export type SeoPlace = {
  trade: TradeInfo;
  provincia: Provincia | null;
  localidad: Localidad | null;
};

export async function resolveSeo(oficio: string, provSlug?: string, locSlug?: string): Promise<SeoPlace | null> {
  // Clásicos y oficiales (los oficios propios de los profesionales no tienen página SEO)
  const trade = (await getMainTrades()).find((t) => t.id === oficio);
  if (!trade) return null;
  if (!provSlug) return { trade, provincia: null, localidad: null };
  const provincia = (await getProvincias()).find((p) => slugify(p.nombre) === provSlug);
  if (!provincia) return null;
  if (!locSlug) return { trade, provincia, localidad: null };
  const localidad = localidadSlugs(await getLocalidades(provincia.id)).get(locSlug);
  return localidad ? { trade, provincia, localidad } : null;
}

export function seoTitle({ trade, provincia, localidad }: SeoPlace) {
  const where = localidad ? `${localidad.nombre}, ${provincia!.nombre}` : provincia ? provincia.nombre : "Argentina";
  return `${trade.plural} en ${where}`;
}

export function seoPath(trade: string, provincia?: { nombre: string } | null, localidadSlug?: string) {
  let path = `/${trade}`;
  if (provincia) path += `/${slugify(provincia.nombre)}`;
  if (localidadSlug) path += `/${localidadSlug}`;
  return path;
}

/** Slug de cada localidad de la provincia, por id (para armar enlaces). */
export async function slugsById(provinciaId: string): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  for (const [slug, l] of localidadSlugs(await getLocalidades(provinciaId))) out.set(l.id, slug);
  return out;
}

/** Provincias y localidades con perfiles de este oficio (enlaces internos y sitemap). */
export async function seoPlacesWithProfiles(trade?: string) {
  return db.profile.findMany({
    where: trade ? { trades: { has: trade } } : {},
    distinct: ["localidadId"],
    select: { provinciaId: true, provinciaNombre: true, localidadId: true, localidadNombre: true, trades: true, updatedAt: true },
  });
}
