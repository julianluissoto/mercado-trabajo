/**
 * Teléfonos de Argentina.
 * Guardamos los celulares como "+54 9 <área+número>" (10 dígitos nacionales, sin 0 ni 15).
 * Ej.: "0351 15 555-1234" → "+54 9 3515551234".
 */
export const digits = (s: string) => s.replace(/\D/g, "");

/**
 * Devuelve los 10 dígitos nacionales (área + número, sin 0 ni 15) o null si no se puede interpretar.
 * Acepta: +54 9 351 555-1234 · 54 351 5551234 · 0351 15 555-1234 · 351 15 5551234 · 3515551234.
 */
export function nationalNumber(input: string): string | null {
  let d = digits(input);
  if (d.startsWith("54")) d = d.slice(2);
  if (d.startsWith("9") && d.length === 11) d = d.slice(1); // 9 de celular internacional
  if (d.startsWith("0")) d = d.slice(1);
  if (d.length === 12) {
    // Con "15": área (2 a 4 dígitos) + 15 + número. Probamos las tres longitudes de área.
    for (const areaLen of [2, 3, 4]) {
      if (d.slice(areaLen, areaLen + 2) === "15") return d.slice(0, areaLen) + d.slice(areaLen + 2);
    }
    return null;
  }
  return d.length === 10 ? d : null;
}

/** Formato de guardado: "+54 9 3515551234". */
export function normalizePhone(input: string): string | null {
  const n = nationalNumber(input);
  return n ? `+54 9 ${n}` : null;
}

export function telHref(phone: string) {
  const n = nationalNumber(phone);
  return n ? `tel:+54${n}` : `tel:${digits(phone)}`;
}

/** WhatsApp necesita 54 9 + número nacional. */
export function waNumber(phone: string) {
  const n = nationalNumber(phone);
  return n ? `549${n}` : digits(phone);
}

export function waHref(phone: string, text?: string) {
  const q = text ? `?text=${encodeURIComponent(text)}` : "";
  return `https://wa.me/${waNumber(phone)}${q}`;
}
