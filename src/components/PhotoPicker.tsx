"use client";

import { useRef, useState } from "react";
import { prepareUploads } from "@/app/actions/uploads";

/** Achica la imagen en el navegador (máx. 1600 px, WebP): menos datos móviles y subidas más rápidas. */
async function compress(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) throw new Error(`"${file.name}" no es una imagen válida`);
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/webp", 0.82));
  if (!blob) throw new Error(`No pudimos procesar "${file.name}"`);
  return blob;
}

export type PickedPhoto<M> = { key: string; path?: string; id?: string; preview: string; meta: M };

type Props<M> = {
  kind: "profile" | "review" | "job";
  max: number;
  value: PickedPhoto<M>[];
  onChange: (next: PickedPhoto<M>[]) => void;
  newMeta: () => M;
  renderMeta?: (photo: PickedPhoto<M>, update: (meta: M) => void) => React.ReactNode;
  enabled: boolean;
  label?: string;
};

/**
 * Selector de fotos: sube cada imagen a Supabase Storage con una URL firmada
 * y devuelve la ruta. Los metadatos por foto (tipo, descripción) los define quien lo usa.
 */
export default function PhotoPicker<M>({ kind, max, value, onChange, newMeta, renderMeta, enabled, label }: Props<M>) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    setError("");
    const list = [...files].slice(0, Math.max(0, max - value.length));
    if (files.length > list.length) setError(`Podés subir hasta ${max} imágenes.`);
    if (!list.length) return;
    setBusy(true);
    try {
      const blobs = await Promise.all(list.map(compress));
      const res = await prepareUploads(
        kind,
        blobs.map((b) => ({ type: b.type, size: b.size })),
      );
      if (!res.ok) throw new Error(res.message);
      const uploaded: PickedPhoto<M>[] = [];
      for (const [i, target] of res.targets.entries()) {
        const put = await fetch(target.signedUrl, {
          method: "PUT",
          headers: { "content-type": blobs[i].type, "x-upsert": "false" },
          body: blobs[i],
        });
        if (!put.ok) throw new Error("Falló la subida de una imagen. Probá de nuevo.");
        uploaded.push({ key: target.path, path: target.path, preview: URL.createObjectURL(blobs[i]), meta: newMeta() });
      }
      onChange([...value, ...uploaded]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No pudimos subir las imágenes.");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  return (
    <div>
      {value.length > 0 && (
        <ul className="mb-2 grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-2.5">
          {value.map((p) => (
            <li key={p.key} className="overflow-hidden rounded-[10px] border border-line bg-white">
              <div className="relative h-24">
                {/* eslint-disable-next-line @next/next/no-img-element -- preview local (blob:) o URL ya subida */}
                <img src={p.preview} alt="" className="h-full w-full object-cover" />
                <button
                  type="button"
                  onClick={() => onChange(value.filter((x) => x.key !== p.key))}
                  className="absolute top-1 right-1 grid size-7 cursor-pointer place-items-center rounded-full bg-black/60 text-white"
                  aria-label="Quitar imagen"
                >
                  ✕
                </button>
              </div>
              {renderMeta && (
                <div className="grid gap-1 p-1.5">
                  {renderMeta(p, (meta) => onChange(value.map((x) => (x.key === p.key ? { ...x, meta } : x))))}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {value.length < max && (
        <button
          type="button"
          disabled={!enabled || busy}
          onClick={() => input.current?.click()}
          className="w-full cursor-pointer rounded-xl border-2 border-dashed border-line bg-[#fcfbf8] p-4 text-center text-muted hover:border-brand disabled:cursor-not-allowed disabled:opacity-60"
        >
          {busy ? "Subiendo…" : enabled ? `📎 ${label ?? "Tocá para subir imágenes"}` : "📎 La subida de imágenes todavía no está habilitada"}
          <br />
          <span className="text-[.8rem]">
            JPG, PNG o WebP · máx. 5 MB c/u · {value.length}/{max}
          </span>
        </button>
      )}
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={(e) => onFiles(e.target.files)} />
      {error && (
        <p role="alert" className="mt-1.5 text-[.85rem] text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
