import { cacheLife } from "next/cache";

/**
 * Cliente de la API Georef (datos.gob.ar): provincias y localidades oficiales de Argentina.
 * Pública y sin API key. https://datosgobar.github.io/georef-ar-api/
 * Se cachea en el servidor: el navegador nunca consulta Georef directo.
 */
const GEOREF = "https://apis.datos.gob.ar/georef/api";

export type Provincia = { id: string; nombre: string };
export type Localidad = {
  id: string;
  nombre: string;
  departamento: string;
  lat: number;
  lon: number;
};

/** Ubicación que se guarda en el perfil (snapshot: no dependemos de Georef al leer). */
export type Ubicacion = {
  provinciaId: string;
  provinciaNombre: string;
  localidadId: string;
  localidadNombre: string;
  departamento: string;
  lat: number;
  lon: number;
};

/** Ids de Georef: solo dígitos (provincia 2, localidad 8 a 10). */
export const isProvinciaId = (v: unknown): v is string => typeof v === "string" && /^\d{2}$/.test(v);
export const isLocalidadId = (v: unknown): v is string => typeof v === "string" && /^\d{8,11}$/.test(v);

async function georef<T>(path: string): Promise<T> {
  const res = await fetch(`${GEOREF}${path}`, { signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error(`Georef ${res.status} en ${path}`);
  return res.json() as Promise<T>;
}

export async function getProvincias(): Promise<Provincia[]> {
  "use cache";
  cacheLife("weeks");
  const data = await georef<{ provincias: Provincia[] }>("/provincias?campos=id,nombre&orden=nombre&max=30");
  return data.provincias;
}

type RawLocalidad = {
  id: string;
  nombre: string;
  categoria?: string;
  departamento?: { nombre: string | null };
  centroide: { lat: number; lon: number };
};

const toLocalidad = (l: RawLocalidad): Localidad => ({
  id: l.id,
  nombre: l.nombre,
  departamento: l.departamento?.nombre ?? "",
  lat: l.centroide.lat,
  lon: l.centroide.lon,
});

/** Todas las localidades de una provincia (Buenos Aires, la más grande, tiene ~1000). */
export async function getLocalidades(provinciaId: string): Promise<Localidad[]> {
  "use cache";
  cacheLife("weeks");
  if (!isProvinciaId(provinciaId)) return [];
  const data = await georef<{ localidades: RawLocalidad[] }>(
    `/localidades?provincia=${provinciaId}&campos=id,nombre,categoria,departamento.nombre,centroide&orden=nombre&max=5000`,
  );
  return dedupe(data.localidades).map(toLocalidad);
}

/**
 * Georef (BAHRA) a veces repite una localidad: p. ej. "Córdoba" (Capital) aparece como
 * "Componente de localidad compuesta" y como "Entidad". Nos quedamos con una por
 * nombre + departamento, prefiriendo la que no es "Entidad". Se mantiene el orden.
 */
function dedupe(list: RawLocalidad[]): RawLocalidad[] {
  const byKey = new Map<string, RawLocalidad>();
  for (const l of list) {
    const key = `${l.nombre}|${l.departamento?.nombre ?? ""}`;
    const prev = byKey.get(key);
    if (!prev || (prev.categoria === "Entidad" && l.categoria !== "Entidad")) byKey.set(key, l);
  }
  const keep = new Set(byKey.values());
  return list.filter((l) => keep.has(l));
}

/**
 * Valida en el servidor lo que manda el formulario: la localidad tiene que existir
 * y pertenecer a la provincia. Devuelve la ubicación completa para guardar.
 */
export async function resolveUbicacion(provinciaId: unknown, localidadId: unknown): Promise<Ubicacion | null> {
  if (!isProvinciaId(provinciaId) || !isLocalidadId(localidadId)) return null;
  const [provincias, localidades] = await Promise.all([getProvincias(), getLocalidades(provinciaId)]);
  const provincia = provincias.find((p) => p.id === provinciaId);
  const localidad = localidades.find((l) => l.id === localidadId);
  if (!provincia || !localidad) return null;
  return {
    provinciaId: provincia.id,
    provinciaNombre: provincia.nombre,
    localidadId: localidad.id,
    localidadNombre: localidad.nombre,
    departamento: localidad.departamento,
    lat: localidad.lat,
    lon: localidad.lon,
  };
}
