import { z } from "zod";

/** Reglas de negocio de una reseña (también hay CHECK en la base). */
export const reviewSchema = z.object({
  stars: z.coerce
    .number({ error: "Elegí de 1 a 5 estrellas" })
    .int({ error: "Elegí de 1 a 5 estrellas" })
    .min(1, { error: "Elegí de 1 a 5 estrellas" })
    .max(5, { error: "Elegí de 1 a 5 estrellas" }),
  text: z
    .string()
    .trim()
    .min(5, { error: "Escribí un comentario de al menos 5 caracteres" })
    .max(1000, { error: "El comentario puede tener hasta 1000 caracteres" }),
});

export type ReviewInput = z.infer<typeof reviewSchema>;

export type ReviewState =
  | { status: "idle" }
  | { status: "ok"; message: string }
  | { status: "error"; message: string; fields?: Partial<Record<keyof ReviewInput, string>> };

/** Antispam simple: máximo de reseñas nuevas o editadas por usuario en una ventana de tiempo. */
export const RATE_LIMIT = { max: 5, windowMinutes: 10 } as const;

/** Fotos de la reseña: rutas de Supabase Storage (las valida el servidor contra el dueño). */
export const reviewPhotosSchema = z.array(z.string().max(200)).max(3, { error: "Podés subir hasta 3 fotos" });

/** Respuesta pública del profesional a una reseña. */
export const replySchema = z
  .string()
  .trim()
  .min(2, { error: "Escribí una respuesta de al menos 2 caracteres" })
  .max(1000, { error: "La respuesta puede tener hasta 1000 caracteres" });

export const REPORT_REASON_IDS = ["falsa", "ofensiva", "datos", "spam", "otro"] as const;
export const reportSchema = z.object({
  reason: z.enum(REPORT_REASON_IDS, { error: "Elegí un motivo" }),
  details: z.string().trim().max(500, { error: "Hasta 500 caracteres" }).default(""),
});

export type SimpleState = { status: "idle" } | { status: "ok"; message: string } | { status: "error"; message: string };
