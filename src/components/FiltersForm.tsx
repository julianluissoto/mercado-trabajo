"use client";

import { useState } from "react";
import Form from "next/form";
import { useRouter } from "next/navigation";
import type { Provincia } from "@/lib/georef";
import { filtersHref, SORTS, type ProfileFilters } from "@/lib/filters";

type Props = {
  filters: ProfileFilters;
  provincias: Provincia[];
  localidades: { id: string; nombre: string; departamento: string }[];
};

/**
 * Filtros de la home (GET /?…). Sin JS funciona con el botón "Filtrar";
 * con JS se aplica solo al cambiar cualquier campo.
 */
export default function FiltersForm({ filters, provincias, localidades }: Props) {
  const router = useRouter();
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState("");
  const near = filters.lat != null;

  // Nombres repetidos dentro de la provincia → se aclara el departamento
  const counts = new Map<string, number>();
  for (const l of localidades) counts.set(l.nombre, (counts.get(l.nombre) ?? 0) + 1);

  function nearMe() {
    if (!navigator.geolocation) {
      setGeoError("Tu navegador no permite compartir la ubicación.");
      return;
    }
    setLocating(true);
    setGeoError("");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        const lat = Math.round(pos.coords.latitude * 1000) / 1000;
        const lon = Math.round(pos.coords.longitude * 1000) / 1000;
        router.push(filtersHref(filters, { lat, lon, provincia: "", localidad: "", sort: "distance" }));
      },
      (err) => {
        setLocating(false);
        setGeoError(err.code === err.PERMISSION_DENIED ? "No diste permiso para usar tu ubicación." : "No pudimos obtener tu ubicación.");
      },
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 300_000 },
    );
  }

  return (
    <Form
      action="/"
      className="flex flex-wrap items-center gap-2 rounded-card bg-white p-3 shadow-[0_1px_6px_rgba(0,0,0,.12)]"
      onChange={(e) => {
        const form = e.currentTarget;
        const target = e.target as HTMLElement;
        // Otra provincia → la localidad elegida ya no aplica
        if (target instanceof HTMLSelectElement && target.name === "provincia") {
          const loc = form.elements.namedItem("localidad") as HTMLSelectElement | null;
          if (loc) loc.value = "";
        }
        form.requestSubmit();
      }}
    >
      {filters.q && <input type="hidden" name="q" value={filters.q} />}
      {filters.trade && <input type="hidden" name="trade" value={filters.trade} />}

      {near ? (
        <>
          <input type="hidden" name="lat" value={filters.lat!} />
          <input type="hidden" name="lon" value={filters.lon!} />
          <span className="flex items-center gap-2 rounded-full bg-brand-soft px-3 py-1.5 text-[.9rem] font-semibold text-brand">
            📍 Cerca de tu ubicación
            <a
              href={filtersHref(filters, { lat: null, lon: null, sort: filters.sort === "distance" ? "rating" : filters.sort })}
              className="font-normal text-muted no-underline hover:text-danger"
              aria-label="Quitar ubicación"
            >
              ✕
            </a>
          </span>
        </>
      ) : (
        <>
          <select name="provincia" aria-label="Provincia" defaultValue={filters.provincia} className="field-select">
            <option value="">Todas las provincias</option>
            {provincias.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nombre}
              </option>
            ))}
          </select>

          <select
            name="localidad"
            aria-label="Localidad"
            defaultValue={filters.localidad}
            disabled={!filters.provincia || localidades.length === 0}
            className="field-select max-w-60 disabled:bg-page disabled:text-muted"
          >
            <option value="">{filters.provincia ? "Todas las localidades" : "Elegí una provincia"}</option>
            {localidades.map((l) => (
              <option key={l.id} value={l.id}>
                {l.nombre}
                {counts.get(l.nombre)! > 1 && ` (${l.departamento})`}
              </option>
            ))}
          </select>

          <button type="button" onClick={nearMe} disabled={locating} className="btn btn-soft">
            {locating ? "Buscando…" : "📍 Cerca de mí"}
          </button>
        </>
      )}

      <select name="sort" aria-label="Ordenar" defaultValue={filters.sort} className="field-select">
        {Object.entries(SORTS)
          .filter(([value]) => value !== "distance" || near || filters.localidad)
          .map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
      </select>

      <label className="flex cursor-pointer items-center gap-1.5 px-1 text-[.9rem] whitespace-nowrap">
        <input type="checkbox" name="verified" value="1" defaultChecked={filters.verified} className="size-4 accent-brand" />
        Verificados
      </label>
      <label className="flex cursor-pointer items-center gap-1.5 px-1 text-[.9rem] whitespace-nowrap">
        <input type="checkbox" name="urgent" value="1" defaultChecked={filters.urgent} className="size-4 accent-brand" />
        Urgencias 24 h
      </label>

      <button type="submit" className="btn btn-primary">
        Filtrar
      </button>
      {geoError && (
        <p role="alert" className="w-full text-[.85rem] text-danger">
          {geoError}
        </p>
      )}
    </Form>
  );
}
