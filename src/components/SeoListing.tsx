import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { filtersHref, parseFilters } from "@/lib/filters";
import { localidadesConPerfiles, searchProfiles } from "@/lib/profiles";
import { resolveSeo, seoPath, seoPlacesWithProfiles, seoTitle, slugsById } from "@/lib/seo";
import { getMainTrades } from "@/lib/trades";
import ProfileGrid from "./ProfileGrid";

/** Listado de una página SEO (oficio + zona opcional). Va dentro de <Suspense>. */
export default async function SeoListing({ oficio, provincia: provSlug, localidad: locSlug }: { oficio: string; provincia?: string; localidad?: string }) {
  await connection();
  const place = await resolveSeo(oficio, provSlug, locSlug).catch(() => null);
  if (!place) notFound();
  const { trade, provincia, localidad } = place;

  const filters = parseFilters({ trade: trade.id, provincia: provincia?.id, localidad: localidad?.id });
  const profiles = await searchProfiles(filters);

  // Enlaces internos a la zona siguiente (solo lugares con perfiles: no generamos páginas vacías)
  let links: { href: string; label: string }[] = [];
  if (!provincia) {
    const places = await seoPlacesWithProfiles(trade.id);
    const provs = new Map(places.map((p) => [p.provinciaId, p.provinciaNombre]));
    links = [...provs].map(([, nombre]) => ({ href: seoPath(trade.id, { nombre }), label: nombre }));
  } else if (!localidad) {
    const [locs, slugs] = await Promise.all([localidadesConPerfiles(provincia.id, trade.id), slugsById(provincia.id)]);
    links = locs.filter((l) => slugs.has(l.id)).map((l) => ({ href: seoPath(trade.id, provincia, slugs.get(l.id)), label: l.nombre }));
  }
  links.sort((a, b) => a.label.localeCompare(b.label, "es"));
  const where = localidad?.nombre ?? provincia?.nombre ?? "Argentina";

  return (
    <>
      <nav aria-label="Migas de pan" className="text-[.85rem] text-muted">
        <Link href="/">Inicio</Link> › <Link href={seoPath(trade.id)}>{trade.plural}</Link>
        {provincia && (
          <>
            {" › "}
            <Link href={seoPath(trade.id, provincia)}>{provincia.nombre}</Link>
          </>
        )}
        {localidad && <> › {localidad.nombre}</>}
      </nav>
      <h1 className="mt-2 text-[clamp(1.4rem,3vw,1.9rem)] font-bold">
        {trade.icon} {seoTitle(place)}
      </h1>
      <p className="mt-1 mb-4 max-w-180 text-muted">
        {profiles.length
          ? `${profiles.length} ${profiles.length === 1 ? trade.label.toLowerCase() : trade.plural.toLowerCase()} que trabajan en ${where}, con calificaciones y reseñas de clientes reales. Contactalos por WhatsApp.`
          : `Todavía no hay ${trade.plural.toLowerCase()} publicados en ${where}.`}
      </p>

      {links.length > 0 && (
        <div className="mb-4 flex flex-wrap gap-2">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="rounded-full bg-white px-3 py-1 text-[.88rem] no-underline shadow-card hover:bg-brand-soft">
              {l.label}
            </Link>
          ))}
        </div>
      )}

      <ProfileGrid
        profiles={profiles}
        empty={
          <>
            ¿Necesitás un {trade.label.toLowerCase()}? <Link href={`/pedidos/nuevo?trade=${trade.id}`}>Publicá un pedido de presupuesto</Link> y te
            avisamos cuando respondan.
          </>
        }
      />
      <p className="-mt-6 pb-10 text-[.9rem]">
        <Link href={filtersHref(filters, {})}>Buscar con más filtros →</Link>
        {" · "}
        Otros oficios:{" "}
        {(await getMainTrades()).filter((t) => t.id !== trade.id).map((t, i) => (
          <span key={t.id}>
            {i > 0 && ", "}
            <Link href={seoPath(t.id, provincia, undefined)}>{t.plural}</Link>
          </span>
        ))}
      </p>
    </>
  );
}

export async function seoMetadata(oficio: string, provincia?: string, localidad?: string) {
  const place = await resolveSeo(oficio, provincia, localidad).catch(() => null);
  if (!place) return { title: "Página no encontrada", robots: { index: false } };
  const title = seoTitle(place);
  return {
    title,
    description: `Encontrá ${place.trade.plural.toLowerCase()} en ${place.localidad?.nombre ?? place.provincia?.nombre ?? "Argentina"} con referencias, certificados y reseñas reales. Contacto directo por WhatsApp.`,
    alternates: { canonical: [oficio, provincia, localidad].filter(Boolean).map((s) => `/${s}`).join("") },
  };
}
