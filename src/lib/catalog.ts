// Catálogos fijos. Las ubicaciones salen de Georef (src/lib/georef.ts).
import { slugify } from "@/lib/slug";

/**
 * Hay tres clases de oficios (rubros), y todos se guardan en Profile.trades / JobRequest.trade:
 * - Clásicos: los 8 de TRADES, fijos en el código. Id en minúscula ("plomero").
 * - Oficiales: los crea un admin en /admin (tabla Trade). Id en minúscula ("maestro").
 *   Se leen con getOfficialTrades() de src/lib/trades.ts (solo servidor) y llegan a los componentes como props.
 * - Propios: los escribe un profesional ("Maestra/o particular"). Se guardan con su nombre,
 *   que empieza con mayúscula, así nunca chocan con un id.
 * Los clásicos y los oficiales tienen ícono, aparecen en la grilla de categorías y tienen página SEO.
 */
export const TRADES = [
  { id: "electricista", label: "Electricista", plural: "Electricistas", icon: "⚡" },
  { id: "plomero", label: "Plomero", plural: "Plomeros", icon: "🚰" },
  { id: "gasista", label: "Gasista", plural: "Gasistas", icon: "🔥" },
  { id: "aire", label: "Aire acondicionado", plural: "Técnicos de aire acondicionado", icon: "❄️" },
  { id: "masajista", label: "Masajista", plural: "Masajistas", icon: "💆" },
  { id: "albanil", label: "Albañil", plural: "Albañiles", icon: "🧱" },
  { id: "pintor", label: "Pintor", plural: "Pintores", icon: "🎨" },
  { id: "carpintero", label: "Carpintero", plural: "Carpinteros", icon: "🪚" },
] as const;

export type TradeId = (typeof TRADES)[number]["id"];
export type Trade = (typeof TRADES)[number];
export type TradeInfo = { id: string; label: string; plural: string; icon: string };

/** Oficio clásico (los 8 fijos). */
export const isTradeId = (v: unknown): v is TradeId => TRADES.some((t) => t.id === v);

/** Formato de id de un oficio clásico u oficial ("maestro", "tecnico-de-pc"). */
export const isTradeSlug = (v: unknown): v is string => typeof v === "string" && /^[a-z][a-z0-9-]{1,39}$/.test(v);

export const CUSTOM_TRADE_ICON = "🛠️";

/** Oficio creado por un profesional: 3 a 40 caracteres, empieza con mayúscula, letras/números/espacios y / ( ) . ' - */
export const isCustomTrade = (v: unknown): v is string =>
  typeof v === "string" && /^\p{Lu}[\p{L}\p{N} /().'-]{2,39}$/u.test(v);

/** Formato válido de oficio (clásico, oficial o propio). Para saber si existe, comparar con la lista. */
export const isValidTrade = (v: unknown): v is string => isTradeSlug(v) || isCustomTrade(v);

/** Primer segmento de URL que no puede usarse como id de rubro (rutas del sitio). */
export const RESERVED_SLUGS = new Set([
  "publicar", "mi-panel", "favoritos", "pedidos", "cuenta", "admin", "ingresar", "profesional", "terminos", "privacidad",
  "api", "brand", "icon", "favicon", "sitemap", "robots", "no-existe", "nuevo", "buscar", "ayuda",
]);

/** Datos de un oficio. Pasá los oficiales (getOfficialTrades) para que muestre su nombre e ícono. */
export const tradeOf = (id: string, official: readonly TradeInfo[] = []): TradeInfo =>
  TRADES.find((t) => t.id === id) ??
  official.find((t) => t.id === id) ?? { id, label: id, plural: id, icon: CUSTOM_TRADE_ICON };

/**
 * Lleva lo que escribió el usuario a un oficio canónico, para no duplicar:
 * "electricista" o "Electricistas" → "electricista" (clásico); "maestros" → "maestro" (oficial);
 * "maestra particular" → el "Maestra particular" propio que ya existía (sin importar mayúsculas ni tildes);
 * si es nuevo, lo devuelve con la primera letra en mayúscula. null si el nombre no es válido.
 */
export function canonicalTrade(input: string, existing: readonly string[] = [], official: readonly TradeInfo[] = []): string | null {
  const clean = input.normalize("NFC").trim().replace(/\s+/g, " ");
  if (isTradeId(clean) || official.some((t) => t.id === clean)) return clean;
  const slug = slugify(clean);
  if (!slug) return null;
  const known = [...TRADES, ...official].find((t) => t.id === slug || slugify(t.label) === slug || slugify(t.plural) === slug);
  if (known) return known.id;
  const same = existing.find((e) => isCustomTrade(e) && slugify(e) === slug);
  if (same) return same;
  const label = clean.charAt(0).toLocaleUpperCase("es") + clean.slice(1);
  return isCustomTrade(label) ? label : null;
}

/** Oficios cuyo trabajo exige matrícula: se destaca la verificación. */
export const MATRICULA_TRADES: TradeId[] = ["electricista", "gasista"];

export const PAYMENT_METHODS = [
  { id: "efectivo", label: "Efectivo" },
  { id: "transferencia", label: "Transferencia" },
  { id: "mercadopago", label: "Mercado Pago" },
  { id: "debito", label: "Débito" },
  { id: "credito", label: "Crédito" },
] as const;
export type PaymentMethodId = (typeof PAYMENT_METHODS)[number]["id"];
export const paymentLabel = (id: string) => PAYMENT_METHODS.find((p) => p.id === id)?.label ?? id;

export const REPORT_REASONS = [
  { id: "falsa", label: "Parece falsa o no es de un cliente real" },
  { id: "ofensiva", label: "Lenguaje ofensivo o discriminatorio" },
  { id: "datos", label: "Expone datos personales" },
  { id: "spam", label: "Spam o publicidad" },
  { id: "otro", label: "Otro motivo" },
] as const;
export const reportReasonLabel = (id: string) => REPORT_REASONS.find((r) => r.id === id)?.label ?? id;

/**
 * Destino después del login: se queda siempre con path + query + hash, así que
 * nunca redirige fuera del sitio (aunque llegue una URL absoluta de otro dominio).
 */
export function safeCallbackUrl(value: unknown): string {
  if (typeof value !== "string" || !value) return "/";
  try {
    const url = new URL(value, "http://local.invalid");
    if (url.protocol !== "http:" && url.protocol !== "https:") return "/";
    return url.pathname + url.search + url.hash;
  } catch {
    return "/";
  }
}
