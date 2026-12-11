/** "Villa Carlos Paz" → "villa-carlos-paz", "1° de Agosto" → "1-de-agosto". */
export function slugify(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Slugs únicos para las localidades de una provincia: si dos se llaman igual
 * (p. ej. "San José" en dos departamentos), se les agrega el departamento.
 */
export function localidadSlugs<T extends { nombre: string; departamento: string }>(list: T[]): Map<string, T> {
  const count = new Map<string, number>();
  for (const l of list) count.set(slugify(l.nombre), (count.get(slugify(l.nombre)) ?? 0) + 1);
  const out = new Map<string, T>();
  for (const l of list) {
    const base = slugify(l.nombre);
    const slug = (count.get(base) ?? 0) > 1 ? `${base}-${slugify(l.departamento)}` : base;
    if (!out.has(slug)) out.set(slug, l);
  }
  return out;
}
