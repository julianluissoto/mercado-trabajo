// Filtros del listado. Sin dependencias de servidor: lo usan también componentes cliente.
import { isValidTrade } from "@/lib/catalog";
import { isArgentinaLatLon } from "@/lib/geo";

export const SORTS = {
  rating: "Mejor calificados",
  reviews: "Más reseñas",
  distance: "Más cercanos",
  name: "Nombre A–Z",
} as const;
export type Sort = keyof typeof SORTS;

export type ProfileFilters = {
  q: string;
  /** Id clásico o nombre de un oficio creado por un profesional. */
  trade: string;
  provincia: string;
  localidad: string;
  /** "Cerca de mí": coordenadas del navegador (redondeadas a ~100 m) */
  lat: number | null;
  lon: number | null;
  verified: boolean;
  urgent: boolean;
  sort: Sort;
};

// Mismos formatos que src/lib/georef.ts (no se importa para no arrastrar código de servidor)
const isProvinciaId = (v: string) => /^\d{2}$/.test(v);
const isLocalidadId = (v: string) => /^\d{8,11}$/.test(v);

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const round3 = (n: number) => Math.round(n * 1000) / 1000;

/** Normaliza los searchParams: lo inválido se ignora en lugar de romper. */
export function parseFilters(sp: Record<string, string | string[] | undefined>): ProfileFilters {
  const trade = first(sp.trade);
  const provincia = first(sp.provincia);
  const localidad = first(sp.localidad);
  const lat = Number.parseFloat(first(sp.lat));
  const lon = Number.parseFloat(first(sp.lon));
  const near = isArgentinaLatLon(lat, lon);
  const sort = first(sp.sort);
  const hasPlace = near || (isProvinciaId(provincia) && isLocalidadId(localidad));
  return {
    q: first(sp.q).trim().slice(0, 100),
    trade: isValidTrade(trade) ? trade : "",
    provincia: !near && isProvinciaId(provincia) ? provincia : "",
    localidad: !near && isProvinciaId(provincia) && isLocalidadId(localidad) ? localidad : "",
    lat: near ? round3(lat) : null,
    lon: near ? round3(lon) : null,
    verified: first(sp.verified) === "1",
    urgent: first(sp.urgent) === "1",
    // "Más cercanos" solo tiene sentido con un punto de referencia
    sort: Object.hasOwn(SORTS, sort) && (sort !== "distance" || hasPlace) ? (sort as Sort) : "rating",
  };
}

export const hasPoint = (f: ProfileFilters) => f.lat != null || !!f.localidad;

/** Arma la URL del listado cambiando algunos filtros y conservando el resto. */
export function filtersHref(current: ProfileFilters, patch: Partial<ProfileFilters>, base = "/") {
  const f = { ...current, ...patch };
  if (patch.provincia !== undefined && patch.provincia !== current.provincia) f.localidad = "";
  const params = new URLSearchParams();
  if (f.q) params.set("q", f.q);
  if (f.trade) params.set("trade", f.trade);
  if (f.lat != null && f.lon != null) {
    params.set("lat", String(f.lat));
    params.set("lon", String(f.lon));
  } else {
    if (f.provincia) params.set("provincia", f.provincia);
    if (f.localidad) params.set("localidad", f.localidad);
  }
  if (f.verified) params.set("verified", "1");
  if (f.urgent) params.set("urgent", "1");
  if (f.sort !== "rating") params.set("sort", f.sort);
  const s = params.toString();
  return s ? `${base}?${s}#profesionales` : `${base}#profesionales`;
}
