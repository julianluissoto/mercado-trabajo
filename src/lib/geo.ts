// Distancias para "zona de cobertura" y "cerca de mí". Sin dependencias: se usa en servidor y cliente.

const R = 6371; // radio terrestre en km
const rad = (d: number) => (d * Math.PI) / 180;

export type LatLon = { lat: number; lon: number };

/** Distancia en km entre dos puntos (haversine). */
export function distanceKm(a: LatLon, b: LatLon): number {
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Caja aproximada alrededor de un punto: prefiltro barato en SQL antes del cálculo exacto. */
export function boundingBox(p: LatLon, km: number) {
  const dLat = km / 111.32;
  const dLon = km / (111.32 * Math.max(0.1, Math.cos(rad(p.lat))));
  return { latMin: p.lat - dLat, latMax: p.lat + dLat, lonMin: p.lon - dLon, lonMax: p.lon + dLon };
}

/** Máximo radio que puede declarar un profesional (también es CHECK en la base). */
export const MAX_COVERAGE_KM = 200;

/** Coordenadas plausibles para Argentina continental (+ un margen). */
export const isArgentinaLatLon = (lat: number, lon: number) =>
  Number.isFinite(lat) && Number.isFinite(lon) && lat <= -20 && lat >= -56 && lon <= -52 && lon >= -75;

export const formatKm = (km: number) => (km < 1 ? "a menos de 1 km" : `a ${Math.round(km)} km`);
