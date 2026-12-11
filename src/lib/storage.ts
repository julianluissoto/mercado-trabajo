import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Fotos en Supabase Storage (bucket público "media").
 * Flujo: el servidor valida y firma una URL de subida → el navegador sube directo a Supabase
 * (no pasa por Vercel, que limita el body a 4,5 MB) → al guardar, el servidor verifica cada archivo.
 * El bucket limita tamaño y tipo (ver scripts/storage-setup.ts): Supabase rechaza el resto.
 */
export const BUCKET = "media";
export const MAX_BYTES = 5 * 1024 * 1024;
export const ALLOWED_TYPES = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" } as const;
export const UPLOAD_LIMITS = { profile: 12, review: 3, job: 3 } as const;
export type UploadKind = keyof typeof UPLOAD_LIMITS;

/** URL del proyecto: SUPABASE_URL o, si falta, se deduce del usuario del pooler (postgres.<ref>). */
export function supabaseUrl(): string | null {
  if (process.env.SUPABASE_URL) return process.env.SUPABASE_URL.replace(/\/$/, "");
  try {
    const user = new URL(process.env.DATABASE_URL ?? "").username; // postgres.<ref>
    const ref = user.split(".")[1];
    return ref ? `https://${ref}.supabase.co` : null;
  } catch {
    return null;
  }
}

export const storageConfigured = () => !!(process.env.SUPABASE_SERVICE_ROLE_KEY && supabaseUrl());

let client: SupabaseClient | null = null;
export function storageAdmin(): SupabaseClient {
  const url = supabaseUrl();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Falta SUPABASE_SERVICE_ROLE_KEY en .env (o .env.local) (ver .env.example)");
  client ??= createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  return client;
}

export function publicUrl(path: string): string {
  return `${supabaseUrl()}/storage/v1/object/public/${BUCKET}/${path}`;
}

const PATH_RE = /^(profile|review|job)\/([a-z0-9]{20,32})\/[0-9a-f-]{36}\.(jpg|png|webp)$/;

/** La ruta es de este tipo y de este usuario (nadie puede "adoptar" archivos ajenos). */
export function ownsPath(kind: UploadKind, userId: string, path: string): boolean {
  const m = PATH_RE.exec(path);
  return !!m && m[1] === kind && m[2] === userId;
}

export type UploadRequest = { type: string; size: number };
export type UploadTarget = { path: string; signedUrl: string };

export async function createUploadTargets(kind: UploadKind, userId: string, files: UploadRequest[]): Promise<UploadTarget[]> {
  if (files.length > UPLOAD_LIMITS[kind]) throw new Error(`Podés subir hasta ${UPLOAD_LIMITS[kind]} imágenes`);
  const storage = storageAdmin().storage.from(BUCKET);
  return Promise.all(
    files.map(async (f) => {
      const ext = ALLOWED_TYPES[f.type as keyof typeof ALLOWED_TYPES];
      if (!ext) throw new Error("Solo se aceptan imágenes JPG, PNG o WebP");
      if (!(f.size > 0 && f.size <= MAX_BYTES)) throw new Error("Cada imagen puede pesar hasta 5 MB");
      const path = `${kind}/${userId}/${crypto.randomUUID()}.${ext}`;
      const { data, error } = await storage.createSignedUploadUrl(path);
      if (error || !data) throw new Error("No pudimos preparar la subida. Probá de nuevo.");
      return { path, signedUrl: data.signedUrl };
    }),
  );
}

/** Verifica que los archivos existan en Storage y cumplan tipo y tamaño. */
export async function verifyUploads(paths: string[]): Promise<boolean> {
  if (!paths.length) return true;
  const storage = storageAdmin().storage.from(BUCKET);
  const infos = await Promise.all(paths.map((p) => storage.info(p)));
  return infos.every(
    ({ data, error }) =>
      !error &&
      !!data &&
      (data.size ?? 0) <= MAX_BYTES &&
      Object.hasOwn(ALLOWED_TYPES, (data.contentType ?? "").split(";")[0]),
  );
}

/** Borra archivos (no falla si alguno ya no existe). */
export async function removeUploads(paths: (string | null | undefined)[]) {
  const list = paths.filter((p): p is string => !!p);
  if (!list.length || !storageConfigured()) return;
  const { error } = await storageAdmin().storage.from(BUCKET).remove(list);
  if (error) console.error("Storage: no se pudieron borrar archivos", error.message);
}
