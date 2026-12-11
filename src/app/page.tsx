import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import FiltersForm from "@/components/FiltersForm";
import ProfileGrid from "@/components/ProfileGrid";
import { CUSTOM_TRADE_ICON, TRADES, tradeOf, type TradeId, type TradeInfo } from "@/lib/catalog";
import { getCustomTrades, getOfficialTrades, type CustomTrade } from "@/lib/trades";
import { getLocalidades, getProvincias } from "@/lib/georef";
import { filtersHref, parseFilters, type ProfileFilters } from "@/lib/filters";
import { searchProfiles } from "@/lib/profiles";

/**
 * Problemas cotidianos, en las palabras de quien los tiene, y el rubro que los resuelve.
 * "urgent" suma el filtro de urgencias 24 h (una pérdida de gas no puede esperar al lunes).
 */
const PROBLEMS: { text: string; trade: TradeId; urgent?: boolean }[] = [
  { text: "Se cortó la luz", trade: "electricista" },
  { text: "Saltan los térmicos", trade: "electricista" },
  { text: "Pierde una canilla", trade: "plomero" },
  { text: "Se tapó un desagüe", trade: "plomero" },
  { text: "Pérdida de gas", trade: "gasista", urgent: true },
  { text: "El aire no enfría", trade: "aire" },
  { text: "Humedad o grietas", trade: "albanil" },
  { text: "Pintar un ambiente", trade: "pintor" },
  { text: "Arreglar un mueble", trade: "carpintero" },
  { text: "Dolor de espalda", trade: "masajista" },
];

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <>
      {/* Banner: la gente piensa en el problema ("hay olor a gas"), no en el oficio. Cada chip lleva al oficio que lo resuelve. */}
      <div className="bg-linear-to-b from-header to-header-soft pb-17.5">
        <div className="wrap pt-7 text-header-ink">
          <h1 className="text-[clamp(1.75rem,4.2vw,2.75rem)] leading-[1.05] font-extrabold tracking-[-0.02em]">
            ¿Qué necesitás resolver?
          </h1>
          <p className="mt-2 max-w-140 text-[1.02rem]">Elegí el problema y te mostramos quién lo resuelve cerca tuyo, con reseñas de clientes reales.</p>
          {/* Cada problema muestra el rubro que lo resuelve. En mobile, una fila que se desliza de borde a borde. */}
          <ul
            className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(170px,1fr))] gap-2 lg:grid-cols-5 max-nav:-mx-4 max-nav:flex max-nav:snap-x max-nav:overflow-x-auto max-nav:px-4 max-nav:pb-1 max-nav:[scrollbar-width:none]"
            aria-label="Problemas frecuentes"
          >
            {PROBLEMS.map((p) => {
              const t = tradeOf(p.trade);
              return (
                <li key={p.text} className="shrink-0 snap-start">
                  <Link
                    href={`/?trade=${p.trade}${p.urgent ? "&urgent=1" : ""}#profesionales`}
                    className="flex h-full min-h-13 items-center gap-2.5 rounded-card bg-white px-3 py-2 text-ink no-underline shadow-card hover:bg-brand-soft focus-visible:outline-2 focus-visible:outline-brand max-nav:min-w-44"
                  >
                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-brand-soft text-[1.05rem]" aria-hidden="true">
                      {t.icon}
                    </span>
                    <span className="leading-tight">
                      <span className="block text-[.9rem] font-semibold">{p.text}</span>
                      <span className="block text-[.78rem] text-brand">
                        {t.label}
                        {p.urgent && " · urgencias 24 h"}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
          <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2">
            <Link href="/pedidos/nuevo" className="btn btn-primary">
              📝 Pedir presupuesto
            </Link>
            <span className="text-[.92rem]">¿No está tu problema? Contalo y te responden.</span>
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
  const [provincias, localidades, profiles, customTrades, official] = await Promise.all([
    getProvincias().catch(() => []),
    filters.provincia ? getLocalidades(filters.provincia).catch(() => []) : [],
    searchProfiles(filters),
    getCustomTrades().catch(() => []),
    getOfficialTrades().catch(() => []),
  ]);

  const title = filters.trade ? tradeOf(filters.trade, official).plural : "Profesionales";
  const hasFilters = !!(filters.q || filters.trade || filters.provincia || filters.lat != null || filters.verified || filters.urgent);

  return (
    <>
      <section className="-mt-12.5">
        {/* key: remonta el form al navegar para que los defaultValue reflejen la URL */}
        <FiltersForm key={JSON.stringify(filters)} filters={filters} provincias={provincias} localidades={localidades} />
        <TradeChips filters={filters} trades={[...TRADES, ...official]} customTrades={customTrades} />
      </section>

      {filters.trade === "gasista" && (
        <aside role="note" className="mt-5 rounded-card border-l-4 border-danger bg-white px-4 py-3 text-[.92rem] shadow-card">
          <b>¿Hay olor a gas?</b> Cerrá la llave de paso, abrí puertas y ventanas, y no prendas ni apagues luces ni aparatos.
          Si el olor es fuerte, salí de la casa y llamá a la línea de emergencias de tu distribuidora de gas (figura en la factura).
        </aside>
      )}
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

function TradeChips({ filters, trades, customTrades }: { filters: ProfileFilters; trades: TradeInfo[]; customTrades: CustomTrade[] }) {
  const chips = [{ id: "", label: "Todos", icon: "🔎" }, ...trades];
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
      {customTrades.length > 0 && (
        <div className="col-span-full flex flex-wrap items-center gap-2 text-[.85rem]">
          <span className="text-muted">Otros oficios:</span>
          {customTrades.slice(0, 20).map((t) => {
            const active = filters.trade === t.label;
            return (
              <Link
                key={t.label}
                href={filtersHref(filters, { trade: t.label })}
                aria-current={active ? "page" : undefined}
                className={`rounded-full px-3 py-1 no-underline shadow-card ${active ? "bg-brand font-bold text-white" : "bg-white text-ink hover:bg-brand-soft"}`}
              >
                {CUSTOM_TRADE_ICON} {t.label}
              </Link>
            );
          })}
        </div>
      )}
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
