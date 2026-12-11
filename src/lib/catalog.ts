// Catálogos fijos. Las ubicaciones salen de Georef (src/lib/georef.ts).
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

export const isTradeId = (v: unknown): v is TradeId => TRADES.some((t) => t.id === v);

export const tradeOf = (id: string): { id: string; label: string; plural: string; icon: string } =>
  TRADES.find((t) => t.id === id) ?? { id, label: id, plural: id, icon: "🔧" };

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
