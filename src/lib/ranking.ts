/**
 * Puntaje para ordenar por "Mejor calificados" sin premiar a quien tiene pocas reseñas:
 * promedio bayesiano = (C·m + suma) / (C + n). Con pocas reseñas tiende a m; con muchas, al promedio real.
 * Ej.: una sola reseña de 5 → 4.25; tres reseñas con promedio 4.67 → 4.33.
 * Si cambian C o m, actualizar también el UPDATE de la migración 20261211120000_funcionalidades.
 */
export const PRIOR_WEIGHT = 3; // C: "reseñas imaginarias"
export const PRIOR_MEAN = 4.0; // m: promedio esperado

export function ratingScore(avg: number, count: number): number {
  if (count <= 0) return 0;
  return (PRIOR_WEIGHT * PRIOR_MEAN + avg * count) / (PRIOR_WEIGHT + count);
}
