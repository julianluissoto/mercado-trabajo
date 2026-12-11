import { db } from "@/lib/db";

/**
 * Ids de los rubros oficiales para src/proxy.ts, que decide si /maestro es una página SEO o un 404.
 * El proxy no tiene "use cache": se guardan en memoria. Se refrescan cada minuto, o antes
 * (cada 5 s como mucho) si llega un id desconocido, para que un rubro recién creado ande enseguida.
 */
let cache: { ids: Set<string>; at: number } | null = null;

async function load(): Promise<Set<string>> {
  try {
    const rows = await db.trade.findMany({ select: { id: true } });
    cache = { ids: new Set(rows.map((r) => r.id)), at: Date.now() };
  } catch {
    cache = { ids: cache?.ids ?? new Set(), at: Date.now() };
  }
  return cache.ids;
}

export async function isOfficialTradeId(id: string): Promise<boolean> {
  const age = cache ? Date.now() - cache.at : Infinity;
  if (age > 60_000) return (await load()).has(id);
  if (cache!.ids.has(id)) return true;
  return age > 5_000 ? (await load()).has(id) : false;
}
