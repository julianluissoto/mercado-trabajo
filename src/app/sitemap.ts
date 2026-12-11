import type { MetadataRoute } from "next";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/lib/db";
import { siteUrl } from "@/lib/email";
import { seoPath, seoPlacesWithProfiles, slugsById } from "@/lib/seo";
import { getMainTrades, OFFICIAL_TRADES_TAG } from "@/lib/trades";

/** Home, páginas por oficio y zona (solo las que tienen perfiles) y cada perfil. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  "use cache";
  cacheLife("hours");
  cacheTag(OFFICIAL_TRADES_TAG);
  const base = siteUrl();
  const out: MetadataRoute.Sitemap = [{ url: base, changeFrequency: "daily", priority: 1 }];
  try {
    const [places, profiles] = await Promise.all([
      seoPlacesWithProfiles(),
      db.profile.findMany({ select: { id: true, updatedAt: true } }),
    ]);
    const slugCache = new Map<string, Map<string, string>>();
    for (const t of await getMainTrades()) {
      out.push({ url: base + seoPath(t.id), changeFrequency: "daily", priority: 0.8 });
      const mine = places.filter((p) => p.trades.includes(t.id));
      const provs = new Map(mine.map((p) => [p.provinciaId, p.provinciaNombre]));
      for (const [provId, nombre] of provs) {
        out.push({ url: base + seoPath(t.id, { nombre }), changeFrequency: "daily", priority: 0.7 });
        if (!slugCache.has(provId)) slugCache.set(provId, await slugsById(provId).catch(() => new Map<string, string>()));
        for (const p of mine.filter((x) => x.provinciaId === provId)) {
          const slug = slugCache.get(provId)!.get(p.localidadId);
          if (slug) out.push({ url: base + seoPath(t.id, { nombre }, slug), changeFrequency: "daily", priority: 0.6 });
        }
      }
    }
    for (const p of profiles) out.push({ url: `${base}/profesional/${p.id}`, lastModified: p.updatedAt, priority: 0.5 });
  } catch (e) {
    console.error("sitemap: no se pudo leer la base", e);
  }
  return out;
}
