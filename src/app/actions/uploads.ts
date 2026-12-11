"use server";

import { auth } from "@/auth";
import { createUploadTargets, storageConfigured, type UploadKind, type UploadRequest, type UploadTarget } from "@/lib/storage";

export type PrepareResult = { ok: true; targets: UploadTarget[] } | { ok: false; message: string };

/** Firma URLs de subida para el usuario logueado (el navegador sube directo a Supabase). */
export async function prepareUploads(kind: UploadKind, files: UploadRequest[]): Promise<PrepareResult> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return { ok: false, message: "Ingresá para subir imágenes." };
  if (!storageConfigured()) return { ok: false, message: "La subida de imágenes todavía no está configurada." };
  if (!["profile", "review", "job"].includes(kind) || !Array.isArray(files)) return { ok: false, message: "Pedido inválido." };
  try {
    const targets = await createUploadTargets(
      kind,
      userId,
      files.map((f) => ({ type: String(f?.type ?? ""), size: Number(f?.size ?? 0) })),
    );
    return { ok: true, targets };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "No pudimos preparar la subida." };
  }
}
