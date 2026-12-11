import { cacheLife, cacheTag } from "next/cache";
import { isCustomTrade, isTradeId, tradeOf, TRADES, type TradeInfo } from "@/lib/catalog";
import { db } from "@/lib/db";

// Solo servidor: no importar desde componentes "use client" (los datos llegan como props).

/** Tag de caché de los oficios creados por profesionales: invalidarlo con updateTag(TRADES_TAG). */
export const TRADES_TAG = "custom-trades";
/** Tag de caché de los rubros oficiales (tabla Trade): invalidarlo con updateTag(OFFICIAL_TRADES_TAG). */
export const OFFICIAL_TRADES_TAG = "official-trades";

export type CustomTrade = { label: string; count: number };

/**
 * Oficios creados por profesionales (los que no son clásicos ni oficiales),
 * con la cantidad de perfiles que los usan, de más a menos usados.
 */
export async function getCustomTrades(): Promise<CustomTrade[]> {
  "use cache";
  cacheTag(TRADES_TAG);
  cacheLife("hours");
  const rows = await db.$queryRaw<{ label: string; count: bigint }[]>`
    SELECT t AS label, COUNT(*) AS count
    FROM "Profile", unnest("trades") AS t
    GROUP BY t
    ORDER BY count DESC, t ASC`;
  return rows.filter((r) => isCustomTrade(r.label)).map((r) => ({ label: r.label, count: Number(r.count) }));
}

/** Rubros oficiales creados por un admin, por nombre. */
export async function getOfficialTrades(): Promise<TradeInfo[]> {
  "use cache";
  cacheTag(OFFICIAL_TRADES_TAG);
  cacheLife("hours");
  return db.trade.findMany({ select: { id: true, label: true, plural: true, icon: true }, orderBy: { label: "asc" } });
}

/** Clásicos + oficiales: los rubros con ícono, categoría y página SEO. */
export async function getMainTrades(): Promise<TradeInfo[]> {
  return [...TRADES, ...(await getOfficialTrades().catch(() => []))];
}

/** tradeOf que también conoce los rubros oficiales. */
export async function getTradeOf(): Promise<(id: string) => TradeInfo> {
  const official = await getOfficialTrades().catch(() => []);
  return (id) => tradeOf(id, official);
}

/** ¿El oficio existe? (clásico, oficial, o propio usado por algún perfil) */
export async function tradeExists(id: string): Promise<boolean> {
  if (isTradeId(id)) return true;
  const [official, custom] = await Promise.all([getOfficialTrades(), getCustomTrades()]);
  return official.some((t) => t.id === id) || custom.some((t) => t.label === id);
}
