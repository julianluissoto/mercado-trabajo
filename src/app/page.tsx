import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import FiltersForm from "@/components/FiltersForm";
import ProfileGrid from "@/components/ProfileGrid";
import { TRADES, tradeOf } from "@/lib/catalog";
import { getLocalidades, getProvincias } from "@/lib/georef";
import { filtersHref, parseFilters, type ProfileFilters } from "@/lib/filters";
import { searchProfiles } from "@/lib/profiles";

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <>
      {/* Banner con degradé violeta (parte estática de la página) */}
      <div className="bg-linear-to-b from-header to-header-soft pb-17.5">
        <div className="wrap flex items-center justify-between gap-5 pt-7 text-header-ink">
          <div>
            <h1 className="mb-1.5 text-[clamp(1.5rem,3.6vw,2.3rem)] leading-tight font-bold tracking-tight">
              Encontrá al profesional de oficio que necesitás
            </h1>
            <p className="max-w-140 opacity-85">
              Electricistas, plomeros, gasistas, aire acondicionado, masajistas y más. Con referencias y
              calificaciones reales.
            </p>
            <Link href="/pedidos/nuevo" className="btn btn-primary mt-3">
              📝 Pedir presupuesto
            </Link>
          </div>
          <div className="text-7xl leading-none max-nav:hidden" aria-hidden="true">
            🧰
          </div>
        </div>
      </div>

      <main className="wrap">
        <Suspense fallback={<ListadoSkeleton />}>
          <Listado searchParams={searchParams} />
        </Suspense>
      </main>
    </>
  );
}

async function Listado({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  await connection(); // resultados siempre frescos (nunca prerenderizados)
  const filters = parseFilters(await searchParams);
  const [provincias, localidades, profiles] = await Promise.all([
    getProvincias().catch(() => []),
    filters.provincia ? getLocalidades(filters.provincia).catch(() => []) : [],
    searchProfiles(filters),
  ]);

  const title = filters.trade ? tradeOf(filters.trade).plural : "Profesionales";
  const hasFilters = !!(filters.q || filters.trade || filters.provincia || filters.lat != null || filters.verified || filters.urgent);

  return (
    <>
      <section className="-mt-12.5">
        {/* key: remonta el form al navegar para que los defaultValue reflejen la URL */}
        <FiltersForm key={JSON.stringify(filters)} filters={filters} provincias={provincias} localidades={localidades} />
        <TradeChips filters={filters} />
      </section>

      <div id="profesionales" className="mt-6 mb-3 flex scroll-mt-28 flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-[1.15rem] font-bold">
          {title}
          {filters.q && <span className="font-normal text-muted"> · “{filters.q}”</span>}
        </h2>
        <span className="text-muted">
          {profiles.length} resultado{profiles.length !== 1 && "s"}
          {hasFilters && (
            <>
              {" · "}
              <Link href="/#profesionales">Limpiar filtros</Link>
            </>
          )}
        </span>
      </div>

      <ProfileGrid
        profiles={profiles}
        empty={
          <>
            No encontramos profesionales con esos filtros.
            <br />
            <Link href="/pedidos/nuevo">Publicá un pedido de presupuesto</Link> y te avisamos cuando respondan.
          </>
        }
      />
    </>
  );
}

function TradeChips({ filters }: { filters: ProfileFilters }) {
  const chips = [{ id: "" as const, label: "Todos", icon: "🔎" }, ...TRADES];
  return (
    <nav id="oficios" aria-label="Oficios" className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(110px,1fr))] gap-2.5">
      {chips.map((t) => {
        const active = filters.trade === t.id;
        return (
          <Link
            key={t.id || "todos"}
            href={filtersHref(filters, { trade: t.id })}
            aria-current={active ? "page" : undefined}
            className={`flex flex-col items-center gap-1.5 rounded-card bg-white px-2 py-3 text-center text-[.85rem] no-underline shadow-card hover:shadow-[0_4px_12px_rgba(0,0,0,.12)] ${
              active ? "font-bold text-brand outline-2 outline-brand" : "text-ink"
            }`}
          >
            <span
              className={`grid size-11 place-items-center rounded-full text-[1.3rem] ${active ? "bg-brand" : "bg-brand-soft"}`}
              aria-hidden="true"
            >
              {t.icon}
            </span>
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}

function ListadoSkeleton() {
  return (
    <div aria-busy="true" aria-label="Cargando profesionales">
      <div className="-mt-12.5 h-16 animate-pulse rounded-card bg-white shadow-card" />
      <div className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(110px,1fr))] gap-2.5">
        {Array.from({ length: 9 }, (_, i) => (
          <div key={i} className="h-24 animate-pulse rounded-card bg-white shadow-card" />
        ))}
      </div>
      <div className="mt-6 grid grid-cols-[repeat(auto-fill,minmax(250px,1fr))] gap-4 pb-12">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="h-72 animate-pulse rounded-card bg-white shadow-card" />
        ))}
      </div>
    </div>
  );
}
