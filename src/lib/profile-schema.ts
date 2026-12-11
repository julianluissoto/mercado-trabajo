import { z } from "zod";
import { PAYMENT_METHODS } from "@/lib/catalog";
import { MAX_COVERAGE_KM } from "@/lib/geo";
import { normalizePhone } from "@/lib/phone";

const paymentIds = PAYMENT_METHODS.map((p) => p.id) as [string, ...string[]];

const phone = z
  .string()
  .trim()
  .transform((v, ctx) => {
    const n = normalizePhone(v);
    if (!n) {
      ctx.addIssue({ code: "custom", message: "Ingresá código de área y número (ej. 351 555-1234)" });
      return z.NEVER;
    }
    return n;
  });

export const mediaItemSchema = z
  .object({
    id: z.string().optional(), // foto existente
    path: z.string().optional(), // foto nueva en Storage
    type: z.enum(["CERTIFICADO", "OBRA"]),
    caption: z.string().trim().max(120, { error: "Descripción de foto: hasta 120 caracteres" }).default(""),
  })
  .refine((m) => !!m.id !== !!m.path, { error: "Foto inválida" });

export const referenceSchema = z.object({
  name: z.string().trim().min(2, { error: "Nombre de referencia muy corto" }).max(80),
  phone,
});

export const profileSchema = z
  .object({
    name: z.string().trim().min(3, { error: "Ingresá tu nombre y apellido" }).max(80),
    phone,
    trades: z
      // Ids clásicos o nombres de oficios propios: el servidor los lleva a su forma canónica (canonicalTrade)
      .array(z.string().trim().min(1).max(40, { error: "El nombre del oficio puede tener hasta 40 caracteres" }))
      .min(1, { error: "Elegí al menos un oficio" })
      .max(3, { error: "Podés elegir hasta 3 oficios" })
      .transform((a) => [...new Set(a)]),
    description: z
      .string()
      .trim()
      .min(30, { error: "Contá un poco más de tu trabajo (mínimo 30 caracteres)" })
      .max(2000, { error: "La descripción puede tener hasta 2000 caracteres" }),
    provinciaId: z.string(),
    localidadId: z.string(),
    coverageKm: z.coerce.number().int().min(1).max(MAX_COVERAGE_KM, { error: `El radio máximo es ${MAX_COVERAGE_KM} km` }),
    experienceYears: z
      .union([z.literal(""), z.coerce.number().int().min(0).max(70, { error: "Años de experiencia: hasta 70" })])
      .transform((v) => (v === "" ? null : v)),
    urgent24h: z.boolean(),
    schedule: z.string().trim().max(120, { error: "Horarios: hasta 120 caracteres" }),
    visitFeeMode: z.enum(["no-informa", "sin-cargo", "monto"]),
    visitFeeAmount: z.union([z.literal(""), z.coerce.number().int().min(1).max(10_000_000)]).optional(),
    paymentMethods: z.array(z.enum(paymentIds)).transform((a) => [...new Set(a)]),
    media: z.array(mediaItemSchema).max(12, { error: "Hasta 12 fotos" }),
    references: z.array(referenceSchema).max(5, { error: "Hasta 5 referencias" }),
    refsConsent: z.boolean(),
    requestVerification: z.boolean(),
    acceptTerms: z.boolean(),
  })
  .superRefine((v, ctx) => {
    if (v.visitFeeMode === "monto" && !v.visitFeeAmount) {
      ctx.addIssue({ code: "custom", path: ["visitFeeAmount"], message: "Ingresá el costo de la visita" });
    }
    if (v.references.length && !v.refsConsent) {
      ctx.addIssue({
        code: "custom",
        path: ["refsConsent"],
        message: "Confirmá que tus referencias aceptaron que publiquemos su contacto",
      });
    }
    if (!v.acceptTerms) {
      ctx.addIssue({ code: "custom", path: ["acceptTerms"], message: "Tenés que aceptar los términos y la política de privacidad" });
    }
  })
  .transform(({ visitFeeMode, visitFeeAmount, ...v }) => ({
    ...v,
    visitFee: visitFeeMode === "no-informa" ? null : visitFeeMode === "sin-cargo" ? 0 : Number(visitFeeAmount),
  }));

export type ProfileInput = z.input<typeof profileSchema>;

/** Estado del formulario (todo como lo tipea el usuario; el esquema lo valida y convierte). */
export type ProfileFormValues = {
  name: string;
  phone: string;
  trades: string[];
  description: string;
  provinciaId: string;
  localidadId: string;
  coverageKm: number;
  experienceYears: string;
  urgent24h: boolean;
  schedule: string;
  visitFeeMode: "no-informa" | "sin-cargo" | "monto";
  visitFeeAmount: string;
  paymentMethods: string[];
  references: { name: string; phone: string }[];
  refsConsent: boolean;
  requestVerification: boolean;
};
export type ProfileData = z.output<typeof profileSchema>;

export type FormState =
  | { status: "idle" }
  | { status: "error"; message: string; fields?: Record<string, string> };

/** Primer error por campo (ruta "a.b.0" → "a"), para mostrar al lado de cada input. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "_");
    out[key] ??= issue.message;
  }
  return out;
}
